<script setup>
import { computed, inject, onActivated, onDeactivated, ref, useId, watch } from 'vue'
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@/utils/pagination'

defineOptions({ inheritAttrs: false })
const paginationTarget = inject('paginationTarget', null)
const active = ref(true)
onActivated(() => { active.value = true })
onDeactivated(() => { active.value = false })

const props = defineProps({
  currentPage: { type: Number, default: 1 },
  pageSize: { type: Number, default: DEFAULT_PAGE_SIZE },
  total: { type: Number, default: 0 },
  disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['update:currentPage', 'update:pageSize', 'current-change', 'size-change'])
const jumpId = `pagination-jump-${useId()}`
const size = computed(() => Math.max(1, Math.trunc(props.pageSize) || DEFAULT_PAGE_SIZE))
const pageCount = computed(() => Math.ceil(Math.max(0, props.total || 0) / size.value))
const lastPage = computed(() => Math.max(1, pageCount.value))
const current = computed(() => Math.min(lastPage.value, Math.max(1, Math.trunc(props.currentPage) || 1)))
const sizes = PAGE_SIZE_OPTIONS
// Keep size controls available after selecting a larger size on a multi-page list.
const needsPagination = computed(() => props.total > PAGE_SIZE_OPTIONS[0])
const visiblePages = computed(() => {
  if (!pageCount.value) return [1]
  const length = Math.min(5, pageCount.value)
  const start = Math.max(1, Math.min(current.value - 2, pageCount.value - length + 1))
  return Array.from({ length }, (_, index) => start + index)
})
const draftPage = ref(String(current.value))
watch(current, value => { draftPage.value = String(value) })
watch([() => props.total, () => props.currentPage, () => props.disabled], () => {
  // Deleting the final record on a page must return to a valid page before hiding the bar.
  if (!props.disabled && props.currentPage > lastPage.value) {
    emit('update:currentPage', lastPage.value)
    emit('current-change', lastPage.value)
  }
})

function changePage(value) {
  if (props.disabled || !pageCount.value) return
  const next = Math.min(lastPage.value, Math.max(1, Math.trunc(value)))
  draftPage.value = String(next)
  if (next === current.value) return
  emit('update:currentPage', next)
  emit('current-change', next)
}

function changeSize(event) {
  const next = Number(event.target.value)
  if (props.disabled || next === size.value || !sizes.includes(next)) return
  draftPage.value = '1'
  emit('update:pageSize', next)
  emit('update:currentPage', 1)
  // One event fetches the new first page, without a second current-change request.
  emit('size-change', next)
}

function commitJump() {
  if (!/^\d+$/.test(draftPage.value)) {
    draftPage.value = String(current.value)
    return
  }
  changePage(Number(draftPage.value))
}
</script>

<template>
  <span v-if="active && needsPagination" class="pagination-anchor" hidden aria-hidden="true"></span>
  <Teleport v-if="active && needsPagination" :to="paginationTarget || 'body'" :disabled="!paginationTarget" defer>
  <nav v-bind="$attrs" :class="['app-pagination', { 'is-docked': paginationTarget }]" :aria-label="`分页，共 ${total} 条记录`">
    <div class="pagination-layout">
      <div class="pagination-size">
        <label :for="`${jumpId}-size`">每页</label>
        <div class="pagination-size-control">
          <select :id="`${jumpId}-size`" :value="size" :disabled="disabled" aria-label="每页条数" @change="changeSize">
            <option v-for="option in sizes" :key="option" :value="option">{{ option }} 条</option>
          </select>
          <el-icon aria-hidden="true"><ArrowDown /></el-icon>
        </div>
      </div>

      <div class="pagination-center">
        <button type="button" class="pagination-arrow" aria-label="首页" title="首页" :disabled="disabled || current === 1" @click="changePage(1)">
          <el-icon :size="15"><DArrowLeft /></el-icon>
        </button>
        <button type="button" class="pagination-arrow" aria-label="上一页" title="上一页" :disabled="disabled || current === 1" @click="changePage(current - 1)">
          <el-icon :size="15"><ArrowLeft /></el-icon>
        </button>
        <div class="pagination-pages" aria-label="页码">
          <button v-for="value in visiblePages" :key="value" type="button"
            :class="['pagination-page', { 'is-active': current === value }]"
            :aria-label="`第 ${value} 页`" :aria-current="current === value ? 'page' : undefined"
            :disabled="disabled || pageCount === 0" @click="changePage(value)">{{ value }}</button>
        </div>
        <button type="button" class="pagination-arrow" aria-label="下一页" title="下一页" :disabled="disabled || current >= lastPage" @click="changePage(current + 1)">
          <el-icon :size="15"><ArrowRight /></el-icon>
        </button>
        <button type="button" class="pagination-arrow" aria-label="末页" title="末页" :disabled="disabled || current >= lastPage" @click="changePage(lastPage)">
          <el-icon :size="15"><DArrowRight /></el-icon>
        </button>
      </div>

      <form class="pagination-jump" @submit.prevent="commitJump">
        <label :for="jumpId">跳至</label>
        <input :id="jumpId" v-model="draftPage" type="text" inputmode="numeric" maxlength="12"
          aria-label="跳转页码" autocomplete="off" :disabled="disabled || pageCount === 0"
          @blur="commitJump" />
        <span>页 / 共 {{ pageCount }} 页</span>
      </form>
    </div>
  </nav>
  </Teleport>
</template>

<style scoped>
.app-pagination {
  width: 100%;
  min-width: 0;
  container-type: inline-size;
  color: var(--ink, var(--el-text-color-primary));
  font-size: 13px;
}
.pagination-layout {
  display: grid;
  grid-template-columns: minmax(150px, 1fr) auto minmax(180px, 1fr);
  align-items: center;
  gap: 20px;
  padding: 16px 0;
  border-top: 1px solid var(--rule, var(--el-border-color-light));
}
.is-docked .pagination-layout { border-top: 0; }
.pagination-size, .pagination-size-control, .pagination-center, .pagination-jump {
  display: flex;
  align-items: center;
}
.pagination-size { justify-self: start; gap: 12px; }
.pagination-size-control { position: relative; border-right: 1px solid var(--rule, var(--el-border-color)); padding-right: 20px; }
.pagination-size-control select {
  appearance: none;
  min-width: 78px;
  height: 36px;
  padding: 0 24px 0 6px;
  border: 0;
  border-radius: 2px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.pagination-size-control option { background: var(--paper, #fff); color: var(--ink, #303133); }
.pagination-size-control .el-icon { position: absolute; right: 23px; pointer-events: none; font-size: 12px; color: var(--muted, var(--el-text-color-secondary)); }
.pagination-center { justify-content: center; gap: 6px; }
.pagination-arrow, .pagination-page {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  height: 38px;
  min-width: 30px;
  padding: 0 8px;
  border: 0;
  background: transparent;
  color: var(--muted, var(--el-text-color-secondary));
  font: inherit;
  cursor: pointer;
}
.pagination-arrow:hover:not(:disabled), .pagination-page:hover:not(:disabled) { color: var(--el-color-primary); }
.pagination-arrow:disabled, .pagination-page:disabled { opacity: .35; cursor: default; }
.pagination-pages { display: flex; border-bottom: 2px solid var(--rule, var(--el-border-color)); }
.pagination-page { position: relative; min-width: 36px; font-variant-numeric: tabular-nums; }
.pagination-page.is-active { color: var(--ink, var(--el-text-color-primary)); font-weight: 600; }
.pagination-page.is-active::after { content: ''; position: absolute; height: 3px; left: 0; right: 0; bottom: -2px; background: var(--el-color-primary); }
.pagination-jump { justify-self: end; gap: 10px; padding-left: 20px; border-left: 1px solid var(--rule, var(--el-border-color)); white-space: nowrap; }
.pagination-jump input { width: 56px; height: 38px; text-align: center; padding: 0 5px; border: 1px solid var(--rule, var(--el-border-color)); border-radius: 3px; background: transparent; color: inherit; font: inherit; font-variant-numeric: tabular-nums; }
.pagination-jump input:focus { outline: none; border-color: var(--app-focus-border); }
.pagination-jump input:disabled { opacity: .5; }
@container (max-width: 650px) {
  .pagination-layout { grid-template-columns: 1fr 1fr; gap: 12px; }
  .pagination-center { grid-column: 1 / -1; grid-row: 2; }
  .pagination-jump { grid-column: 2; grid-row: 1; padding-left: 12px; gap: 7px; }
  .pagination-size-control { padding-right: 8px; border-right: 0; }
  .pagination-size-control .el-icon { right: 11px; }
}
</style>
