<script setup lang="ts">
defineOptions({ inheritAttrs: false });
</script>

<template>
  <div>
    <button type="button" class="control" v-bind="$attrs">
      <slot />
    </button>
  </div>
</template>
