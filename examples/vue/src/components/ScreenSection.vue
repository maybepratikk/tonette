<script setup lang="ts">
defineProps<{ title: string }>();
</script>

<template>
  <section class="border-t py-6">
    <h2 class="mb-3 text-sm font-medium">{{ title }}</h2>
    <div class="flex flex-wrap items-center gap-3">
      <slot />
    </div>
  </section>
</template>
