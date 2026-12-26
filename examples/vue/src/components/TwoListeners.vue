<script setup lang="ts">
import { shallowRef } from "vue";

const count = shallowRef(0);
</script>

<template>
  <button type="button" class="control" @click="count += 1">
    Pressed {{ count }} times
  </button>
</template>
