<script setup>
defineProps({
  title: { type: String, required: true },
  eyebrow: { type: String, required: true },
  description: { type: String, default: '' },
  count: { type: Number, default: null }
})
</script>

<template>
  <header class="admin-page-heading">
    <div class="admin-page-heading-copy">
      <p class="admin-page-eyebrow">{{ eyebrow }}</p>
      <h1>{{ title }}<span v-if="count !== null">{{ count }} 条记录</span></h1>
      <p class="admin-page-description">{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="admin-page-heading-actions"><slot /></div>
  </header>
</template>

<style scoped>
.admin-page-heading { display: flex; align-items: center; justify-content: space-between; gap: 28px; padding-bottom: 26px; margin-bottom: 24px; border-bottom: 1px solid var(--ink); }
.admin-page-heading-copy { min-width: 0; }
.admin-page-eyebrow { color: var(--accent); font-size: 12px; line-height: 1.8; letter-spacing: .08em; }
.admin-page-heading h1 { display: flex; align-items: baseline; flex-wrap: wrap; gap: 20px; margin: 9px 0 10px; font: 31px/1.4 var(--display-font); color: var(--ink); }
.admin-page-heading h1 > span { color: var(--muted); font: 12px var(--body-font); letter-spacing: 0; }
.admin-page-description { color: var(--muted); font-size: 13px; line-height: 1.9; }
.admin-page-heading-actions { display: flex; gap: 12px; flex-shrink: 0; }
@media (max-width: 1100px) { .admin-page-heading { gap: 18px; } .admin-page-heading h1 { font-size: 28px; } }
</style>
