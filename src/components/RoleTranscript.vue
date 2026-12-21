<script setup>
import { computed } from 'vue'

const props = defineProps({
  turns: { type: Array, default: () => [] },
  segments: { type: Array, default: () => [] },
  text: { type: String, default: '' }
})
const roles = {
  INTERVIEWER: { name: '面试官', style: 'interviewer' },
  CANDIDATE: { name: '应聘者', style: 'candidate' },
  UNKNOWN: { name: '角色待确认', style: 'unknown' }
}
function timestamp(value) {
  if (value === null || value === undefined || value === '') return ''
  const ms = Number(value)
  if (!Number.isFinite(ms) || ms < 0) return ''
  const total = Math.floor(ms / 1000), hours = Math.floor(total / 3600)
  const minutes = Math.floor(total % 3600 / 60), seconds = total % 60
  const clock = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  return hours ? `${String(hours).padStart(2, '0')}:${clock}` : clock
}
const items = computed(() => (props.turns.length ? props.turns : props.segments).map((item, index) => {
  const role = roles[item.role || item.speakerRole] || roles.UNKNOWN
  const speaker = String(item.speakerId ?? '').trim()
  const start = timestamp(item.startTimeMs), end = timestamp(item.endTimeMs)
  return {
    key: index,
    role,
    speaker: speaker ? `说话人 ${speaker}` : '说话人未标记',
    time: start && end ? `${start} — ${end}` : start ? `${start} 起` : end ? `截至 ${end}` : '',
    sources: Array.isArray(item.sourceSentenceIndexes) ? item.sourceSentenceIndexes.length : 0,
    text: String(item.text ?? item.content ?? '')
  }
}))
</script>

<template>
  <ol v-if="items.length" class="role-transcript" aria-label="按发言顺序排列的角色化转写">
    <li v-for="item in items" :key="item.key" :class="['transcript-turn', `transcript-turn--${item.role.style}`]">
      <div class="transcript-turn__role">
        <div class="transcript-turn__identity">
          <el-icon aria-hidden="true"><ChatLineRound v-if="item.role.style === 'interviewer'" /><User v-else-if="item.role.style === 'candidate'" /><QuestionFilled v-else /></el-icon>
          <strong>{{ item.role.name }}</strong>
        </div>
        <span class="transcript-turn__speaker" :title="item.speaker">{{ item.speaker }}</span>
      </div>
      <div class="transcript-turn__content">
        <div class="transcript-turn__meta">
          <span class="transcript-turn__source-label">转写原文</span>
          <span v-if="item.time" class="transcript-turn__time"><el-icon aria-hidden="true"><Clock /></el-icon>{{ item.time }}</span>
          <span v-if="item.sources > 1" class="transcript-turn__sources">合并 {{ item.sources }} 个片段</span>
        </div>
        <p v-if="item.text.trim()" class="transcript-turn__text">{{ item.text }}</p>
        <p v-else class="transcript-turn__empty">此片段暂无转写文字</p>
      </div>
    </li>
  </ol>
  <div v-else-if="text" class="transcript-plain">{{ text }}</div>
</template>

<style scoped>
.role-transcript { display: grid; gap: 20px; margin: 18px 0 0; padding: 0; list-style: none; }
.transcript-turn { --turn-accent: #656b60; --turn-tint: #eeeee7; --turn-rule: #d8d6cb; display: grid; grid-template-columns: 150px minmax(0, 1fr); min-width: 0; border: 1px solid var(--rule); border-left: 4px solid var(--turn-accent); border-radius: 3px; background: #faf8f2; }
.transcript-turn--interviewer { --turn-accent: #a33e2a; --turn-tint: #f3e7df; --turn-rule: #dfc6b9; }
.transcript-turn--candidate { --turn-accent: #3f6048; --turn-tint: #e9efe6; --turn-rule: #c5d1c0; }
.transcript-turn__role { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 22px 16px; border-right: 1px solid var(--turn-rule); background: var(--turn-tint); }
.transcript-turn__identity { display: flex; align-items: center; gap: 8px; color: var(--turn-accent); white-space: nowrap; }
.transcript-turn__identity .el-icon { flex-shrink: 0; font-size: 19px; }
.transcript-turn__identity strong { font-size: 16px; font-weight: 600; line-height: 1.6; }
.transcript-turn__speaker { display: block; max-width: 100%; overflow: hidden; color: #62685c; font-size: 11px; line-height: 1.7; text-overflow: ellipsis; white-space: nowrap; }
.transcript-turn__content { min-width: 0; padding: 20px 24px 22px; }
.transcript-turn__meta { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 18px; margin-bottom: 12px; color: #697062; font-size: 12px; line-height: 1.7; font-variant-numeric: lining-nums tabular-nums; }
.transcript-turn__source-label { color: #62685c; }
.transcript-turn__time { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; }
.transcript-turn__time .el-icon { font-size: 14px; }
.transcript-turn__sources { font-size: 11px; }
.transcript-turn__text, .transcript-plain { margin: 0; color: var(--ink); font-size: 16px; font-weight: 400; line-height: 1.95; white-space: pre-wrap; overflow-wrap: anywhere; }
.transcript-turn__empty { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.9; }
.transcript-plain { margin-top: 18px; padding: 22px 24px; border: 1px solid var(--rule); background: #faf8f2; }
@media (max-width: 1000px) {
  .transcript-turn { grid-template-columns: 128px minmax(0, 1fr); }
  .transcript-turn__role { padding: 18px 12px; }
  .transcript-turn__identity { gap: 7px; }
  .transcript-turn__identity strong { font-size: 14px; }
  .transcript-turn__content { padding: 18px 20px; }
}
@media (max-width: 640px) {
  .transcript-turn { grid-template-columns: 1fr; }
  .transcript-turn__role { flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: wrap; border-right: 0; border-bottom: 1px solid var(--turn-rule); }
  .transcript-turn__content { padding: 18px 16px; }
  .transcript-turn__time { margin-left: 0; }
  .transcript-turn__text, .transcript-plain { font-size: 15px; }
}
</style>
