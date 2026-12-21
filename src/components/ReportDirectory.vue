<script setup>
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  sections: { type: Array, required: true },
  title: { type: String, default: '报告目录' },
  navLabel: { type: String, default: '复盘报告章节' },
  footnote: { type: String, default: '从整体表现出发\n找到下一次进步的方向' }
})
const activeId = ref('')
const scrollbarVisible = ref(false)
let frame = 0
let scrollbarTimer = null

function handleDirectoryScroll() {
  scrollbarVisible.value = true
  if (scrollbarTimer) clearTimeout(scrollbarTimer)
  scrollbarTimer = setTimeout(() => { scrollbarVisible.value = false; scrollbarTimer = null }, 800)
}

function updateActiveSection() {
  frame = 0
  let current = props.sections[0]?.id || ''
  for (const section of props.sections) {
    const element = document.getElementById(section.id)
    if (element && element.getBoundingClientRect().top <= 160) current = section.id
  }
  // The final chapter may be too short to reach the top of the viewport.
  if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
    current = props.sections.at(-1)?.id || current
  }
  activeId.value = current
}

function handleScroll() {
  if (!frame) frame = requestAnimationFrame(updateActiveSection)
}

function goTo(id) {
  const element = document.getElementById(id)
  if (!element) return
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' })
  element.focus({ preventScroll: true })
  activeId.value = id
}

watch(() => props.sections, async () => {
  await nextTick()
  updateActiveSection()
}, { deep: true })

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('resize', handleScroll)
  updateActiveSection()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('resize', handleScroll)
  if (frame) cancelAnimationFrame(frame)
  if (scrollbarTimer) clearTimeout(scrollbarTimer)
})
</script>

<template>
  <aside class="report-directory">
    <nav class="directory-inner" :aria-label="navLabel">
      <p class="directory-label">{{ title }}</p>
      <ol class="directory-list" :class="{ 'is-scrolling': scrollbarVisible }" tabindex="0" :aria-label="`${title}条目`" @scroll.passive="handleDirectoryScroll">
        <li v-for="(section, index) in sections" :key="section.id">
          <a
            :href="`#${section.id}`"
            :class="{ active: activeId === section.id }"
            :aria-current="activeId === section.id ? 'location' : undefined"
            :title="section.title"
            @click.prevent="goTo(section.id)"
          >
            <span class="directory-number">{{ String(index + 1).padStart(2, '0') }}</span>
            {{ section.label }}
          </a>
        </li>
      </ol>
      <p class="directory-footnote">{{ footnote }}</p>
    </nav>
  </aside>
</template>

<style scoped>
.report-directory { border-right: 1px solid var(--rule); }
.directory-inner { position: sticky; top: 156px; padding-right: 24px; }
.directory-label { color: var(--muted); font-size: 12px; margin: 0 0 24px 14px; }
.directory-list { --directory-scrollbar-thumb: transparent; scrollbar-width: thin; scrollbar-color: var(--directory-scrollbar-thumb) transparent; scrollbar-gutter: stable; transition: scrollbar-color .2s ease; }
.directory-list.is-scrolling { --directory-scrollbar-thumb: #b7cbd0; }
.directory-list::-webkit-scrollbar { width: 6px; background: transparent; }
.directory-list::-webkit-scrollbar-track { background: transparent; }
.directory-list::-webkit-scrollbar-thumb { background: var(--directory-scrollbar-thumb); border-radius: 3px; }
.directory-inner li + li { margin-top: 8px; }
.directory-inner a { display: flex; align-items: center; gap: 14px; padding: 13px 12px; border-left: 2px solid transparent; color: var(--muted); font-size: 13px; }
.directory-inner a:hover { color: var(--ink); background: var(--paper-inset); }
.directory-inner a.active { color: var(--accent); border-left-color: var(--accent); background: #eee6db; }
.directory-number { font-family: Georgia, serif; font-size: 13px; font-weight: 400; line-height: normal; font-variant-numeric: lining-nums tabular-nums; }
.directory-footnote { margin: 52px 0 0 14px; color: var(--muted); font-size: 11px; line-height: 2; white-space: pre-line; }
</style>
