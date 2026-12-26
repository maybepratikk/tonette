<script setup lang="ts">
// What it's given besides props is left out on purpose.
defineOptions({ inheritAttrs: false });

const emit = defineEmits<{ did: [what: string] }>();
</script>

<template>
  <div>
    <button
      type="button"
      class="control"
      data-testid="keeps-attrs"
      @click="emit('did', 'Keeps attrs')"
    >
      <slot />
    </button>
  </div>
</template>
