<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAppStore } from '@/store/useAppStore'
import { useUserStore } from '@/store/useUserStore'
import { usePermissionStore } from '@/store/usePermissionStore'
import UserAvatar from '@/components/UserAvatar.vue'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const userStore = useUserStore()
const permissionStore = usePermissionStore()
const sidebarOpened = computed(() => appStore.sidebarOpened)
const username = computed(() => userStore.nickname || userStore.username)
const avatar = computed(() => userStore.avatar)
const fullscreen = ref(Boolean(document.fullscreenElement))
const homeRoute = computed(() => {
  const children = permissionStore.routes.find(item => item.path === '/management')?.children || []
  const first = children.find(item => item.path === 'stats') || children.find(item => !item.meta?.hidden)
  return first ? { path: `/management/${first.path}`, title: first.meta?.title } : { path: '/', title: '首页' }
})
function handleCommand(command) {
  if (command === 'profile') router.push('/profile')
  if (command === 'logout') userStore.logout()
}
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
    else ElMessage.warning('当前浏览器暂不支持全屏')
  } catch { ElMessage.warning('暂时无法切换全屏，请稍后重试') }
}
function updateFullscreen() { fullscreen.value = Boolean(document.fullscreenElement) }
onMounted(() => document.addEventListener('fullscreenchange', updateFullscreen))
onBeforeUnmount(() => document.removeEventListener('fullscreenchange', updateFullscreen))
</script>

<template>
  <header class="navbar">
    <div class="navbar-left">
      <button type="button" class="hamburger navbar-action" :aria-label="sidebarOpened ? '收起侧栏' : '展开侧栏'" :aria-expanded="sidebarOpened" @click="appStore.toggleSidebar()">
        <el-icon :size="20"><Fold v-if="sidebarOpened" /><Expand v-else /></el-icon>
      </button>
      <span class="navbar-workspace">管理工作台</span><span class="navbar-divider" aria-hidden="true">/</span>
      <el-breadcrumb separator="/">
        <el-breadcrumb-item :to="{ path: homeRoute.path }">{{ homeRoute.title }}</el-breadcrumb-item>
        <el-breadcrumb-item v-if="route.meta?.title && route.path !== homeRoute.path">{{ route.meta.title }}</el-breadcrumb-item>
      </el-breadcrumb>
    </div>
    <div class="navbar-right">
      <button type="button" class="navbar-front-link" aria-label="返回前台首页" @click="router.push('/')"><el-icon :size="16"><HomeFilled /></el-icon><span>返回前台</span></button>
      <span class="navbar-divider" aria-hidden="true"></span>
      <el-tooltip :content="fullscreen ? '退出全屏' : '全屏'" placement="bottom">
        <button type="button" class="navbar-action" :aria-label="fullscreen ? '退出全屏' : '全屏'" :aria-pressed="fullscreen" @click="toggleFullscreen"><el-icon :size="18"><FullScreen /></el-icon></button>
      </el-tooltip>
      <el-dropdown trigger="click" popper-class="admin-overlay" @command="handleCommand">
        <button type="button" class="user-info" aria-label="打开管理账号菜单" aria-haspopup="menu">
          <UserAvatar :size="30" :avatar="avatar" /><span class="username">{{ username }}</span><el-icon :size="12"><ArrowDown /></el-icon>
        </button>
        <template #dropdown><el-dropdown-menu><el-dropdown-item command="profile">个人信息</el-dropdown-item><el-dropdown-item divided command="logout">退出登录</el-dropdown-item></el-dropdown-menu></template>
      </el-dropdown>
    </div>
  </header>
</template>

<style scoped>
.navbar { height: 64px; flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; padding: 0 28px; gap: 20px; background: var(--paper); border-bottom: 1px solid var(--rule); }
.navbar-left, .navbar-right { display: flex; align-items: center; }
.navbar-left { gap: 16px; min-width: 0; }
.navbar-right { gap: 10px; flex-shrink: 0; }
.navbar-workspace { color: var(--muted); font-size: 12px; white-space: nowrap; }
.navbar-divider { color: var(--rule); }
.navbar-right > .navbar-divider { width: 1px; height: 20px; background: var(--rule); margin: 0 3px; }
.navbar-action { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; flex-shrink: 0; border: 0; padding: 0; border-radius: 3px; background: transparent; color: var(--ink); cursor: pointer; }
.navbar-action:hover, .user-info:hover { background: var(--paper-inset); color: var(--accent); }
.navbar-front-link { display: inline-flex; align-items: center; gap: 8px; border: 0; background: transparent; color: var(--muted); font: 12px var(--body-font); padding: 8px; cursor: pointer; }
.navbar-front-link:hover { color: var(--accent); }
.user-info { display: flex; align-items: center; gap: 10px; padding: 4px 6px; border: 0; border-radius: 3px; background: transparent; color: var(--ink); cursor: pointer; font: inherit; }
.username { max-width: 120px; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
:deep(.el-breadcrumb__inner), :deep(.el-breadcrumb__inner.is-link) { font-size: 12px; font-weight: 400; color: var(--ink); }
:deep(.el-breadcrumb__separator) { color: var(--rule); font-weight: 400; }
@media (max-width: 1100px) { .navbar-workspace, .navbar-left > .navbar-divider { display: none; } }
@media (max-width: 768px) { .navbar { padding: 0 16px; } .username, .navbar-front-link > span { display: none; } .navbar-right { gap: 4px; } }
</style>
