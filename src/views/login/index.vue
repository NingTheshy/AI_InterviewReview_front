<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/store/useUserStore'
import { ElMessage } from 'element-plus'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loginFormRef = ref(null)
const loading = ref(false)
const validating = ref(false)
const showPassword = ref(false)
const capsLock = ref(false)
const loginError = ref('')

const loginForm = reactive({
  account: '',
  password: ''
})

const loginRules = {
  account: [
    { required: true, whitespace: true, message: '请输入用户名或邮箱', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' }
  ]
}

async function handleLogin() {
  if (loading.value || validating.value) return
  loginError.value = ''
  validating.value = true
  try {
    await loginFormRef.value.validate()
  } catch {
    return
  } finally {
    validating.value = false
  }

  loading.value = true
  try {
    await userStore.login({
      account: loginForm.account.trim(),
      password: loginForm.password
    })
    ElMessage.success('登录成功')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/interviews'
    router.replace(redirect)
  } catch (error) {
    const networkError = error.code === 'ERR_NETWORK' || error.message === 'Network Error'
    loginError.value = networkError
      ? '暂时无法连接服务器，请稍后重试。'
      : error.response?.data?.message || error.message || '登录未成功，请检查账号与密码后重试。'
  } finally {
    loading.value = false
  }
}

function updateCapsLock(event) {
  capsLock.value = event.getModifierState?.('CapsLock') || false
}
</script>

<template>
  <div class="editorial-shell auth-page">
    <header class="auth-header">
      <RouterLink class="logo" to="/experiences" aria-label="AI 面试复盘，前往经验广场">
        <span class="logo-mark">复盘</span>
        <span class="logo-divider">/</span>
        <span class="logo-text">AI 面试复盘</span>
      </RouterLink>
      <RouterLink class="auth-guest-link" to="/experiences">
        先逛经验广场 <span aria-hidden="true">↗</span>
      </RouterLink>
    </header>

    <main class="auth-main">
      <section class="auth-story" aria-labelledby="auth-story-title">
        <p class="editorial-kicker">REFLECT. LEARN. GROW. / 每一次经历，都有回响</p>
        <h1 id="auth-story-title" class="auth-headline">
          把经历，<br>变成下一次的<span>底气。</span>
        </h1>
        <p class="auth-description">
          留住面试现场，读懂每一次回答。<br>
          从一次认真复盘，走向下一次从容表达。
        </p>

        <div class="auth-note" aria-label="复盘寄语">
          <span class="auth-note-mark" aria-hidden="true">“</span>
          <p>每一次面试，都值得复盘。</p>
          <span class="auth-note-caption">写给持续进步的你</span>
        </div>

        <ol class="auth-flow" aria-label="面试复盘流程">
          <li><span class="auth-flow-index">01</span><strong>记录现场</strong><span>留下音频与问答</span></li>
          <li><span class="auth-flow-index">02</span><strong>看清表现</strong><span>读懂评分与反馈</span></li>
          <li><span class="auth-flow-index">03</span><strong>积累进步</strong><span>明确下一步方向</span></li>
        </ol>
      </section>

      <section class="auth-form-panel" aria-labelledby="login-title">
        <div class="auth-form-heading">
          <p class="editorial-kicker">WELCOME BACK / 欢迎回来</p>
          <h2 id="login-title">登录你的复盘空间</h2>
          <p>继续记录，继续向前。</p>
        </div>

        <el-form
          ref="loginFormRef"
          class="auth-form"
          :model="loginForm"
          :rules="loginRules"
          :disabled="loading"
          label-position="top"
          size="large"
          aria-label="账号登录"
          @submit.prevent="handleLogin"
        >
          <el-form-item label="用户名或邮箱" prop="account">
            <el-input
              v-model="loginForm.account"
              placeholder="输入用户名或邮箱"
              name="username"
              autocomplete="username"
              autocapitalize="off"
              :spellcheck="false"
              @input="loginError = ''"
            >
              <template #prefix><el-icon><User /></el-icon></template>
            </el-input>
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input
              v-model="loginForm.password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="输入你的密码"
              name="password"
              autocomplete="current-password"
              @keydown="updateCapsLock"
              @keyup="updateCapsLock"
              @blur="capsLock = false"
              @input="loginError = ''"
            >
              <template #prefix><el-icon><Lock /></el-icon></template>
              <template #suffix>
                <button
                  type="button"
                  class="auth-password-toggle"
                  :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                  :aria-pressed="showPassword"
                  :disabled="loading"
                  @click="showPassword = !showPassword"
                >
                  <el-icon><Hide v-if="showPassword" /><View v-else /></el-icon>
                </button>
              </template>
            </el-input>
          </el-form-item>

          <div class="auth-feedback" aria-live="polite">
            <p v-if="loginError" class="auth-error" role="alert">
              <el-icon><Warning /></el-icon><span>{{ loginError }}</span>
            </p>
            <p v-else-if="capsLock" class="auth-caps-hint">大写锁定已开启，请留意密码大小写。</p>
          </div>

          <el-button
            class="auth-submit"
            type="primary"
            native-type="submit"
            :loading="loading"
            :disabled="validating"
          >
            {{ loading ? '正在登录' : '登录并继续' }}
            <span v-if="!loading" class="auth-submit-arrow" aria-hidden="true">→</span>
          </el-button>
        </el-form>

        <div class="auth-register">
          <span>还没有账号？</span>
          <RouterLink to="/register">立即注册 <span aria-hidden="true">↗</span></RouterLink>
        </div>
        <p class="auth-form-footnote">你的下一次进步，从这里开始。</p>
      </section>
    </main>

    <footer class="auth-footer">
      <p>认真回看，持续向前。</p>
      <p>© {{ new Date().getFullYear() }} AI 面试复盘系统</p>
    </footer>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/login.scss';
</style>
