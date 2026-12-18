<script setup>
import { ref, onMounted } from 'vue'
import { DEFAULT_PAGE_SIZE } from '@/utils/pagination'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/store/useUserStore'
import ExperienceFeedItem from '@/components/ExperienceFeedItem.vue'
import { getMyExperiences, getExperienceEditor,
  publishExperience, updatePublication, deletePublication } from '@/api/publication'
const userStore = useUserStore()
const rows = ref([])
const page = ref(1)
const pageSize = ref(DEFAULT_PAGE_SIZE)
const total = ref(0)
const editor = ref(null)
const selectedIds = ref([])
const confirmedIds = ref([])
const showAnswers = ref(false)
const title = ref('')
const editing = ref(false)
const previewing = ref(false)
const loading = ref(true)
const loadError = ref(false)
const actingId = ref(null)
const saving = ref(false)
async function load() {
  loading.value = true
  loadError.value = false
  try {
    const res = await getMyExperiences({ page: page.value, size: pageSize.value })
    rows.value = res.data.records
    total.value = res.data.total
    const lastPage = Math.max(1, Math.ceil(total.value / pageSize.value))
    if (page.value > lastPage) {
      page.value = lastPage
      await load()
    }
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}
async function open(row) {
  if (actingId.value !== null) return
  actingId.value = row.id
  try {
    const res = await getExperienceEditor(row.id)
    editor.value = res.data
    title.value = res.data.title || `${res.data.positionTitle || '岗位'}面经-${new Date().toISOString().slice(0, 10)}`
    selectedIds.value = res.data.selectedQuestionIds || []
    confirmedIds.value = []
    showAnswers.value = res.data.showReferenceAnswers || false
    previewing.value = false
    editing.value = true
  } catch {
    // Request failures are displayed by the API interceptor.
  } finally {
    actingId.value = null
  }
}
function preview() {
  if (!selectedIds.value.length) return ElMessage.warning('至少选择一道题目')
  const chosen = editor.value.questions.filter(q => selectedIds.value.includes(q.id))
  if (chosen.some(q => q.sensitive && !confirmedIds.value.includes(q.id))) return ElMessage.warning('请逐题确认隐私风险')
  if (showAnswers.value && chosen.some(q => !q.referenceAnswer?.trim())) return ElMessage.warning('所选题目缺少 AI 标准答案')
  previewing.value = true
}
async function save() {
  if (saving.value || editor.value?.moderationStatus === 'BLOCKED') return
  const body = { title: title.value, selectedQuestionIds: selectedIds.value,
    showReferenceAnswers: showAnswers.value, confirmedSensitiveQuestionIds: confirmedIds.value }
  saving.value = true
  try {
    if (editor.value.publishStatus === 'PUBLISHED') await updatePublication(editor.value.id, body)
    else await publishExperience(editor.value.interviewId, { ...body, sourceExperienceId: editor.value.id })
    editing.value = false
    ElMessage.success('面经已保存并公开')
    await load()
  } catch {
    // Preserve the draft so the user can retry.
  } finally {
    saving.value = false
  }
}
async function remove(row) {
  if (actingId.value !== null) return
  actingId.value = row.id
  try {
    await ElMessageBox.confirm('旧链接将失效，评论、点赞、收藏全部清零。', '删除面经', { type: 'warning' })
    await deletePublication(row.id)
    ElMessage.success('面经已删除')
    await load()
  } catch {
    // Cancellation is silent; request failures are displayed by the API interceptor.
  } finally {
    actingId.value = null
  }
}
onMounted(load)
</script>
<template>
  <div class="experience-journal">
    <header class="journal-heading">
      <div>
        <p class="editorial-kicker">MY INTERVIEW JOURNAL / 我的分享</p>
        <h1>我的面经</h1>
        <p class="journal-description">整理面试题目，分享自己的经历，让每一次复盘都有回响。</p>
      </div>
      <RouterLink to="/interviews" class="journal-heading-link">从面试发布面经 <span aria-hidden="true">↗</span></RouterLink>
    </header>
    <div class="journal-toolbar"><h2>发布记录</h2><span>共 {{ total }} 篇面经</span></div>
    <div v-loading="loading" class="journal-feed" :aria-busy="loading">
      <div v-if="loadError" class="archive-empty" role="alert">
        <h2>面经加载失败</h2><p>请检查网络连接后重试。</p><el-button @click="load">重新加载</el-button>
      </div>
      <div v-else-if="!loading && !rows.length" class="archive-empty">
        <h2>写下你的第一份面经</h2>
        <p>在已完成的面试详情中选择题目，即可发布面经。</p>
        <RouterLink to="/interviews" class="journal-heading-link">查看我的面试 →</RouterLink>
      </div>
      <template v-else>
        <ExperienceFeedItem v-for="row in rows" :key="row.id" :item="row" owned
          :author-name="userStore.nickname || userStore.username" :author-avatar="userStore.avatar"
          :busy="actingId === row.id" @edit="open" @remove="remove" />
      </template>
    </div>
    <div v-if="total > 0 && !loadError" class="journal-pagination">
      <BasePagination v-model:current-page="page" v-model:page-size="pageSize" :total="total" @current-change="load" @size-change="load" :disabled="loading" />
    </div>
    <el-dialog v-model="editing" class="editorial-overlay journal-editor" :title="editor?.moderationStatus === 'BLOCKED' ? '查看已下架面经' : '编辑题目面经'" width="780px" :close-on-click-modal="!saving">
      <el-alert v-if="editor?.moderationStatus === 'BLOCKED'" type="error" :closable="false" title="面经已被管理员下架，重新上架前不能编辑或删除" />
      <template v-if="!previewing">
      <el-input v-model="title" :disabled="editor?.moderationStatus === 'BLOCKED'" maxlength="200" show-word-limit placeholder="标题" />
      <p class="editor-options"><el-switch v-model="showAnswers" :disabled="editor?.moderationStatus === 'BLOCKED'" active-text="公开 AI 标准答案" inactive-text="只公开题目" @change="confirmedIds = []" /></p>
      <div class="questions">
        <div v-for="q in editor?.questions || []" :key="q.id" class="question">
          <el-checkbox v-model="selectedIds" :disabled="editor?.moderationStatus === 'BLOCKED'" :label="q.id">第 {{ q.questionIndex }} 题：{{ q.questionText }}</el-checkbox>
          <el-tag v-if="q.sensitive" size="small" type="warning">可能涉及隐私</el-tag>
          <template v-if="selectedIds.includes(q.id)">
            <p v-if="showAnswers">AI 标准答案：{{ q.referenceAnswer || '暂无答案' }}</p>
            <el-checkbox v-if="q.sensitive" v-model="confirmedIds" :disabled="editor?.moderationStatus === 'BLOCKED'" :label="q.id">我已逐字预览并确认可以公开</el-checkbox>
          </template>
        </div>
      </div>
      </template>
      <div v-else class="questions">
        <h2>{{ title }}</h2><p>岗位：{{ editor?.positionTitle }}</p>
        <p>公开方式：{{ showAnswers ? '题目及 AI 标准答案' : '仅题目' }}</p>
        <div v-for="q in editor?.questions.filter(item => selectedIds.includes(item.id)) || []" :key="q.id" class="question">
          <strong>第 {{ q.questionIndex }} 题：{{ q.questionText }}</strong>
          <p v-if="showAnswers">AI 标准答案：{{ q.referenceAnswer }}</p>
        </div>
      </div>
      <template #footer><el-button :disabled="saving" @click="previewing ? previewing = false : editing = false">{{ previewing ? '返回修改' : '取消' }}</el-button>
        <el-button type="primary" :loading="saving" :disabled="editor?.moderationStatus === 'BLOCKED'" @click="previewing ? save() : preview()">{{ previewing ? '确认保存并公开' : '预览公开内容' }}</el-button></template>
    </el-dialog>
  </div>
</template>
