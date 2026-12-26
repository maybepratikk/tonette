<script setup lang="ts">
const count = shallowRef(0);
</script>

<template>
  <button type="button" class="control" @click="count += 1">
    Pressed {{ count }} times
  </button>
</template>
