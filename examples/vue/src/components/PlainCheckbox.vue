<script setup lang="ts">
import { shallowRef } from "vue";

const emit = defineEmits<{ did: [what: string] }>();

const checked = shallowRef(false);
</script>

<template>
  <label class="flex items-center gap-2">
    <input
      v-model="checked"
      type="checkbox"
      data-testid="checkbox"
      @change="emit('did', checked ? 'Checked' : 'Unchecked')"
    />
    Remember me
  </label>
</template>
