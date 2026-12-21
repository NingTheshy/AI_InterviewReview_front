<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/store/useAppStore'
import { usePermissionStore } from '@/store/usePermissionStore'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const permissionStore = usePermissionStore()

const sidebarOpened = computed(() => appStore.sidebarOpened)
const activeMenu = computed(() => route.path)
const adminRoutes = computed(() => permissionStore.routes.find(item => item.path === '/management')?.children?.filter(item => !item.meta?.hidden) || [])
const dashboardRoute = computed(() => adminRoutes.value.find(item => item.path === 'stats'))
const managementRoutes = computed(() => adminRoutes.value.filter(item => item.path !== 'stats'))

function handleMenuSelect(index) {
  router.push(index)
  if (window.matchMedia('(max-width: 768px)').matches) appStore.closeSidebar()
}
</script>

<template>
  <div class="sidebar" :class="{ collapsed: !sidebarOpened }">
    <div class="sidebar-logo">
      <img src="@/assets/logo.svg" alt="AI 面试复盘标志" width="32" height="32" class="logo-img" />
      <div v-show="sidebarOpened" class="logo-copy">
        <span class="logo-title">AI 面试复盘</span>
        <span class="logo-caption">管理工作台</span>
      </div>
    </div>
    <el-scrollbar class="sidebar-scroll">
      <el-menu
        :default-active="activeMenu"
        :collapse="!sidebarOpened"
        :collapse-transition="false"
        @select="handleMenuSelect"
      >
        <div v-if="sidebarOpened && dashboardRoute" class="menu-section">工作台</div>
        <el-menu-item v-if="dashboardRoute" :index="`/management/${dashboardRoute.path}`">
          <el-icon><component :is="dashboardRoute.meta?.icon" /></el-icon>
          <template #title>{{ dashboardRoute.meta?.title }}</template>
        </el-menu-item>
        <div v-if="sidebarOpened && managementRoutes.length" class="menu-section menu-section-spaced">业务管理</div>
        <div v-else-if="managementRoutes.length" class="menu-divider" />
        <el-menu-item v-for="item in managementRoutes" :key="item.path" :index="`/management/${item.path}`">
          <el-icon><component :is="item.meta?.icon" /></el-icon>
          <template #title>{{ item.meta?.title }}</template>
        </el-menu-item>
      </el-menu>
    </el-scrollbar>
    <div v-show="sidebarOpened" class="sidebar-footer">面试复盘 <span>·</span> 管理后台</div>
  </div>
</template>

<style scoped>
.sidebar { height: 100%; background: var(--admin-sidebar-bg); display: flex; flex-direction: column; border-right: 1px solid #3f4239; }
.sidebar-logo { height: 80px; flex-shrink: 0; display: flex; align-items: center; gap: 12px; padding: 0 20px; border-bottom: 1px solid #ffffff12; overflow: hidden; }
.logo-img { width: 32px; height: 32px; flex-shrink: 0; }
.sidebar.collapsed .sidebar-logo { justify-content: center; padding: 0; }
.logo-copy { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.logo-title { color: #faf8f2; font: 19px var(--display-font); white-space: nowrap; }
.logo-caption { color: #b0b3a5; font-size: 10px; letter-spacing: .14em; }
.sidebar-scroll { flex: 1; min-height: 0; }
.menu-section { padding: 24px 24px 10px; color: #92988a; font-size: 10px; letter-spacing: .12em; }
.menu-section-spaced { padding-top: 30px; }
.menu-divider { height: 1px; margin: 18px 16px; background: #ffffff14; }
.sidebar-footer { padding: 22px 20px; color: #a2a798; font-size: 11px; letter-spacing: .08em; white-space: nowrap; text-align: center; border-top: 1px solid #ffffff12; }
.sidebar-footer span { color: #d99a84; }
.el-menu { border-right: 0; background: transparent; }
:deep(.el-menu-item) { height: 46px; line-height: 46px; margin: 3px 12px; width: auto; border-radius: 3px; color: #c4c8bb; font-size: 13px; }
:deep(.el-menu-item .el-icon) { font-size: 18px; }
:deep(.el-menu-item:hover) { background: #ffffff0a !important; color: #faf8f2; }
:deep(.el-menu-item.is-active) { background: #f7f4ed12 !important; color: #f2c5b1 !important; font-weight: 500; }
:deep(.el-menu-item.is-active)::before { content: ''; position: absolute; left: 0; top: 12px; bottom: 12px; width: 3px; border-radius: 0; background: #cf775d; }
:deep(.el-menu--collapse .el-menu-item) { justify-content: center; padding: 0 !important; margin-left: 8px; margin-right: 8px; }
</style>
