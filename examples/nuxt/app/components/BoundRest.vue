<script setup lang="ts">
defineProps<{ rest: Record<string, unknown> }>();
</script>

<template>
  <button v-bind="rest">
    <slot />
  </button>
</template>
