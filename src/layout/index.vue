<script setup>
import { computed, onMounted, provide, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/store/useAppStore'
import Sidebar from './components/Sidebar.vue'
import Navbar from './components/Navbar.vue'
import AppMain from './components/AppMain.vue'
import TagsView from './components/TagsView.vue'

const appStore = useAppStore()
const route = useRoute()
const router = useRouter()
const viewVersions = reactive({})
provide('paginationTarget', '#admin-pagination-target')
provide('refreshAdminView', async path => {
  if (route.path !== path) await router.push(path)
  viewVersions[path] = (viewVersions[path] || 0) + 1
})
const sidebarOpened = computed(() => appStore.sidebarOpened)

function handleOverlayClick() {
  appStore.closeSidebar()
}

onMounted(() => {
  if (window.matchMedia('(max-width: 768px)').matches) appStore.closeSidebar()
})
</script>

<template>
  <div class="app-wrapper admin-shell" :class="{ 'sidebar-collapsed': !sidebarOpened }">
    <!-- 移动端遮罩层 -->
    <div
      v-if="sidebarOpened"
      class="drawer-bg"
      @click="handleOverlayClick"
    />
    <Sidebar class="sidebar-container" />
    <div class="main-container">
      <Navbar />
      <TagsView />
      <AppMain :view-versions="viewVersions" />
      <div class="admin-pagination-dock">
        <div id="admin-pagination-target"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-wrapper {
  display: flex;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  position: relative;
}

.sidebar-container {
  flex-shrink: 0;
  width: 218px;
  height: 100vh;
  overflow: hidden;
  transition: width 0.28s cubic-bezier(.2,.8,.2,1);
  box-shadow: none;
}

.sidebar-collapsed .sidebar-container {
  width: 64px;
}

.main-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
  background: var(--paper);
}

.admin-pagination-dock {
  display: none;
  position: fixed;
  left: 218px;
  right: 0;
  bottom: 0;
  z-index: 90;
  padding: 0 32px;
  background: var(--paper);
  border-top: 1px solid var(--rule);
}

.admin-pagination-dock:has(.app-pagination) { display: block; }
.sidebar-collapsed .admin-pagination-dock { left: 64px; }

.drawer-bg {
  display: none;
}

@media screen and (max-width: 768px) {
  .admin-pagination-dock,
  .sidebar-collapsed .admin-pagination-dock { left: 0; padding: 0 14px; }
  .sidebar-container {
    position: absolute;
    z-index: 1000;
    left: 0;
    top: 0;
    width: 218px;
  }

  .sidebar-collapsed .sidebar-container {
    width: 218px;
    transform: translateX(-100%);
  }

  .drawer-bg {
    display: block;
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: #000;
    opacity: 0.3;
    z-index: 999;
  }
}
</style>
