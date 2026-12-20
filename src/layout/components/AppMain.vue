<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const props = defineProps({ viewVersions: { type: Object, default: () => ({}) } })
const key = computed(() => `${route.path}:${props.viewVersions[route.path] || 0}`)
</script>

<template>
  <section class="app-main">
    <router-view v-slot="{ Component }">
      <transition name="fade-transform" mode="out-in">
        <keep-alive :max="12">
          <component :is="Component" :key="key" />
        </keep-alive>
      </transition>
    </router-view>
  </section>
</template>

<style scoped>
.app-main {
  flex: 1;
  overflow-y: auto;
  padding: 28px 32px;
  background: var(--paper);
  min-height: 0;
}

.app-main:has(.pagination-anchor) { padding-bottom: 112px; }

@media (max-width: 1000px) {
  .app-main:has(.pagination-anchor) { padding-bottom: 164px; }
}

@media (max-width: 768px) {
  .app-main { padding: 20px 16px; }
}
</style>
