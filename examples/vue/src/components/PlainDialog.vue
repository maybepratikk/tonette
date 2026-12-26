<script setup lang="ts">
import { useId, useTemplateRef } from "vue";

const emit = defineEmits<{ did: [what: string] }>();

const id = useId();
const dialog = useTemplateRef<HTMLDialogElement>("dialog");

function open() {
  dialog.value?.showModal();
  emit("did", "Dialog opened");
}
</script>

<template>
  <button
    type="button"
    class="control"
    data-testid="dialog-open"
    aria-haspopup="dialog"
    @click="open"
  >
    Open dialog
  </button>
  <dialog
    ref="dialog"
    class="m-auto rounded-lg border bg-background p-6 text-foreground backdrop:bg-black/50"
    data-testid="dialog"
    :aria-labelledby="id"
    @close="emit('did', 'Dialog closed')"
  >
    <h3 :id="id" class="mb-4 font-medium">Leave this page?</h3>
    <div class="flex gap-3">
      <button
        type="button"
        class="control"
        data-testid="dialog-close"
        @click="dialog?.close()"
      >
        Stay
      </button>
      <button
        type="button"
        class="control"
        data-testid="dialog-confirm"
        @click="dialog?.close()"
      >
        Leave
      </button>
    </div>
  </dialog>
</template>
