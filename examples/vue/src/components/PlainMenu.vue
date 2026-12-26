<script setup lang="ts">
import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useId,
  useTemplateRef,
} from "vue";

const emit = defineEmits<{ did: [what: string] }>();

const items = ["Rename", "Duplicate", "Archive"];

const id = useId();
const root = useTemplateRef<HTMLElement>("root");
const button = useTemplateRef<HTMLButtonElement>("button");
const open = shallowRef(false);

const entries = () => [
  ...(root.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []),
];

async function toggle() {
  open.value = !open.value;
  emit("did", open.value ? "Menu opened" : "Menu closed");
  if (!open.value) return;
  await nextTick();
  entries()[0]?.focus();
}

function close() {
  open.value = false;
  button.value?.focus();
}

function choose(item: string) {
  close();
  emit("did", `Menu: ${item}`);
}

function move(by: number) {
  const all = entries();
  const from = all.findIndex((entry) => entry === document.activeElement);
  all[(from + by + all.length) % all.length]?.focus();
}

function closeOutside(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) open.value = false;
}

onMounted(() => document.addEventListener("pointerdown", closeOutside));
onBeforeUnmount(() =>
  document.removeEventListener("pointerdown", closeOutside),
);
</script>

<template>
  <div ref="root" class="relative">
    <button
      ref="button"
      type="button"
      class="control"
      data-testid="menu-open"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="id"
      @click="toggle"
    >
      File
    </button>
    <div
      v-if="open"
      :id="id"
      role="menu"
      aria-label="File"
      class="bg-popover absolute top-full left-0 z-10 mt-1 flex w-40 flex-col rounded-md border p-1"
      data-testid="menu"
      @keydown.esc.prevent="close"
      @keydown.tab="open = false"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
    >
      <button
        v-for="item in items"
        :key="item"
        type="button"
        role="menuitem"
        tabindex="-1"
        class="hover:bg-accent focus:bg-accent rounded-sm px-2 py-1.5 text-left outline-none"
        :data-testid="`menu-${item.toLowerCase()}`"
        @click="choose(item)"
      >
        {{ item }}
      </button>
    </div>
  </div>
</template>
