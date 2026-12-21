<script setup>
import { ref, reactive, computed, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { createPaginationState } from '@/utils/pagination'
import { ElMessage } from 'element-plus'
import { getExperienceDetail, getExperienceComments, addComment,
  likeExperience, unlikeExperience, favoriteExperience, unfavoriteExperience } from '@/api/experience'
import { useUserStore } from '@/store/useUserStore'
import UserAvatar from '@/components/UserAvatar.vue'
import ThumbUpIcon from '@/components/ThumbUpIcon.vue'
import ThreadComment from '@/components/ThreadComment.vue'
import BackToList from '@/components/BackToList.vue'
import ReportDirectory from '@/components/ReportDirectory.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const loading = ref(true)
const loadError = ref(false)
const unavailable = ref(false)
const experience = ref(null)
const comments = ref([])
const commentsLoading = ref(false)
const commentsError = ref(false)
const moreCommentsError = ref(false)
const commentText = ref('')
const commentLoading = ref(false)
const likeLoading = ref(false)
const favoriteLoading = ref(false)
const commentPagination = reactive(createPaginationState())
let detailVersion = 0
let commentsVersion = 0

const questions = computed(() => experience.value?.questions || [])
const answerCount = computed(() => questions.value.filter(question => question.referenceAnswer?.trim()).length)
const canInteract = computed(() => userStore.isLoggedIn && userStore.hasPermission('experience:interact'))
const interactionDisabled = computed(() => userStore.isLoggedIn && !canInteract.value)
const hasMoreComments = computed(() => comments.value.length < commentPagination.total)
const sections = computed(() => [
  ...questions.value.map((question, index) => {
    const label = (question.questionText || '未命名题目').replace(/\s+/g, ' ').trim()
    return { id: `experience-question-${index + 1}`, label: label.length > 32 ? `${label.slice(0, 32)}…` : label, title: label }
  }),
  { id: 'experience-comments', label: '讨论与交流' }
])
const publishedTime = computed(() => {
  const value = experience.value?.publishedAt
  if (!value) return '发布时间未记录'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '发布时间未记录' : date.toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
  })
})
const listPaths = ['/experiences', '/my-experiences', '/experience-favorites']
const returnPath = computed(() => {
  const candidates = [route.query.from, router.options.history.state.back]
  return candidates.find(value => typeof value === 'string' && listPaths.includes(value.split(/[?#]/)[0])) || '/experiences'
})

async function fetchDetail() {
  const version = ++detailVersion
  ++commentsVersion
  const id = route.params.id
  loading.value = true
  loadError.value = false
  unavailable.value = false
  experience.value = null
  comments.value = []
  commentText.value = ''
  commentPagination.page = 1
  commentPagination.total = 0
  commentsError.value = false
  moreCommentsError.value = false
  likeLoading.value = false
  favoriteLoading.value = false
  commentLoading.value = false
  try {
    const res = await getExperienceDetail(id)
    if (version !== detailVersion) return
    if (!res.data) throw new Error('面经不存在')
    experience.value = res.data
    void fetchComments()
  } catch (error) {
    if (version !== detailVersion) return
    loadError.value = true
    unavailable.value = [404, 410].includes(error.response?.status)
  } finally {
    if (version === detailVersion) loading.value = false
  }
}

async function fetchComments({ append = false } = {}) {
  if (!experience.value || (append && commentsLoading.value)) return
  const version = ++commentsVersion
  const id = route.params.id
  const page = append ? commentPagination.page + 1 : 1
  commentsLoading.value = true
  commentsError.value = false
  moreCommentsError.value = false
  try {
    const res = await getExperienceComments(id, { page, size: commentPagination.size })
    if (version !== commentsVersion) return
    commentPagination.total = res.data.total || 0
    const records = res.data.records || []
    comments.value = append
      ? [...new Map([...comments.value, ...records].map(item => [item.id, item])).values()]
      : records
    commentPagination.page = page
  } catch {
    if (version === commentsVersion) {
      if (append) moreCommentsError.value = true
      else commentsError.value = true
    }
  } finally {
    if (version === commentsVersion) commentsLoading.value = false
  }
}
function loadMoreComments() { void fetchComments({ append: true }) }

function goLogin() { router.push({ path: '/login', query: { redirect: route.fullPath } }) }
function goToComments() {
  const target = document.getElementById('experience-comments')
  target?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' })
  target?.focus({ preventScroll: true })
}

async function toggleLike() {
  if (!userStore.isLoggedIn) { goLogin(); return }
  if (!canInteract.value || likeLoading.value || !experience.value) return
  const article = experience.value
  likeLoading.value = true
  try {
    if (article.liked) await unlikeExperience(article.id)
    else await likeExperience(article.id)
    if (experience.value !== article) return
    article.liked = !article.liked
    article.likeCount = Math.max(0, Number(article.likeCount || 0) + (article.liked ? 1 : -1))
  } catch {
    // Keep the current state so the user can retry after the API error message.
  } finally {
    if (experience.value === article) likeLoading.value = false
  }
}

async function toggleFavorite() {
  if (!userStore.isLoggedIn) { goLogin(); return }
  if (!canInteract.value || favoriteLoading.value || !experience.value) return
  const article = experience.value
  favoriteLoading.value = true
  try {
    if (article.favorited) await unfavoriteExperience(article.id)
    else await favoriteExperience(article.id)
    if (experience.value !== article) return
    article.favorited = !article.favorited
    article.favoriteCount = Math.max(0, Number(article.favoriteCount || 0) + (article.favorited ? 1 : -1))
  } catch {
    // Keep the current state so the user can retry after the API error message.
  } finally {
    if (experience.value === article) favoriteLoading.value = false
  }
}

async function submitComment() {
  if (commentLoading.value || !experience.value) return
  if (!userStore.isLoggedIn) { goLogin(); return }
  if (!canInteract.value) return
  const content = commentText.value.trim()
  if (!content) return ElMessage.warning('请输入评论内容')
  const article = experience.value
  commentLoading.value = true
  try {
    await addComment(article.id, { content })
    if (experience.value !== article) return
    commentText.value = ''
    commentPagination.page = 1
    await fetchComments()
    ElMessage.success('评论已发表')
  } catch {
    // Retain the draft when publishing fails.
  } finally {
    if (experience.value === article) commentLoading.value = false
  }
}
watch(() => route.params.id, fetchDetail, { immediate: true })
onBeforeUnmount(() => { ++detailVersion; ++commentsVersion; experience.value = null })
</script>

<template>
  <div class="experience-detail">
    <BackToList :to="returnPath" />
    <div v-if="loading" class="reader-loading" role="status" aria-label="正在加载面经" aria-busy="true">
      <p class="editorial-kicker">正在翻开面经</p>
      <el-skeleton :rows="7" animated />
    </div>
    <section v-else-if="loadError" class="reader-state" role="alert">
      <span class="reader-state-mark" aria-hidden="true">/</span>
      <h1>{{ unavailable ? '这篇面经暂时无法阅读' : '面经加载失败' }}</h1>
      <p>{{ unavailable ? '面经可能已删除或停止公开，可以返回列表浏览其他经验。' : '请检查网络连接后重新加载。' }}</p>
      <el-button @click="fetchDetail">重新加载</el-button>
    </section>
    <template v-else-if="experience">
      <div class="reader-layout">
        <ReportDirectory class="reader-directory" :sections="sections" title="本篇目录" nav-label="面经阅读目录" footnote="读过的每一道题，都是下一次面试的准备。" />
        <div class="reader-main">
          <header class="reader-header">
            <div class="reader-category">
              <p class="editorial-kicker">面经手记</p>
              <span class="reader-position">{{ experience.positionTitle || '面试经验' }}</span>
            </div>
            <h1>{{ experience.title || '未命名面经' }}</h1>
            <div class="reader-byline">
              <UserAvatar :size="40" :avatar="experience.authorAvatar" />
              <div class="reader-author"><strong>{{ experience.authorNickname || '匿名发布者' }}</strong>
                <time :datetime="experience.publishedAt || undefined">{{ publishedTime }}<span v-if="experience.publishedAt"> 发布</span></time>
              </div>
              <div class="reader-publication-meta"><span>{{ questions.length }} 道公开题目</span><span>{{ answerCount ? '含 AI 参考答案' : '仅公开题目' }}</span></div>
            </div>
            <div class="reader-toolbar" aria-label="面经互动">
              <button type="button" :class="['reader-action', { 'is-active': experience.liked }]" :aria-pressed="Boolean(experience.liked)"
                :disabled="likeLoading || interactionDisabled" @click="toggleLike">
                <el-icon :class="{ 'is-loading': likeLoading }"><Loading v-if="likeLoading" /><ThumbUpIcon v-else :filled="Boolean(experience.liked)" /></el-icon>
                {{ experience.liked ? '已点赞' : '点赞' }}<span>{{ experience.likeCount || 0 }}</span>
              </button>
              <button type="button" :class="['reader-action', { 'is-active': experience.favorited }]" :aria-pressed="Boolean(experience.favorited)"
                :disabled="favoriteLoading || interactionDisabled" @click="toggleFavorite">
                <el-icon :class="{ 'is-loading': favoriteLoading }"><Loading v-if="favoriteLoading" /><CollectionTag v-else /></el-icon>
                {{ experience.favorited ? '已收藏' : '收藏' }}<span>{{ experience.favoriteCount || 0 }}</span>
              </button>
              <button type="button" class="reader-action" @click="goToComments"><el-icon><ChatLineRound /></el-icon>讨论<span>{{ commentPagination.total }}</span></button>
              <span class="reader-views"><el-icon><View /></el-icon>{{ experience.viewCount || 0 }} 次阅读</span>
            </div>
          </header>

          <div class="reader-body">
            <div class="reader-section-intro"><h2>面试题目</h2><p>把问题读懂，再形成自己的回答。</p></div>
            <div v-if="!questions.length" class="reader-empty">这篇面经暂未公开题目。</div>
            <article v-for="(question, index) in questions" :id="`experience-question-${index + 1}`" :key="question.id || index"
              class="reader-question" tabindex="-1" :aria-labelledby="`experience-question-title-${index + 1}`">
              <p class="reader-question-index">第 {{ index + 1 }} 题<span aria-hidden="true"></span>面试题目</p>
              <h3 :id="`experience-question-title-${index + 1}`">{{ question.questionText || '题目内容暂未提供' }}</h3>
              <div v-if="question.referenceAnswer?.trim()" class="reader-answer">
                <p class="reader-answer-label">
                  <svg class="reader-answer-symbol" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20"
                    fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
                    <path d="M14 3v5h5M9 12h6M9 16h4" />
                  </svg>
                  AI 参考答案
                </p>
                <p class="reader-answer-text">{{ question.referenceAnswer }}</p>
              </div>
              <p v-else class="reader-answer-unavailable">本题未公开参考答案，可以先整理自己的解题思路。</p>
            </article>
            <p v-if="answerCount" class="reader-answer-note">AI 参考答案供学习交流，请结合题目背景与实际场景判断。</p>

            <section id="experience-comments" class="reader-discussion" tabindex="-1" aria-labelledby="reader-discussion-title">
              <header class="reader-discussion-heading"><h2 id="reader-discussion-title">讨论与交流<span>{{ commentPagination.total }} 条主评论</span></h2><p>分享你的思路，也听听不同的解法。</p></header>
              <form v-if="canInteract" class="reader-comment-form" aria-label="发表面经评论" @submit.prevent="submitComment">
                <label for="experience-comment">写下你的看法</label>
                <el-input id="experience-comment" v-model="commentText" type="textarea" :rows="4" maxlength="500" show-word-limit
                  placeholder="关于这道题，你会如何回答？" :disabled="commentLoading" @keydown.ctrl.enter.prevent="submitComment" @keydown.meta.enter.prevent="submitComment" />
                <div class="reader-comment-footer"><span>支持 Ctrl + Enter 发布</span><el-button type="primary" native-type="submit" :loading="commentLoading" :disabled="!commentText.trim()">发表评论 <el-icon><ArrowRight /></el-icon></el-button></div>
              </form>
              <div v-else class="reader-comment-invite">
                <p>{{ userStore.isLoggedIn ? '当前账号暂未开放互动权限，可以继续阅读大家的讨论。' : '登录后，和大家交流你的解题思路。' }}</p>
                <el-button v-if="!userStore.isLoggedIn" @click="goLogin">登录参与讨论 <el-icon><ArrowRight /></el-icon></el-button>
              </div>
              <div v-loading="commentsLoading && !comments.length" class="reader-comments" :aria-busy="commentsLoading">
                <div v-if="commentsError" class="reader-comments-state" role="alert"><p>评论加载失败，文章仍可继续阅读。</p><el-button text @click="fetchComments">重试加载评论</el-button></div>
                <p v-else-if="!commentsLoading && !comments.length" class="reader-comments-state">还没有评论，期待你的第一份见解。</p>
                <template v-else><ThreadComment v-for="item in comments" :key="item.id" :item="item" :experience-id="experience.id" @deleted="fetchComments" /></template>
              </div>
              <div v-if="comments.length && !commentsError" class="reader-comments-more">
                <p v-if="moreCommentsError" role="alert">更多评论加载失败，已读评论仍保留，请重试。</p>
                <el-button v-if="hasMoreComments" :loading="commentsLoading" :disabled="commentLoading" @click="loadMoreComments">{{ moreCommentsError ? '重试加载更多' : '加载更多评论' }}</el-button>
                <span v-else>已显示全部 {{ commentPagination.total }} 条主评论</span>
              </div>
            </section>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/experience-reader.scss';
</style>
