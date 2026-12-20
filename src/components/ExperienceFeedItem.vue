<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import UserAvatar from '@/components/UserAvatar.vue'
import ThumbUpIcon from '@/components/ThumbUpIcon.vue'

const props = defineProps({
  item: { type: Object, required: true },
  owned: { type: Boolean, default: false },
  authorName: { type: String, default: '' },
  authorAvatar: { type: String, default: '' },
  busy: { type: Boolean, default: false }
})
defineEmits(['edit', 'remove'])
const route = useRoute()
const detailLocation = computed(() => ({
  path: `/experiences/${props.item.id}`,
  query: { from: route.fullPath }
}))

const blocked = computed(() => props.owned && props.item.moderationStatus === 'BLOCKED')
const published = computed(() => props.item.publishStatus === 'PUBLISHED')
const readable = computed(() => !props.owned || (published.value && !blocked.value))
const questionCount = computed(() => props.owned
  ? props.item.selectedQuestionIds?.length
  : props.item.questionCount)
const dateLabel = computed(() => {
  if (!props.item.publishedAt) return '发布时间未记录'
  const date = new Date(props.item.publishedAt)
  if (Number.isNaN(date.getTime())) return '发布时间未记录'
  return date.toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
  })
})
</script>

<template>
  <article class="journal-entry">
    <header class="journal-entry-header">
      <UserAvatar :size="38" :avatar="owned ? authorAvatar : item.authorAvatar" />
      <div class="journal-author-info">
        <p class="journal-author-name">
          {{ owned ? (authorName || '我') : (item.authorNickname || '匿名用户') }}
          <span v-if="owned" class="journal-author-label">作者</span>
        </p>
        <div class="journal-byline">
          <time :datetime="item.publishedAt || undefined">{{ dateLabel }}</time>
          <span aria-hidden="true">·</span>
          <span>{{ item.positionTitle || '未填写岗位' }}</span>
        </div>
      </div>
      <el-tag v-if="owned" class="journal-publication-status" :type="blocked ? 'danger' : published ? 'success' : 'info'" effect="plain">
        {{ blocked ? '管理员已下架' : published ? '已发布' : '已删除' }}
      </el-tag>
    </header>

    <h3 class="journal-entry-title">
      <RouterLink v-if="readable" :to="detailLocation">{{ item.title || '未命名面经' }}</RouterLink>
      <button v-else type="button" :disabled="busy" @click="$emit('edit', item)">{{ item.title || '未命名面经' }}</button>
    </h3>

    <p v-if="owned" class="journal-entry-description">
      <template v-if="blocked">该面经已被管理员下架，可查看内容，暂不支持编辑或删除。</template>
      <template v-else-if="!published">该面经已删除，可以重新选择题目并发布。</template>
      <template v-else>公开内容：{{ item.showReferenceAnswers ? '面试题目与 AI 标准答案' : '仅面试题目' }}。</template>
    </p>

    <RouterLink v-if="readable" :to="detailLocation" class="journal-question-link">
      <el-icon><Document /></el-icon>
      {{ questionCount == null ? '查看公开题目' : `查看 ${questionCount} 道面试题目` }}
      <el-icon class="journal-question-arrow"><ArrowRight /></el-icon>
    </RouterLink>

    <footer class="journal-entry-footer">
      <template v-if="owned">
        <RouterLink v-if="readable" :to="detailLocation" class="journal-action">
          <el-icon><View /></el-icon>查看公开页
        </RouterLink>
        <button type="button" class="journal-action" :disabled="busy" @click="$emit('edit', item)">
          <el-icon :class="{ 'is-loading': busy }"><Loading v-if="busy" /><EditPen v-else /></el-icon>
          {{ blocked ? '查看内容' : published ? '编辑面经' : '重新发布' }}
        </button>
        <button v-if="published && !blocked" type="button" class="journal-action journal-action-danger" :disabled="busy" @click="$emit('remove', item)">
          <el-icon><Delete /></el-icon>删除
        </button>
      </template>
      <template v-else>
        <div class="journal-stats" aria-label="面经互动统计">
          <span><el-icon><View /></el-icon>{{ item.viewCount || 0 }} 浏览</span>
          <span><el-icon><ThumbUpIcon /></el-icon>{{ item.likeCount || 0 }} 点赞</span>
          <span><el-icon><CollectionTag /></el-icon>{{ item.favoriteCount || 0 }} 收藏</span>
        </div>
        <button type="button" class="journal-action journal-action-saved" :disabled="busy" @click="$emit('remove', item)">
          <el-icon :class="{ 'is-loading': busy }"><Loading v-if="busy" /><StarFilled v-else /></el-icon>
          {{ busy ? '正在取消…' : '取消收藏' }}
        </button>
      </template>
    </footer>
  </article>
</template>
