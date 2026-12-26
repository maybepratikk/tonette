<template>
  <button class="fancy"><slot /></button>
</template>

<style scoped>
.fancy {
  padding: 0.375rem 1rem;
  border-radius: 999px;
  background: var(--primary);
  color: var(--primary-foreground);
}
</style>
