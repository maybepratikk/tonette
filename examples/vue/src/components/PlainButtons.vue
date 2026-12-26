<script setup lang="ts">
import { shallowRef } from "vue";
import { play } from "tonette/vue";

const emit = defineEmits<{ did: [what: string] }>();

const saving = shallowRef(false);

const request = () => new Promise((resolve) => setTimeout(resolve, 300));

async function save() {
  if (saving.value) return;
  saving.value = true;
  try {
    await request();
    play("success");
    emit("did", "Saved");
  } catch {
    play("failure");
    emit("did", "Not saved");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <button
    type="button"
    class="control"
    data-testid="press"
    @click="emit('did', 'Pressed')"
  >
    Press me
  </button>
  <button
    type="button"
    class="control"
    data-testid="save"
    data-plays="success failure"
    :aria-busy="saving"
    @click="save"
  >
    Save
  </button>
  <button
    type="button"
    class="control"
    data-testid="delete"
    data-sound="delete"
    @click="emit('did', 'Deleted')"
  >
    Delete
  </button>
  <button
    type="button"
    class="control"
    data-testid="quiet"
    data-sound="none"
    @click="emit('did', 'Pressed quietly')"
  >
    Quiet
  </button>
</template>
