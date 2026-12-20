<script setup>
import { ref, reactive, computed, watch, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/useUserStore'
import { updateProfile, uploadAvatar, changePassword } from '@/api/auth'
import { ElMessage } from 'element-plus'
import UserAvatar from '@/components/UserAvatar.vue'

const router = useRouter()
const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)
const displayName = computed(() => userInfo.value?.nickname || userInfo.value?.username || '我的账号')
const roleLabels = computed(() => [...new Set((userInfo.value?.roles || []).map(role => ({ admin: '管理员', user: '普通用户' })[role] || '其他角色'))])
const profileFormRef = ref(null)
const profileLoading = ref(false)
const profileSaved = ref(false)
const profileForm = reactive({ nickname: userInfo.value?.nickname || '' })
const profileChanged = computed(() => profileForm.nickname.trim() !== (userInfo.value?.nickname || ''))
const profileRules = { nickname: [{ max: 50, message: '昵称不超过 50 个字符', trigger: 'blur' }] }

const avatarInput = ref(null)
const avatarFile = ref(null)
const avatarPreviewUrl = ref('')
const avatarLoading = ref(false)
const avatarSaved = ref(false)
const passwordFormRef = ref(null)
const passwordLoading = ref(false)
const actionBusy = computed(() => profileLoading.value || avatarLoading.value || passwordLoading.value)
const passwordForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })
const passwordRules = {
  oldPassword: [{ required: true, whitespace: true, message: '请输入当前密码', trigger: 'blur' }],
  newPassword: [
    { required: true, whitespace: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 50, message: '密码长度为 6–50 个字符', trigger: 'blur' },
    { validator: (_rule, value, callback) => callback(value && value === passwordForm.oldPassword ? new Error('新密码不能与当前密码相同') : undefined), trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: (_rule, value, callback) => callback(value !== passwordForm.newPassword ? new Error('两次输入的密码不一致') : undefined), trigger: 'blur' }
  ]
}

watch(() => profileForm.nickname, () => { profileSaved.value = false }, { flush: 'sync' })
watch(() => passwordForm.newPassword, () => {
  if (passwordForm.confirmPassword) passwordFormRef.value?.validateField('confirmPassword').catch(() => {})
})

async function handleUpdateProfile() {
  if (actionBusy.value || !profileChanged.value) return
  profileLoading.value = true
  profileSaved.value = false
  try {
    await profileFormRef.value.validate()
    const nickname = profileForm.nickname.trim()
    await updateProfile({ nickname })
    userStore.userInfo = { ...userInfo.value, nickname }
    profileForm.nickname = nickname
    profileSaved.value = true
    ElMessage.success('个人资料已保存')
  } catch {
    // Field validation and the request interceptor provide failure feedback.
  } finally { profileLoading.value = false }
}

function clearPreview() {
  if (avatarPreviewUrl.value) URL.revokeObjectURL(avatarPreviewUrl.value)
  avatarPreviewUrl.value = ''
}
function discardAvatar() {
  if (avatarLoading.value) return
  avatarFile.value = null
  clearPreview()
  if (avatarInput.value) avatarInput.value.value = ''
}
function handleAvatarSelected(event) {
  const file = event.target.files?.[0]
  if (!file || actionBusy.value) return
  event.target.value = ''
  const name = file.name.toLowerCase()
  const valid = file.size > 0 && file.size <= 5 * 1024 * 1024
    && ((file.type === 'image/jpeg' && /\.jpe?g$/.test(name)) || (file.type === 'image/png' && name.endsWith('.png')))
  if (!valid) return ElMessage.error('请选择不超过 5 MB 的 JPG 或 PNG 图片')
  clearPreview()
  avatarSaved.value = false
  avatarFile.value = file
  avatarPreviewUrl.value = URL.createObjectURL(file)
}
function handlePreviewError() {
  discardAvatar()
  ElMessage.error('图片无法读取，请重新选择 JPG 或 PNG 图片')
}
async function handleAvatarUpload() {
  if (!avatarFile.value || actionBusy.value) return
  avatarLoading.value = true
  try {
    await uploadAvatar(avatarFile.value)
    await userStore.fetchUserInfo()
    clearPreview()
    avatarFile.value = null
    avatarSaved.value = true
    ElMessage.success('头像已更新')
  } catch {
    // Retain the selected image so an unsuccessful upload can be retried.
  } finally { avatarLoading.value = false }
}

