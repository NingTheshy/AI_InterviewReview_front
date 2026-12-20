<script setup>
import { ref, reactive, computed, watch, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { sendCode, register } from '@/api/auth'
import { useUserStore } from '@/store/useUserStore'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()
const registerFormRef = ref(null)
const loading = ref(false)
const validating = ref(false)
const codeLoading = ref(false)
const codeCountdown = ref(0)
const codeRequestedFor = ref('')
const registerError = ref('')
const accountCreated = ref(false)
const loginFailed = ref(false)
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const capsLock = ref(false)
const busy = computed(() => loading.value || validating.value)
let countdownTimer = null
let disposed = false

const registerForm = reactive({ email: '', username: '', password: '', confirmPassword: '', code: '' })
const registerRules = {
  email: [
    { required: true, whitespace: true, transform: value => value.trim(), message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', transform: value => value.trim(), message: '请输入正确的邮箱地址', trigger: 'blur' }
  ],
  username: [
    { required: true, whitespace: true, transform: value => value.trim(), message: '请输入用户名', trigger: 'blur' },
    { min: 2, max: 50, transform: value => value.trim(), message: '用户名需为 2–50 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, whitespace: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 50, message: '密码需为 6–50 个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    { validator: (_rule, value, callback) => callback(value === registerForm.password ? undefined : new Error('两次输入的密码不一致')), trigger: 'blur' }
  ],
  code: [
    { required: true, whitespace: true, transform: value => value.trim(), message: '请输入验证码', trigger: 'blur' },
    { pattern: /^\d{6}$/, transform: value => value.trim(), message: '请输入 6 位数字验证码', trigger: 'blur' }
  ]
}

function stopCountdown() {
  if (countdownTimer) clearInterval(countdownTimer)
  countdownTimer = null
}

function startCountdown() {
  stopCountdown()
  const expiresAt = Date.now() + 60000
  codeCountdown.value = 60
  countdownTimer = setInterval(() => {
    codeCountdown.value = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
    if (!codeCountdown.value) stopCountdown()
  }, 1000)
}

function clearError() { registerError.value = '' }
function updateCapsLock(event) { capsLock.value = event.getModifierState?.('CapsLock') || false }
function errorMessage(error, fallback) {
  return error.code === 'ERR_NETWORK' || error.message === 'Network Error'
    ? '暂时无法连接服务器，请稍后重试。'
    : error.response?.data?.message || error.message || fallback
}

async function handleSendCode() {
  if (codeLoading.value || busy.value || codeCountdown.value || accountCreated.value) return
  codeLoading.value = true
  clearError()
  try {
    await registerFormRef.value.validateField('email')
  } catch {
    codeLoading.value = false
    return
  }
  const email = registerForm.email.trim()
  try {
    await sendCode({ email })
    if (disposed) return
    registerForm.code = ''
    registerFormRef.value.clearValidate('code')
    codeRequestedFor.value = email
    startCountdown()
  } catch (error) {
    registerError.value = errorMessage(error, '验证码请求失败，请稍后重试。')
  } finally {
    codeLoading.value = false
  }
}

async function handleRegister() {
  if (busy.value || codeLoading.value || accountCreated.value) return
  clearError()
  validating.value = true
  try {
    await registerFormRef.value.validate()
  } catch {
    return
  } finally {
    validating.value = false
  }
  if (disposed) return
  loading.value = true
  const payload = {
    email: registerForm.email.trim(), username: registerForm.username.trim(),
    password: registerForm.password, code: registerForm.code.trim()
  }
  try {
    await register(payload)
    if (disposed) return
    accountCreated.value = true
    stopCountdown()
    try {
      await userStore.login({ account: payload.username, password: payload.password })
    } catch {
      loginFailed.value = true
      return
    }
    if (!disposed) {
      ElMessage.success('注册成功，欢迎来到你的复盘空间')
      await router.replace('/')
    }
  } catch (error) {
    registerError.value = errorMessage(error, '注册未成功，请检查填写内容后重试。')
  } finally {
    loading.value = false
  }
}

watch(() => registerForm.email.trim(), () => {
  registerForm.code = ''
  codeRequestedFor.value = ''
  clearError()
  registerFormRef.value?.clearValidate('code')
})
watch(() => registerForm.password, () => {
  if (registerForm.confirmPassword) registerFormRef.value?.validateField('confirmPassword').catch(() => {})
})
onBeforeUnmount(() => { disposed = true; stopCountdown() })
</script>

<template>
  <div class="editorial-shell auth-page register-page">
    <header class="auth-header">
      <RouterLink class="logo" to="/experiences" aria-label="AI 面试复盘，前往经验广场">
        <span class="logo-mark">复盘</span><span class="logo-divider">/</span><span class="logo-text">AI 面试复盘</span>
      </RouterLink>
      <RouterLink class="auth-guest-link" to="/experiences">先逛经验广场 <span aria-hidden="true">↗</span></RouterLink>
    </header>

    <main class="auth-main">
      <section class="auth-story" aria-labelledby="register-story-title">
        <p class="editorial-kicker">写下新的起点</p>
        <h1 id="register-story-title" class="auth-headline">把每次尝试，<br>写成自己的<span>成长。</span></h1>
        <p class="auth-description">为经历留一份记录，为进步找到方向。<br>从今天开始，积累属于你的面试复盘档案。</p>
        <div class="auth-note" aria-label="复盘寄语">
          <span class="auth-note-mark" aria-hidden="true">“</span>
          <p>下一次从容，来自这一次认真回看。</p>
          <span class="auth-note-caption">写给每一个准备出发的你</span>
        </div>
        <ol class="auth-flow" aria-label="开启复盘的三个步骤">
          <li><span class="auth-flow-index">01</span><strong>创建账号</strong><span>拥有你的复盘空间</span></li>
          <li><span class="auth-flow-index">02</span><strong>留下记录</strong><span>准备简历与面试录音</span></li>
          <li><span class="auth-flow-index">03</span><strong>看见进步</strong><span>读懂反馈，继续向前</span></li>
        </ol>
      </section>

      <section class="auth-form-panel" aria-labelledby="register-title">
        <template v-if="accountCreated && loginFailed">
          <div class="register-complete" role="status">
            <el-icon class="register-complete-icon"><CircleCheck /></el-icon>
            <p class="editorial-kicker">新的起点</p>
            <h2 id="register-title">账号已创建</h2>
            <p>自动登录暂未完成。<br>请使用刚刚设置的用户名或邮箱登录。</p>
            <el-button type="primary" class="register-login-button" @click="router.replace('/login')">前往登录 <span aria-hidden="true">→</span></el-button>
          </div>
        </template>
        <template v-else>
          <div class="auth-form-heading">
            <p class="editorial-kicker">开启复盘</p>
            <h2 id="register-title">注册账号</h2>
            <p>建立你的复盘空间，让每一次经历都有积累。</p>
          </div>
          <el-form ref="registerFormRef" class="auth-form register-form" :model="registerForm" :rules="registerRules"
            :disabled="loading" label-position="top" size="large" aria-label="创建账号" novalidate @submit.prevent="handleRegister">
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="registerForm.email" type="email" name="email" autocomplete="email" inputmode="email"
                placeholder="输入你的邮箱地址" :disabled="codeLoading" autocapitalize="off" :spellcheck="false" @input="clearError">
                <template #prefix><el-icon><Message /></el-icon></template>
              </el-input>
            </el-form-item>
            <el-form-item label="邮箱验证码" prop="code">
              <div class="register-code-row">
                <el-input v-model="registerForm.code" name="code" autocomplete="one-time-code" inputmode="numeric" maxlength="6"
                  placeholder="输入 6 位验证码" @input="clearError">
                  <template #prefix><el-icon><Key /></el-icon></template>
                </el-input>
                <el-button class="register-code-button" native-type="button" :loading="codeLoading" :disabled="codeCountdown > 0 || busy"
                  @click="handleSendCode">{{ codeCountdown > 0 ? `${codeCountdown} 秒后重发` : '获取验证码' }}</el-button>
              </div>
            </el-form-item>
            <el-form-item label="用户名" prop="username">
              <el-input v-model="registerForm.username" name="username" autocomplete="username" placeholder="2–50 个字符，用于登录"
                maxlength="50" autocapitalize="off" :spellcheck="false" @input="clearError">
                <template #prefix><el-icon><User /></el-icon></template>
              </el-input>
            </el-form-item>
            <div class="register-password-row">
              <el-form-item label="密码" prop="password">
                <el-input v-model="registerForm.password" :type="showPassword ? 'text' : 'password'" name="password" autocomplete="new-password"
                  placeholder="设置 6–50 位密码" maxlength="50" @keydown="updateCapsLock" @keyup="updateCapsLock" @blur="capsLock = false" @input="clearError">
                  <template #prefix><el-icon><Lock /></el-icon></template>
                  <template #suffix><button type="button" class="auth-password-toggle" :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                    :aria-pressed="showPassword" :disabled="loading" @click="showPassword = !showPassword"><el-icon><Hide v-if="showPassword" /><View v-else /></el-icon></button></template>
                </el-input>
              </el-form-item>
              <el-form-item label="确认密码" prop="confirmPassword">
                <el-input v-model="registerForm.confirmPassword" :type="showConfirmPassword ? 'text' : 'password'" name="confirmPassword" autocomplete="new-password"
                  placeholder="再次输入密码" maxlength="50" @keydown="updateCapsLock" @keyup="updateCapsLock" @blur="capsLock = false" @input="clearError">
                  <template #prefix><el-icon><Lock /></el-icon></template>
                  <template #suffix><button type="button" class="auth-password-toggle" :aria-label="showConfirmPassword ? '隐藏确认密码' : '显示确认密码'"
                    :aria-pressed="showConfirmPassword" :disabled="loading" @click="showConfirmPassword = !showConfirmPassword"><el-icon><Hide v-if="showConfirmPassword" /><View v-else /></el-icon></button></template>
                </el-input>
              </el-form-item>
            </div>
            <div class="auth-feedback register-feedback" aria-live="polite">
              <p v-if="registerError" class="auth-error" role="alert"><el-icon><Warning /></el-icon><span>{{ registerError }}</span></p>
              <p v-else-if="capsLock" class="auth-caps-hint">大写锁定已开启，请留意密码大小写。</p>
              <p v-else-if="codeRequestedFor" class="register-code-feedback">验证码请求成功，请在 5 分钟内完成验证。</p>
              <p v-else class="register-default-hint">验证码有效期 5 分钟，获取后即可完成注册。</p>
            </div>
            <el-button class="auth-submit" type="primary" native-type="submit" :loading="loading" :disabled="validating || codeLoading">
              {{ loading ? '正在创建你的空间' : '注册并进入复盘空间' }}<span v-if="!loading" class="auth-submit-arrow" aria-hidden="true">→</span>
            </el-button>
          </el-form>
          <div class="auth-register"><span>已有账号？</span><RouterLink to="/login">返回登录 <span aria-hidden="true">↗</span></RouterLink></div>
        </template>
      </section>
    </main>

    <footer class="auth-footer"><p>每一次认真，都在为下一次积累。</p><p>© {{ new Date().getFullYear() }} AI 面试复盘系统</p></footer>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/register.scss';
</style>
