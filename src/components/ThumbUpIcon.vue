<script setup>
defineProps({ filled: { type: Boolean, default: false } })
</script>

<template>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em"
    :fill="filled ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <rect x="2" y="10" width="4" height="11" rx="1" />
    <path d="M9 10l3-5V3a2 2 0 0 1 4 0v6h3.5a2.5 2.5 0 0 1 2.45 3l-1.4 7A2.5 2.5 0 0 1 18.1 21H9Z" />
  </svg>
</template>