function resetPassword() {
  passwordFormRef.value?.resetFields()
}
async function handleChangePassword() {
  if (actionBusy.value) return
  passwordLoading.value = true
  try {
    await passwordFormRef.value.validate()
    await changePassword({ oldPassword: passwordForm.oldPassword, newPassword: passwordForm.newPassword })
    resetPassword()
    userStore.reset()
    ElMessage.success('密码修改成功，请使用新密码登录')
    await router.replace({ path: '/login', query: { redirect: '/profile' } })
  } catch {
    // The request interceptor displays server errors without clearing the form.
  } finally { passwordLoading.value = false }
}
onBeforeUnmount(clearPreview)
</script>

<template>
  <div class="profile-page">
    <header class="editorial-masthead profile-masthead">
      <div>
        <p class="editorial-kicker">个人空间</p>
        <h1>个人信息</h1>
        <p class="masthead-description">管理你的公开资料，也照顾好账号安全。</p>
      </div>
      <span class="profile-masthead-note"><el-icon><Setting /></el-icon>资料与安全设置</span>
    </header>

    <div class="profile-layout">
      <aside class="profile-overview" aria-label="账号概览">
        <p class="profile-overview-label">账号概览</p>
        <UserAvatar :size="88" :avatar="userInfo?.avatar" alt="当前账号头像" />
        <h2 class="profile-display-name">{{ displayName }}</h2>
        <div v-if="roleLabels.length" class="profile-roles"><span v-for="role in roleLabels" :key="role">{{ role }}</span></div>
        <dl class="profile-account-details">
          <div><dt>用户名</dt><dd>{{ userInfo?.username || '未设置' }}</dd></div>
          <div><dt>绑定邮箱</dt><dd>{{ userInfo?.email || '未绑定邮箱' }}</dd></div>
        </dl>
        <nav class="profile-section-nav" aria-label="个人信息设置目录">
          <a href="#profile-details"><span>01</span>个人资料<span aria-hidden="true">↗</span></a>
          <a href="#profile-avatar"><span>02</span>更换头像<span aria-hidden="true">↗</span></a>
          <a href="#profile-security"><span>03</span>账号安全<span aria-hidden="true">↗</span></a>
        </nav>
        <p class="profile-overview-note">认真记录每一次经历，<br>让下一次的自己更从容。</p>
      </aside>

      <div class="profile-settings">
        <section id="profile-details" class="profile-section" tabindex="-1" aria-labelledby="profile-details-title">
          <header class="profile-section-heading"><span class="profile-section-number">01</span><div><h2 id="profile-details-title">个人资料</h2><p>用一个熟悉的名字，参与分享与交流。</p></div></header>
          <el-form ref="profileFormRef" class="profile-details-form" :model="profileForm" :rules="profileRules" :disabled="actionBusy"
            label-position="top" aria-label="修改个人资料" @submit.prevent="handleUpdateProfile">
            <el-form-item label="昵称" prop="nickname">
              <el-input id="profile-nickname" v-model="profileForm.nickname" maxlength="50" show-word-limit placeholder="输入你希望展示的昵称" autocomplete="nickname" aria-describedby="profile-nickname-hint" />
            </el-form-item>
            <p id="profile-nickname-hint" class="profile-field-hint">用于面经和评论中显示；留空时显示用户名。</p>
            <div class="profile-form-footer"><el-button type="primary" native-type="submit" :loading="profileLoading" :disabled="!profileChanged">保存资料</el-button><span class="profile-inline-status" role="status"><template v-if="profileSaved"><el-icon><CircleCheck /></el-icon>资料已保存</template></span></div>
          </el-form>
        </section>

        <section id="profile-avatar" class="profile-section" tabindex="-1" aria-labelledby="profile-avatar-title">
          <header class="profile-section-heading"><span class="profile-section-number">02</span><div><h2 id="profile-avatar-title">更换头像</h2><p>让每一份分享，都有属于你的标记。</p></div></header>
          <div class="profile-avatar-editor">
            <div class="profile-avatar-samples">
              <figure><UserAvatar :size="80" :avatar="userInfo?.avatar" alt="已保存的头像" /><figcaption>当前头像</figcaption></figure>
              <template v-if="avatarPreviewUrl"><span class="profile-avatar-arrow" aria-hidden="true">→</span><figure><img class="profile-avatar-preview" :src="avatarPreviewUrl" alt="待上传头像预览" @error="handlePreviewError" /><figcaption>待上传预览</figcaption></figure></template>
            </div>
            <div class="profile-avatar-guidance"><p>选择一张清晰的个人图片。</p><p>支持 JPG、PNG，文件最大 5 MB。<br>上传后居中裁成正方形，在页面中以圆形展示。</p><p v-if="avatarFile" class="profile-selected-file" :title="avatarFile.name">已选择：{{ avatarFile.name }}</p></div>
          </div>
          <input ref="avatarInput" class="profile-file-input" type="file" accept="image/jpeg,image/png" aria-label="选择头像图片" tabindex="-1" :disabled="actionBusy" @change="handleAvatarSelected" />
          <div class="profile-avatar-actions"><el-button :disabled="actionBusy" @click="avatarInput?.click()">{{ avatarFile ? '重新选择' : '选择图片' }}</el-button><el-button type="primary" :disabled="!avatarFile || actionBusy" :loading="avatarLoading" @click="handleAvatarUpload">上传头像</el-button><el-button v-if="avatarFile" link :disabled="actionBusy" @click="discardAvatar">取消选择</el-button><span class="profile-inline-status" role="status"><template v-if="avatarSaved"><el-icon><CircleCheck /></el-icon>头像已更新</template></span></div>
        </section>

        <section id="profile-security" class="profile-section" tabindex="-1" aria-labelledby="profile-security-title">
          <header class="profile-section-heading"><span class="profile-section-number">03</span><div><h2 id="profile-security-title">账号安全</h2><p>定期更新密码，为你的面试记录多一份保护。</p></div></header>
          <div class="profile-security-note"><el-icon><Lock /></el-icon><p>修改成功后需要重新登录，请牢记你的新密码。</p></div>
          <el-form ref="passwordFormRef" class="profile-password-form" :model="passwordForm" :rules="passwordRules" :disabled="actionBusy"
            label-position="top" aria-label="修改账号密码" @submit.prevent="handleChangePassword">
            <el-form-item class="profile-current-password" label="当前密码" prop="oldPassword"><el-input v-model="passwordForm.oldPassword" type="password" show-password placeholder="输入当前密码" autocomplete="current-password" /></el-form-item>
            <div class="profile-password-fields">
              <el-form-item label="新密码" prop="newPassword"><el-input v-model="passwordForm.newPassword" type="password" show-password maxlength="50" placeholder="设置 6–50 位新密码" autocomplete="new-password" /></el-form-item>
              <el-form-item label="确认新密码" prop="confirmPassword"><el-input v-model="passwordForm.confirmPassword" type="password" show-password maxlength="50" placeholder="再次输入新密码" autocomplete="new-password" /></el-form-item>
            </div>
            <p class="profile-field-hint">新密码需为 6–50 个字符，且不能与当前密码相同。</p>
            <div class="profile-form-footer"><el-button type="primary" native-type="submit" :loading="passwordLoading">更新密码</el-button><el-button native-type="button" @click="resetPassword">清空输入</el-button></div>
          </el-form>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/styles/profile.scss';
</style>
