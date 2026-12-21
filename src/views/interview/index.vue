<script setup>
import { confirmDialog } from '@/utils/dialog'
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { createPaginationState } from '@/utils/pagination'
import { useUserStore } from '@/store/useUserStore'
import { ElMessage } from 'element-plus'
import InterviewInformationDialog from '@/components/InterviewInformationDialog.vue'
import {
  getInterviewList, deleteInterview, retryInterview, getInterviewStatus,
  cancelInterview, reanalyzeInterview,
  getInterviewRecycleBin, restoreInterview
} from '@/api/interview'

const router = useRouter()
const informationVisible = ref(false)
const editingInterviewId = ref(null)

// 搜索表单
const searchForm = reactive({
  companyName: '',
  positionTitle: '',
  industry: '',
  interviewType: '',
  keyword: '',
  status: '',
  sortBy: 'createdAt'
})

// 列表数据
const loading = ref(false)
const tableData = ref([])
const recycleVisible = ref(false)
const recycleLoading = ref(false)
const recycleData = ref([])
const pagination = reactive(createPaginationState())

// 面试类型选项
const interviewTypeOptions = [
  { value: '', label: '全部' },
  { value: 'coding', label: '技术面' },
  { value: 'behavioral', label: '行为面' },
  { value: 'system_design', label: '系统设计' },
  { value: 'comprehensive', label: '综合' }
]

// 排序选项
const sortOptions = [
  { value: 'createdAt', label: '按创建时间' },
  { value: 'overallScore', label: '按综合评分' }
]

// 面试类型映射
const interviewTypeMap = {
  coding: '技术面',
  behavioral: '行为面',
  system_design: '系统设计',
  comprehensive: '综合'
}

// 状态映射
const statusMap = {
  0: { label: '处理中', type: 'primary', icon: 'Loading' },
  1: { label: '已完成', type: 'success', icon: 'CircleCheck' },
  2: { label: '失败', type: 'danger', icon: 'CircleClose' },
  3: { label: '已取消', type: 'info', icon: 'VideoPause' }
}

// 轮询定时器
let pollTimer = null

