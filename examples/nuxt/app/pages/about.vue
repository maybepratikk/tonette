<script setup lang="ts">
definePageMeta({ layout: "wide" });

const status = shallowRef("Nothing yet");
</script>

<template>
  <div class="flex flex-col items-start gap-4">
    <h1 class="text-xl font-medium">About</h1>
    <p>A second page, in the wide layout.</p>
    <button
      type="button"
      class="control"
      data-testid="about-press"
      @click="status = 'Pressed on About'"
    >
      Press me here
    </button>
    <p role="status" data-testid="status">{{ status }}</p>
  </div>
</template>
