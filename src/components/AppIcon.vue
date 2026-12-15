<script setup lang="ts">
defineProps<{
  name: string
}>()
</script>

<template>
  <i :class="['pi', `pi-${name}`, 'leading-none shrink-0']" aria-hidden="true" />
</template>
