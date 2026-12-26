<script setup lang="ts">
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from "reka-ui";
import { ref } from "vue";

const emit = defineEmits<{ did: [what: string] }>();

const value = ref([40]);
</script>

<template>
  <SliderRoot
    v-model="value"
    :max="100"
    :step="10"
    class="relative flex h-5 w-48 touch-none items-center select-none"
    data-testid="slider"
    @value-commit="emit('did', `Slider ${$event[0]}`)"
  >
    <SliderTrack class="bg-input relative h-1.5 grow rounded-full">
      <SliderRange class="absolute h-full rounded-full bg-primary" />
    </SliderTrack>
    <SliderThumb
      class="block size-5 rounded-full border border-primary bg-background"
      data-testid="slider-thumb"
      aria-label="Brightness"
    />
  </SliderRoot>
</template>
