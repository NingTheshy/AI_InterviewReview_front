<script setup>
import { computed, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/useUserStore'
import UserAvatar from '@/components/UserAvatar.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
provide('paginationTarget', '#user-pagination-target')

const username = computed(() => userStore.nickname || userStore.username)
const avatar = computed(() => userStore.avatar)
const isLoggedIn = computed(() => userStore.isLoggedIn)

const navLinks = [
  { path: '/interviews', label: '我的面试' },
  { path: '/interview/upload', label: '上传面试' },
  { path: '/experiences', label: '经验广场' },
  { path: '/my-experiences', label: '我的面经' },
  { path: '/experience-favorites', label: '收藏的面经' }
]

function isActive(path) {
  if (path === '/interviews' && route.name === 'InterviewDetail') return true
  return route.path === path || route.path.startsWith(path + '/')
}

function handleNav(path) {
  router.push(path)
}

function handleCommand(command) {
  switch (command) {
    case 'profile':
      router.push('/profile')
      break
    case 'admin':
      router.push('/management')
      break
    case 'logout':
      userStore.logout()
      break
  }
}

function goLogin() {
  router.push('/login')
}

</script>


<template>
  <div class="user-layout editorial-shell">
    <header class="top-nav">
      <div class="nav-inner">
        <div class="nav-left">
          <RouterLink class="logo" to="/interviews" aria-label="AI 面试复盘首页">
            <span class="logo-mark">复盘</span><span class="logo-divider">/</span>
            <span class="logo-text">AI 面试复盘</span>
          </RouterLink>
          <nav class="nav-links" aria-label="用户主导航">
            <RouterLink v-for="link in navLinks" :key="link.path" :to="link.path"
              :class="['nav-link', { active: isActive(link.path) }]"
              :aria-current="isActive(link.path) ? 'page' : undefined">{{ link.label }}</RouterLink>
          </nav>
        </div>
        <div class="nav-right">
          <el-dropdown v-if="isLoggedIn" trigger="click" popper-class="editorial-overlay" @command="handleCommand">
            <button type="button" class="user-avatar" aria-label="打开用户菜单">
              <UserAvatar :size="30" :avatar="avatar" />
              <span class="user-name">{{ username }}</span><el-icon><ArrowDown /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人信息</el-dropdown-item>
                <el-dropdown-item v-if="userStore.isAdmin" command="admin">管理后台</el-dropdown-item>
                <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button v-else type="primary" @click="goLogin">登录</el-button>
        </div>
      </div>
    </header>
    <main id="workspace-content" class="main-content" :class="{ 'paginated-main': ['InterviewList', 'ExperienceSquare', 'ExperienceDetailPublic', 'MyExperiences', 'ExperienceFavorites'].includes(route.name) }">
      <router-view />
    </main>
    <footer class="site-footer">
      <p>每一次面试，都值得复盘。</p>
      <p>© {{ new Date().getFullYear() }} AI 面试复盘系统</p>
    </footer>
    <div class="user-pagination-dock">
      <div id="user-pagination-target" class="user-pagination-inner"></div>
    </div>
  </div>
</template>
