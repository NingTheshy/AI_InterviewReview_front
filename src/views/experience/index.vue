<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { createPaginationState } from '@/utils/pagination'
import { getExperienceList } from '@/api/experience'
import UserAvatar from '@/components/UserAvatar.vue'
import ThumbUpIcon from '@/components/ThumbUpIcon.vue'

const route = useRoute()

const loading = ref(false)
const list = ref([])
const pagination = reactive(createPaginationState())

const searchForm = reactive({
  keyword: '',
  positionTitle: '',
  sortBy: 'publishedAt'
})

const sortOptions = [
  { value: 'publishedAt', label: '最新发布' },
  { value: 'likeCount', label: '最多点赞' },
  { value: 'viewCount', label: '最多浏览' }
]

async function fetchList() {
  loading.value = true
  loadError.value = false
  try {
    const params = {
      page: pagination.page,
      size: pagination.size,
      sortBy: searchForm.sortBy
    }
    if (searchForm.keyword) params.keyword = searchForm.keyword
    if (searchForm.positionTitle) params.positionTitle = searchForm.positionTitle

    const res = await getExperienceList(params)
    list.value = res.data.records
    pagination.total = res.data.total
  } catch (error) {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagination.page = 1
  fetchList()
}

function handleReset() {
  searchForm.keyword = ''
  searchForm.positionTitle = ''
  searchForm.sortBy = 'publishedAt'
  pagination.page = 1
  fetchList()
}

function detailLocation(id) {
  return { path: `/experiences/${id}`, query: { from: route.fullPath } }
}

function handlePageChange(page) {
  pagination.page = page
  fetchList()
}

function formatTime(time) {
  if (!time) return '--'
  const d = new Date(time)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${month}-${day}`
}

onMounted(() => {
  fetchList()
})

const loadError = ref(false)

function handleSizeChange(size) {
  pagination.size = size
  pagination.page = 1
  fetchList()
}
</script>


<template>
  <div class="archive-page experience-page">
    <header class="editorial-masthead">
      <div><p class="editorial-kicker">经验广场</p><h1>别人的经历，也是你的启发。</h1><p class="masthead-description">读一份面经，了解一种思路，为下一次面试积累经验。</p></div>
      <span class="editorial-kicker">分享经历 · 共同进步</span>
    </header>
    <div class="archive-toolbar">
      <h2 class="archive-title">公开面经<span class="archive-count">{{ pagination.total }} 篇经验</span></h2>
      <el-select v-model="searchForm.sortBy" class="archive-sort" aria-label="面经排序" popper-class="editorial-overlay" @change="handleSearch"><el-option v-for="item in sortOptions" :key="item.value" :label="item.label" :value="item.value" /></el-select>
    </div>
    <form class="archive-search" aria-label="面经筛选" @submit.prevent="handleSearch">
      <el-input v-model="searchForm.keyword" class="search-keyword" placeholder="搜索面经标题…" aria-label="搜索面经标题" clearable @clear="handleSearch"><template #prefix><el-icon><Search /></el-icon></template></el-input>
      <el-input v-model="searchForm.positionTitle" class="search-position" placeholder="职位名称" aria-label="职位名称" clearable />
      <el-button type="primary" native-type="submit">筛选</el-button><el-button native-type="button" @click="handleReset">重置</el-button>
    </form>
    <div v-loading="loading" class="archive-list" :aria-busy="loading">
      <div v-if="loadError" class="archive-empty" role="alert"><h2>面经加载失败</h2><p>请检查网络连接后重试。</p><el-button @click="fetchList">重新加载</el-button></div>
      <div v-else-if="!loading && !list.length" class="archive-empty"><span class="archive-empty-number">/</span><h2>{{ searchForm.keyword || searchForm.positionTitle ? '没有找到匹配的面经' : '期待第一份经验分享' }}</h2><p>每一段真实经历，都可能成为他人的启发。</p><el-button v-if="searchForm.keyword || searchForm.positionTitle" @click="handleReset">清除筛选</el-button></div>
      <template v-else>
        <article v-for="(item, index) in list" :key="item.id" class="archive-row experience-row">
          <span class="archive-index">{{ String((pagination.page - 1) * pagination.size + index + 1).padStart(2, '0') }}</span>
          <div class="archive-record">
            <p class="editorial-kicker">{{ item.positionTitle || '面试经验' }} / {{ item.questionCount || 0 }} 道题目</p>
            <h2><RouterLink :to="detailLocation(item.id)">{{ item.title || '未命名面经' }}</RouterLink></h2>
            <div class="experience-author"><UserAvatar :size="23" :avatar="item.authorAvatar" /><span class="experience-author-name">{{ item.authorNickname || '匿名用户' }}</span><span aria-hidden="true">·</span><time>{{ formatTime(item.publishedAt) }} 发布</time></div>
          </div>
          <div class="experience-stats">
            <span><el-icon><View /></el-icon>{{ item.viewCount || 0 }} 浏览</span>
            <span><el-icon><CollectionTag /></el-icon>{{ item.favoriteCount || 0 }} 收藏</span>
            <span><el-icon><ThumbUpIcon /></el-icon>{{ item.likeCount || 0 }} 点赞</span>
            <span><el-icon><Document /></el-icon>{{ item.questionCount || 0 }} 题</span>
          </div>
          <div class="archive-actions"><RouterLink :to="detailLocation(item.id)" class="archive-open" :aria-label="`阅读面经：${item.title || '未命名面经'}`">阅读面经 <span aria-hidden="true">→</span></RouterLink></div>
        </article>
      </template>
    </div>
    <div v-if="pagination.total > 0 && !loadError" class="archive-pagination"><BasePagination v-model:current-page="pagination.page" v-model:page-size="pagination.size" :total="pagination.total" @current-change="handlePageChange" @size-change="handleSizeChange" :disabled="loading" /></div>
  </div>
</template>
