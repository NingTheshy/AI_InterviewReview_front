<script setup>
defineProps({
  to: { type: [String, Object], required: true },
  label: { type: String, default: '返回列表' }
})
</script>

<template>
  <div class="detail-return-slot">
    <RouterLink :to="to" class="detail-return-link">
      <el-icon :size="14"><ArrowLeft /></el-icon>
      {{ label }}
    </RouterLink>
  </div>
</template>

<style scoped>
.detail-return-slot {
  min-height: 34px;
  margin-bottom: 22px;
}

.detail-return-link {
  position: fixed;
  top: 94px;
  left: max(48px, calc((100vw - 1440px) / 2 + 48px));
  z-index: 90;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 8px 12px;
  border: 1px solid var(--rule);
  border-radius: 3px;
  background: var(--paper);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}

.detail-return-link:hover {
  color: var(--ink);
  background: var(--paper-inset);
}

@media (max-width: 1300px) {
  .detail-return-link { left: 32px; }
}
</style>
