<script setup lang="ts">
import { shallowRef } from "vue";

const emit = defineEmits<{ did: [what: string] }>();

const on = shallowRef(false);

function toggle() {
  on.value = !on.value;
  emit("did", on.value ? "Switch on" : "Switch off");
}
</script>

<template>
  <button
    type="button"
    role="switch"
    class="track"
    data-testid="switch"
    aria-label="Notifications"
    :aria-checked="on"
    @click="toggle"
  >
    <span class="thumb" />
  </button>
  <span aria-hidden="true">Notifications</span>
</template>

<style scoped>
.track {
  width: 2.5rem;
  padding: 0.125rem;
  border-radius: 999px;
  background: var(--input);
}

.track[aria-checked="true"] {
  background: var(--primary);
}

.thumb {
  display: block;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 999px;
  background: var(--background);
  transition: transform 150ms ease-out;
}

.track[aria-checked="true"] .thumb {
  transform: translateX(1rem);
}
</style>