// 获取列表数据
async function fetchList() {
  loading.value = true
  loadError.value = false
  try {
    const params = {
      page: pagination.page,
      size: pagination.size,
      sortBy: searchForm.sortBy
    }
    if (searchForm.companyName) params.companyName = searchForm.companyName
    if (searchForm.positionTitle) params.positionTitle = searchForm.positionTitle
    if (searchForm.industry) params.industry = searchForm.industry
    if (searchForm.interviewType) params.interviewType = searchForm.interviewType
    if (searchForm.keyword) params.keyword = searchForm.keyword
    if (searchForm.status !== '') params.status = searchForm.status

    const res = await getInterviewList(params)
    tableData.value = res.data.records
    pagination.total = res.data.total

    // 对处理中的面试启动轮询
    startPolling()
  } catch (error) {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

// 搜索
function handleSearch() {
  pagination.page = 1
  fetchList()
}

// 快捷筛选
function quickFilter(type) {
  searchForm.interviewType = type
  handleSearch()
}

// 重置搜索
function handleReset() {
  searchForm.companyName = ''
  searchForm.positionTitle = ''
  searchForm.industry = ''
  searchForm.interviewType = ''
  searchForm.keyword = ''
  searchForm.status = ''
  searchForm.sortBy = 'createdAt'
  pagination.page = 1
  fetchList()
}

// 分页
function handlePageChange(page) {
  pagination.page = page
  fetchList()
}

// 跳转上传页
function goUpload() {
  router.push('/interview/upload')
}

// 跳转详情页
function goDetail(id) {
  router.push(`/interview/${id}`)
}

// 删除面试
async function handleDelete(row, event) {
  event?.stopPropagation()
  try {
    await confirmDialog(
      `确定要删除面试「${row.title || '未命名面试'}」吗？删除后 7 天内可从回收站恢复。`,
      '确认删除',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    )
    await deleteInterview(row.id)
    ElMessage.success('删除成功')
    fetchList()
  } catch (error) {
    if (error !== 'cancel') {
      // 错误已在拦截器中处理
    }
  }
}

// 仅失败或已取消任务允许从已有阶段重试
async function handleRetry(row, event) {
  event?.stopPropagation()
  try {
    await retryInterview(row.id)
    ElMessage.success('已重新提交处理')
    fetchList()
  } catch (error) {
    if (error !== 'cancel') {
      // 错误已在拦截器中处理
    }
  }
}

async function handleCancelProcessing(row, event) {
  event?.stopPropagation()
  await confirmDialog('取消后会保留已完成阶段的数据，稍后可以继续重试。', '取消处理', {
    type: 'warning', confirmButtonText: '确认取消'
  })
  await cancelInterview(row.id)
  ElMessage.success('任务已取消')
  fetchList()
}

async function handleReanalyze(row, event) {
  event?.stopPropagation()
  await confirmDialog('将使用当前默认 LLM 重新识别问答并评分，不会重复调用 ASR。', '重新分析', {
    type: 'warning', confirmButtonText: '开始分析'
  })
  await reanalyzeInterview(row.id)
  ElMessage.success('已提交重新分析')
  fetchList()
}

async function handleRename(row, event) {
  event?.stopPropagation()
  editingInterviewId.value = row.id
  informationVisible.value = true
}

async function openRecycleBin() {
  recycleVisible.value = true
  recycleLoading.value = true
  try {
    const res = await getInterviewRecycleBin()
    recycleData.value = res.data || []
  } finally {
    recycleLoading.value = false
  }
}

async function handleRestore(row) {
  await restoreInterview(row.id)
  ElMessage.success('面试已恢复')
  recycleData.value = recycleData.value.filter(item => item.id !== row.id)
  fetchList()
}

// 格式化时长（秒 → mm:ss）
function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return '--'
  const min = Math.floor(seconds / 60)
  const sec = seconds % 60
  return `${min}:${String(sec).padStart(2, '0')}`
}

// 格式化时间
function formatTime(time) {
  if (!time) return '--'
  const d = new Date(time)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${month}-${day}`
}

function formatFullTime(time) {
  if (!time) return '--'
  const d = new Date(time)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 评分颜色
function getScoreColor(score) {
  if (score >= 80) return '#52705a'
  if (score >= 60) return '#a47730'
  return '#b34336'
}

function getScoreLabel(score) {
  if (score >= 80) return '优秀'
  if (score >= 60) return '良好'
  return '待提升'
}

// 轮询处理中的面试状态
function startPolling() {
  stopPolling()
  const processingItems = tableData.value.filter(item => item.status === 0)
  if (processingItems.length === 0) return

  pollTimer = setInterval(async () => {
    for (const item of processingItems) {
      try {
        const res = await getInterviewStatus(item.id)
        if (res.data.status !== 0) {
          fetchList()
          return
        }
      } catch (error) {
        // 忽略轮询错误
      }
    }
  }, 3000)
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

onMounted(() => {
  fetchList()
})

onBeforeUnmount(() => {
  stopPolling()
})

const userStore = useUserStore()
const loadError = ref(false)
const hasFilters = computed(() => ['companyName', 'positionTitle', 'industry', 'interviewType', 'keyword'].some(key => searchForm[key]) || (searchForm.status != null && searchForm.status !== ''))

async function handleArchiveCommand(command, item) {
  const actions = { retry: handleRetry, cancel: handleCancelProcessing, reanalyze: handleReanalyze, rename: handleRename, delete: handleDelete }
  try { await actions[command]?.(item) } catch { /* API errors are shown by the request interceptor; dialog cancellation is silent. */ }
}

function handleSizeChange(size) {
  pagination.size = size
  pagination.page = 1
  fetchList()
}
</script>


<template>
  <div class="archive-page interview-page">
    <header class="editorial-masthead">
      <div>
        <p class="editorial-kicker">面试档案</p>
        <h1>每一次面试，都值得复盘。</h1>
        <p class="masthead-description">整理你的面试记录，在问答与反馈中找到下一步。</p>
      </div>
      <div class="masthead-actions">
        <el-button type="primary" size="large" @click="goUpload"><el-icon><Plus /></el-icon>上传面试</el-button>
        <el-button text @click="openRecycleBin"><el-icon><Delete /></el-icon>回收站</el-button>
      </div>
    </header>
    <div class="archive-toolbar">
      <h2 class="archive-title">我的面试<span class="archive-count">{{ pagination.total }} 份记录</span></h2>
      <div class="archive-tabs" role="group" aria-label="按面试类型筛选">
        <button v-for="item in interviewTypeOptions" :key="item.value" type="button"
          :class="['archive-tab', { active: searchForm.interviewType === item.value }]"
          :aria-pressed="searchForm.interviewType === item.value" @click="quickFilter(item.value)">{{ item.label }}</button>
      </div>
      <el-select v-model="searchForm.sortBy" class="archive-sort" aria-label="面试排序" popper-class="editorial-overlay" @change="handleSearch">
        <el-option v-for="item in sortOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
    </div>
    <form class="archive-search" aria-label="面试筛选" @submit.prevent="handleSearch">
      <el-input v-model="searchForm.keyword" class="search-keyword" placeholder="搜索标题、公司或岗位…" aria-label="搜索面试" clearable @clear="handleSearch"><template #prefix><el-icon><Search /></el-icon></template></el-input>
      <el-input v-model="searchForm.companyName" class="search-company" placeholder="公司名称" aria-label="公司名称" clearable />
      <el-input v-model="searchForm.positionTitle" class="search-position" placeholder="职位名称" aria-label="职位名称" clearable />
      <el-select v-model="searchForm.status" class="search-status" placeholder="处理状态" aria-label="处理状态" popper-class="editorial-overlay" clearable>
        <el-option v-for="(item, value) in statusMap" :key="value" :label="item.label" :value="Number(value)" />
      </el-select>
      <el-input v-model="searchForm.industry" class="search-industry" placeholder="行业" aria-label="行业" clearable />
      <el-button type="primary" native-type="submit">筛选</el-button>
      <el-button native-type="button" @click="handleReset">重置</el-button>
    </form>
    <div v-loading="loading" class="archive-list" :aria-busy="loading">
      <div v-if="loadError" class="archive-empty" role="alert">
        <p class="editorial-kicker">暂时无法读取档案</p><h2>面试记录加载失败</h2>
        <p>请检查网络连接后重试。</p><el-button @click="fetchList">重新加载</el-button>
      </div>
      <div v-else-if="!loading && !tableData.length" class="archive-empty">
        <span class="archive-empty-number">01 /</span><h2>{{ hasFilters ? '没有找到匹配的记录' : '从你的第一份面试复盘开始' }}</h2>
        <p>{{ hasFilters ? '试试调整筛选条件，或查看全部面试。' : '上传音频，记录回答，让下一次表达更进一步。' }}</p>
        <el-button v-if="hasFilters" @click="handleReset">清除筛选</el-button>
        <el-button v-else type="primary" @click="goUpload">上传面试</el-button>
      </div>
      <template v-else>
        <article v-for="(item, index) in tableData" :key="item.id" class="archive-row">
          <span class="archive-index">{{ String((pagination.page - 1) * pagination.size + index + 1).padStart(2, '0') }}</span>
          <div class="archive-record">
            <h2><RouterLink :to="`/interview/${item.id}`">{{ item.title || '未命名面试' }}</RouterLink></h2>
            <div class="archive-metadata">
              <span>{{ item.companyName || '未填写公司' }}</span><span aria-hidden="true">/</span>
              <span>{{ item.positionTitle || '未填写职位' }}</span>
              <el-tag v-if="item.interviewType" type="info" size="small" effect="plain">{{ interviewTypeMap[item.interviewType] || item.interviewType }}</el-tag>
              <el-tag :type="statusMap[item.status]?.type || 'info'" size="small" effect="plain">{{ statusMap[item.status]?.label || '未知状态' }}</el-tag>
            </div>
          </div>
          <div class="archive-date"><time>{{ formatFullTime(item.createdAt) }}</time><br><span v-if="item.audioDuration">时长 {{ formatDuration(item.audioDuration) }}</span></div>
          <div class="archive-score">
            <template v-if="item.overallScore != null"><span class="archive-score-number" :style="{ color: getScoreColor(item.overallScore) }">{{ item.overallScore }}</span><span class="archive-score-label">{{ getScoreLabel(item.overallScore) }} · 综合评分</span></template>
            <template v-else><span class="archive-score-empty">—</span><span class="archive-score-label">{{ item.status === 0 ? '分析中…' : '暂无评分' }}</span></template>
          </div>
          <div class="archive-actions">
            <RouterLink :to="`/interview/${item.id}`" class="archive-open" :aria-label="`查看复盘：${item.title || '未命名面试'}`">查看复盘 <span aria-hidden="true">→</span></RouterLink>
            <el-dropdown v-if="userStore.hasPermission('interview:manage')" trigger="click" popper-class="editorial-overlay" @command="command => handleArchiveCommand(command, item)">
              <button type="button" class="archive-more" :aria-label="`更多操作：${item.title || '未命名面试'}`">更多操作 ···</button>
              <template #dropdown><el-dropdown-menu>
                <el-dropdown-item v-if="item.status === 2 || item.status === 3" command="retry">重试</el-dropdown-item>
                <el-dropdown-item v-if="item.status === 0" command="cancel">取消处理</el-dropdown-item>
                <el-dropdown-item v-if="item.status === 1" command="reanalyze">重新分析</el-dropdown-item>
                <el-dropdown-item command="rename" :disabled="item.status === 0">编辑面试信息</el-dropdown-item>
                <el-dropdown-item command="delete" divided>删除面试</el-dropdown-item>
              </el-dropdown-menu></template>
            </el-dropdown>
          </div>
        </article>
      </template>
    </div>
    <div v-if="!loadError" class="archive-pagination">
      <BasePagination v-model:current-page="pagination.page" v-model:page-size="pagination.size" :total="pagination.total" @current-change="handlePageChange" @size-change="handleSizeChange" :disabled="loading" />
    </div>
    <el-drawer v-model="recycleVisible" append-to-body class="editorial-overlay recycle-drawer" title="面试回收站 · 保留 7 天" size="min(520px, 100vw)">
      <div v-loading="recycleLoading">
        <el-empty v-if="!recycleData.length" description="回收站为空" />
        <div v-for="item in recycleData" :key="item.id" class="recycle-item">
          <div><strong>{{ item.title }}</strong><p>{{ item.companyName || '未填写公司' }} · {{ item.positionTitle }}</p></div>
          <el-button type="primary" plain @click="handleRestore(item)">恢复</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
  <InterviewInformationDialog v-model="informationVisible" :interview-id="editingInterviewId" @saved="fetchList" />
</template>
