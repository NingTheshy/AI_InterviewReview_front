<script setup>
import { reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { getInterviewDetail, updateInterviewInformation } from '@/api/interview'

const props = defineProps({ modelValue: Boolean, interviewId: Number })
const emit = defineEmits(['update:modelValue', 'saved'])
const formRef = ref()
const loading = ref(false)
const saving = ref(false)
const loaded = ref(false)
let loadVersion = 0
const form = reactive({ title: '', companyName: '', positionTitle: '', industry: '',
  interviewRound: '', interviewAt: null, interviewType: '', jdText: '' })
const types = [
  { value: 'coding', label: '技术面' }, { value: 'behavioral', label: '行为面' },
  { value: 'system_design', label: '系统设计' }, { value: 'comprehensive', label: '综合' }
]
const rules = {
  positionTitle: [{ required: true, whitespace: true, message: '请填写职位名称', trigger: 'blur' }],
  interviewType: [{ required: true, message: '请选择面试类型', trigger: 'change' }],
  jdText: [{ required: true, whitespace: true, message: '请填写岗位 JD', trigger: 'blur' }]
}

watch(() => [props.modelValue, props.interviewId], async ([visible, id]) => {
  const version = ++loadVersion
  loaded.value = false
  if (!visible || !id) return
  loading.value = true
  try {
    const { data } = await getInterviewDetail(id)
    if (version !== loadVersion) return
    for (const key of Object.keys(form)) form[key] = data[key] ?? (key === 'interviewAt' ? null : '')
    loaded.value = true
    formRef.value?.clearValidate()
  } finally {
    if (version === loadVersion) loading.value = false
  }
})

async function save() {
  if (!loaded.value || saving.value) return
  try { await formRef.value.validate() } catch { return }
  saving.value = true
  try {
    const { data } = await updateInterviewInformation(props.interviewId, { ...form })
    ElMessage.success(data ? '信息已保存，已提交重新分析' : '面试信息已保存')
    emit('update:modelValue', false)
    emit('saved')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <el-dialog class="editorial-overlay" :model-value="modelValue" title="编辑面试信息" width="min(760px, 94vw)"
    :close-on-click-modal="false" :close-on-press-escape="!saving" :show-close="!saving"
    @update:model-value="value => !saving && emit('update:modelValue', value)">
    <div v-loading="loading">
      <p class="edit-hint">修改职位名称或岗位 JD 后，将复用已有转写重新分析，失败时保留原评分。面试类型及其他信息修改仅保存；尚无转写的失败或取消记录需保存后重试。</p>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" :disabled="loading || saving || !loaded">
        <div class="information-grid">
          <el-form-item label="面试标题" prop="title">
            <el-input v-model="form.title" maxlength="200" placeholder="留空时自动生成" />
          </el-form-item>
          <el-form-item label="公司名称" prop="companyName">
            <el-input v-model="form.companyName" maxlength="100" clearable />
          </el-form-item>
          <el-form-item label="职位名称" prop="positionTitle">
            <el-input v-model="form.positionTitle" maxlength="100" />
          </el-form-item>
          <el-form-item label="行业" prop="industry">
            <el-input v-model="form.industry" maxlength="50" clearable />
          </el-form-item>
          <el-form-item label="面试轮次" prop="interviewRound">
            <el-input v-model="form.interviewRound" maxlength="50" clearable />
          </el-form-item>
          <el-form-item label="实际面试时间" prop="interviewAt">
            <el-date-picker popper-class="editorial-overlay" v-model="form.interviewAt" type="datetime" value-format="YYYY-MM-DDTHH:mm:ss"
              placeholder="选择时间（可选）" style="width: 100%" />
          </el-form-item>
        </div>
        <el-form-item label="面试类型" prop="interviewType">
          <el-select popper-class="editorial-overlay" v-model="form.interviewType" style="width: 100%">
            <el-option v-for="type in types" :key="type.value" :label="type.label" :value="type.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="岗位 JD" prop="jdText">
          <el-input v-model="form.jdText" type="textarea" :rows="7" maxlength="10000" show-word-limit
            placeholder="请填写完整的岗位描述" />
        </el-form-item>
      </el-form>
    </div>
    <template #footer>
      <el-button :disabled="saving" @click="emit('update:modelValue', false)">取消</el-button>
      <el-button type="primary" :loading="saving" :disabled="loading || !loaded" @click="save">保存</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.information-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 20px; }
.edit-hint { margin: 0 0 22px; padding: 14px 16px; border-left: 2px solid var(--rule); background: var(--paper-inset); font-size: 13px; line-height: 1.85; color: var(--muted); }
@media (max-width: 600px) { .information-grid { grid-template-columns: 1fr; } }
</style>
