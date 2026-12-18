<script setup>
import { ref, onMounted } from 'vue'
import { DEFAULT_PAGE_SIZE } from '@/utils/pagination'
import { ElMessage } from 'element-plus'
import ExperienceFeedItem from '@/components/ExperienceFeedItem.vue'
import { getExperienceFavorites } from '@/api/publication'
import { unfavoriteExperience } from '@/api/experience'
const rows = ref([])
const page = ref(1)
const pageSize = ref(DEFAULT_PAGE_SIZE)
const total = ref(0)
const loading = ref(true)
const loadError = ref(false)
const removingId = ref(null)
async function load() {
  loading.value = true
  loadError.value = false
  try {
    const res = await getExperienceFavorites({ page: page.value, size: pageSize.value })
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
async function remove(row) {
  if (removingId.value !== null) return
  removingId.value = row.id
  try {
    await unfavoriteExperience(row.id)
    ElMessage.success('已取消收藏')
    await load()
  } catch {
    // Request failures are displayed by the API interceptor.
  } finally {
    removingId.value = null
  }
}
onMounted(load)
</script>
<template>
  <div class="experience-journal">
    <header class="journal-heading">
      <div>
        <p class="editorial-kicker">SAVED FOR LATER / 值得回看</p>
        <h1>收藏的面经</h1>
        <p class="journal-description">把有启发的经历留在这里，在需要的时候重新翻阅。</p>
      </div>
      <RouterLink to="/experiences" class="journal-heading-link">发现更多面经 <span aria-hidden="true">↗</span></RouterLink>
    </header>
    <div class="journal-toolbar"><h2>我的收藏</h2><span>共 {{ total }} 篇面经</span></div>
    <div v-loading="loading" class="journal-feed" :aria-busy="loading">
      <div v-if="loadError" class="archive-empty" role="alert">
        <h2>收藏加载失败</h2><p>请检查网络连接后重试。</p><el-button @click="load">重新加载</el-button>
      </div>
      <div v-else-if="!loading && !rows.length" class="archive-empty">
        <h2>把有启发的面经留在这里</h2>
        <p>浏览经验广场，收藏你想再次阅读的面经。</p>
        <RouterLink to="/experiences" class="journal-heading-link">去经验广场看看 →</RouterLink>
      </div>
      <template v-else>
        <ExperienceFeedItem v-for="row in rows" :key="row.id" :item="row"
          :busy="removingId === row.id" @remove="remove" />
      </template>
    </div>
    <div v-if="total > 0 && !loadError" class="journal-pagination">
      <BasePagination v-model:current-page="page" v-model:page-size="pageSize" :total="total" @current-change="load" @size-change="load" :disabled="loading" />
    </div>
  </div>
</template>
