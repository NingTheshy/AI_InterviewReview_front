<script setup>
import { computed, ref, onMounted } from 'vue'
import { getStatsOverview } from '@/api/admin'
import { useUserStore } from '@/store/useUserStore'
import AdminPageHeader from '@/components/AdminPageHeader.vue'

const userStore = useUserStore()
const loading = ref(true)
const loadError = ref(false)
const stats = ref(null)
const metrics = computed(() => [
  { label: '用户总数', value: stats.value?.totalUsers, today: stats.value?.todayNewUsers, icon: 'User' },
  { label: '面试记录', value: stats.value?.totalInterviews, today: stats.value?.todayNewInterviews, icon: 'Microphone' },
  { label: '公开面经', value: stats.value?.totalExperiences, note: '当前正常公开的面经', icon: 'Document' },
  { label: '评论总数', value: stats.value?.totalComments, note: '面经讨论与交流记录', icon: 'ChatDotRound' }
])
const statuses = computed(() => [
  { key: 'completed', label: '已完成', color: '#52705a' },
  { key: 'processing', label: '处理中', color: '#b74b32' },
  { key: 'failed', label: '失败', color: '#a47730' },
  { key: 'cancelled', label: '已取消', color: '#898e80' }
].map(item => ({ ...item, count: stats.value?.statusDistribution?.[item.key] })))
const shortcuts = computed(() => [
  { path: '/management/interviews', label: '面试档案', description: '处理进度与完整复盘', permission: 'interview:read_all' },
  { path: '/management/experiences', label: '公开内容', description: '题目分享与内容管理', permission: 'experience:read_all' },
  { path: '/management/audit-logs', label: '操作记录', description: '账号与内容变更追溯', permission: 'audit:read' }
].filter(item => userStore.hasPermission(item.permission)))
const averageScore = computed(() => stats.value?.averageScore == null ? '—' : Number(stats.value.averageScore).toFixed(1))
function countLabel(value) { return value == null ? '—' : Number(value).toLocaleString('zh-CN') }
function percentage(value) {
  const total = Number(stats.value?.totalInterviews || 0)
  return total ? Math.max(0, Math.min(100, Number(value || 0) / total * 100)) : 0
}
async function fetchOverview() {
  if (loading.value && stats.value) return
  loading.value = true
  loadError.value = false
  try { stats.value = (await getStatsOverview()).data }
  catch { loadError.value = true }
  finally { loading.value = false }
}
onMounted(fetchOverview)
</script>

<template>
  <div class="admin-stats">
    <AdminPageHeader title="系统统计" eyebrow="运行概览" description="从账号、面试与公开内容，了解系统当前的运行情况。">
      <el-button icon="Refresh" :loading="loading" @click="fetchOverview">刷新数据</el-button>
    </AdminPageHeader>
    <div v-if="loadError" class="stats-state" role="alert"><h2>统计数据加载失败</h2><p>请检查网络连接后重试。</p><el-button @click="fetchOverview">重新加载</el-button></div>
    <el-skeleton v-else-if="loading && !stats" :rows="8" animated />
    <div v-else-if="stats" v-loading="loading">
      <div class="stats-metrics">
        <section v-for="metric in metrics" :key="metric.label" class="stats-metric">
          <div class="stats-metric-heading"><h2>{{ metric.label }}</h2><el-icon><component :is="metric.icon" /></el-icon></div>
          <p class="stats-metric-value">{{ countLabel(metric.value) }}</p>
          <p class="stats-metric-note"><template v-if="metric.today != null"><span>+{{ countLabel(metric.today) }}</span> 今日新增</template><template v-else>{{ metric.note }}</template></p>
        </section>
      </div>
      <div class="stats-analysis">
        <section class="stats-distribution">
          <div class="stats-panel-heading"><p class="stats-eyebrow">处理状态</p><h2>面试处理分布</h2><p>各状态占全部面试记录的比例</p></div>
          <div v-for="status in statuses" :key="status.key" class="stats-status">
            <div class="stats-status-heading"><span><i :style="{ background: status.color }"></i>{{ status.label }}</span><strong>{{ countLabel(status.count) }} <small>场</small></strong></div>
            <div class="stats-bar" role="img" :aria-label="`${status.label} ${countLabel(status.count)} 场`"><span :style="{ width: percentage(status.count) + '%', background: status.color }"></span></div>
          </div>
        </section>
        <section class="stats-score">
          <p class="stats-eyebrow">复盘质量</p><h2>平均面试评分</h2>
          <p class="stats-score-value">{{ averageScore }}<span v-if="stats.averageScore != null">分</span></p>
          <p class="stats-score-note">{{ stats.averageScore == null ? '尚无已完成且包含评分的面试。' : '仅统计已完成且包含评分的面试。' }}</p>
          <div class="stats-score-caption"><span>已完成面试</span><strong>{{ countLabel(stats.statusDistribution?.completed) }} 场</strong></div>
        </section>
      </div>
      <section v-if="shortcuts.length" class="stats-shortcuts" aria-label="常用管理入口">
        <RouterLink v-for="shortcut in shortcuts" :key="shortcut.path" :to="shortcut.path"><div><h2>{{ shortcut.label }}</h2><p>{{ shortcut.description }}</p></div><el-icon><ArrowRight /></el-icon></RouterLink>
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/admin-stats.scss';
</style>
