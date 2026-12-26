<script setup lang="ts">
const emit = defineEmits<{ did: [what: string] }>();

const width = window.innerWidth;
</script>

<template>
  <button
    type="button"
    class="control"
    data-testid="client-only"
    @click="emit('did', `The window is ${width}px wide`)"
  >
    Only in the browser
  </button>
</template>
