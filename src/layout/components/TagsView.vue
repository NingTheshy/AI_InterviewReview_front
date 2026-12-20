<script setup>
import { ref, watch, nextTick, onMounted, onBeforeUnmount, inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePermissionStore } from '@/store/usePermissionStore'

const route = useRoute()
const router = useRouter()
const permissionStore = usePermissionStore()
const refreshAdminView = inject('refreshAdminView')

const visitedViews = ref([])
const contextMenu = ref({ visible: false, left: 0, top: 0 })
const selectedTag = ref(null)
const scrollWrapper = ref(null)

// 固定标签（首页）
const affixTags = ref([])

// 从路由配置中获取固定标签
function getAffixTags() {
  const children = permissionStore.routes.find(item => item.path === '/management')?.children || []
  const home = children.find(item => item.path === 'stats') || children.find(item => !item.meta?.hidden)
  if (!home) return []
  const path = `/management/${home.path}`
  return [{ path, name: home.name, meta: { title: home.meta?.title, affix: true }, fullPath: path }]
}

function isActive(tag) {
  return tag.path === route.path
}

function addView(view) {
  if (visitedViews.value.some(v => v.path === view.path)) return
  visitedViews.value.push({
    path: view.path,
    name: view.name,
    meta: { ...view.meta },
    fullPath: view.fullPath || view.path
  })
}

function addVisitedView() {
  const { path, name, meta, fullPath } = route
  if (meta?.hidden) return
  addView({ path, name, meta, fullPath })
}

// 关闭标签
function closeSelectedTag(view) {
  const index = visitedViews.value.findIndex(v => v.path === view.path)
  if (index === -1) return
  visitedViews.value.splice(index, 1)

  // 如果关闭的是当前标签，跳转到最后一个标签
  if (isActive(view)) {
    const lastView = visitedViews.value[visitedViews.value.length - 1]
    if (lastView) {
      router.push(lastView.fullPath || lastView.path)
    } else {
      router.push(affixTags.value[0]?.path || '/')
    }
  }
}

// 关闭其他标签
function closeOthersTags() {
  if (!selectedTag.value) return
  visitedViews.value = visitedViews.value.filter(
    v => v.meta?.affix || v.path === selectedTag.value.path
  )
  if (!isActive(selectedTag.value)) {
    router.push(selectedTag.value.fullPath || selectedTag.value.path)
  }
}

// 关闭所有标签
function closeAllTags() {
  visitedViews.value = visitedViews.value.filter(v => v.meta?.affix)
  router.push(affixTags.value[0]?.path || '/')
}

// 刷新当前标签
function refreshSelectedTag() {
  if (!selectedTag.value) return
  refreshAdminView?.(selectedTag.value.path)
}

// 右键菜单
function openContextMenu(e, view) {
  e.preventDefault()
  selectedTag.value = view
  contextMenu.value = {
    visible: true,
    left: e.clientX,
    top: e.clientY
  }
}

function closeContextMenu() {
  contextMenu.value.visible = false
}

// 滚动到当前标签
function moveToCurrentTag() {
  nextTick(() => {
    const tags = document.querySelectorAll('.tags-view-item')
    for (const tag of tags) {
      if (tag.dataset.path === route.path) {
        tag.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
        break
      }
    }
  })
}

// 存储到 sessionStorage
function saveViews() {
  sessionStorage.setItem('tagsView', JSON.stringify(visitedViews.value))
}

function loadViews() {
  const stored = sessionStorage.getItem('tagsView')
  if (stored) {
    try {
      const allowedPaths = new Set((permissionStore.routes.find(item => item.path === '/management')?.children || []).map(item => `/management/${item.path}`))
      visitedViews.value = JSON.parse(stored).filter(item => allowedPaths.has(item.path))
    } catch (e) {
      visitedViews.value = []
    }
  }
}

// 初始化
onMounted(() => {
  affixTags.value = getAffixTags()
  loadViews()
  // 以当前权限生成的固定标签为准，避免旧会话的标签仍可关闭或指向无权限页面。
  visitedViews.value = [
    ...affixTags.value,
    ...visitedViews.value.filter(view => !affixTags.value.some(tag => tag.path === view.path))
  ]
  addVisitedView()
  // 点击其他区域关闭右键菜单
  document.addEventListener('click', closeContextMenu)
})
onBeforeUnmount(() => document.removeEventListener('click', closeContextMenu))

// 监听路由变化
watch(() => route.path, () => {
  addVisitedView()
  moveToCurrentTag()
}, { immediate: false })

watch(visitedViews, () => {
  saveViews()
}, { deep: true })
</script>

<template>
  <div class="tags-view-container">
    <div ref="scrollWrapper" class="tags-view-wrapper">
      <router-link
        v-for="tag in visitedViews"
        :key="tag.path"
        :to="tag.fullPath || tag.path"
        :class="['tags-view-item', { active: isActive(tag) }]"
        :data-path="tag.path"
        @contextmenu.prevent="openContextMenu($event, tag)"
      >
        {{ tag.meta?.title }}
        <el-icon
          v-if="!tag.meta?.affix"
          class="tag-close"
          @click.prevent.stop="closeSelectedTag(tag)"
        >
          <Close />
        </el-icon>
      </router-link>
    </div>

    <!-- 右键菜单 -->
    <teleport to="body">
      <ul
        v-show="contextMenu.visible"
        :style="{ left: contextMenu.left + 'px', top: contextMenu.top + 'px' }"
        class="contextmenu admin-overlay"
      >
        <li><button type="button" @click="refreshSelectedTag">刷新</button></li>
        <li v-if="!selectedTag?.meta?.affix"><button type="button" @click="closeSelectedTag(selectedTag)">关闭</button></li>
        <li><button type="button" @click="closeOthersTags">关闭其他</button></li>
        <li><button type="button" @click="closeAllTags">关闭所有</button></li>
      </ul>
    </teleport>
  </div>
</template>

<style scoped>
.tags-view-container {
  height: 44px;
  flex-shrink: 0;
  width: 100%;
  background: var(--paper);
  border-bottom: 1px solid var(--rule);
}

.tags-view-wrapper {
  display: flex;
  align-items: center;
  height: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  white-space: nowrap;
  padding: 0 24px;
  gap: 18px;
}

.tags-view-wrapper::-webkit-scrollbar {
  height: 0;
}

.tags-view-item {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: 100%;
  padding: 0 8px;
  font-size: 12px;
  color: var(--muted);
  background: transparent;
  border-bottom: 2px solid transparent;
  text-decoration: none;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.2s;
}

.tags-view-item:hover {
  color: var(--ink);
}

.tags-view-item.active {
  color: var(--ink);
  border-bottom-color: var(--accent);
}

.tag-close {
  font-size: 12px;
  border-radius: 50%;
  transition: all 0.2s;
}

.tag-close:hover {
  background-color: rgba(0, 0, 0, 0.15);
}
</style>

<style>
/* 右键菜单样式（非 scoped，因为 teleport 到 body） */
.contextmenu {
  position: fixed;
  z-index: 3000;
  margin: 0;
  padding: 6px;
  background: #faf8f2;
  border: 1px solid #d8d6cb;
  border-radius: 3px;
  box-shadow: 0 8px 24px #282b2518;
  list-style: none;
  font-size: 12px;
  color: #282b25;
}

.contextmenu li {
  margin: 0;
  padding: 0;
}

.contextmenu button { display: block; width: 100%; min-width: 116px; padding: 9px 14px; border: 0; background: transparent; text-align: left; font: inherit; color: inherit; cursor: pointer; }
.contextmenu button:hover {
  background: #eeece3;
}
</style>
