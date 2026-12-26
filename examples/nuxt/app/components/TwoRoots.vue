<script setup lang="ts">
const emit = defineEmits<{ did: [what: string] }>();
</script>

<template>
  <button
    type="button"
    class="control"
    data-testid="two-roots-first"
    @click="emit('did', 'First root')"
  >
    First root
  </button>
  <button
    type="button"
    class="control"
    data-testid="two-roots-second"
    @click="emit('did', 'Second root')"
  >
    Second root
  </button>
</template>
