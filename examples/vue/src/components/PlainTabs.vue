<script setup lang="ts">
import { nextTick, shallowRef, useId, useTemplateRef } from "vue";

const emit = defineEmits<{ did: [what: string] }>();

const tabs = [
  { name: "day", label: "Day", text: "What happened today." },
  { name: "week", label: "Week", text: "What happened this week." },
  { name: "month", label: "Month", text: "What happened this month." },
];

const id = useId();
const list = useTemplateRef<HTMLElement>("list");
const current = shallowRef("day");

function choose(name: string) {
  current.value = name;
  emit("did", `Tab ${name}`);
}

async function move(by: number) {
  const from = tabs.findIndex((tab) => tab.name === current.value);
  const next = tabs[(from + by + tabs.length) % tabs.length];
  if (!next) return;
  choose(next.name);
  await nextTick();
  list.value
    ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
    ?.focus();
}
</script>

<template>
  <div>
    <div
      ref="list"
      role="tablist"
      aria-label="Period"
      class="mb-3 flex gap-2"
      @keydown.left.prevent="move(-1)"
      @keydown.right.prevent="move(1)"
    >
      <button
        v-for="tab in tabs"
        :id="`${id}-tab-${tab.name}`"
        :key="tab.name"
        type="button"
        role="tab"
        class="control aria-selected:bg-primary aria-selected:text-primary-foreground"
        :data-testid="`tab-${tab.name}`"
        :aria-selected="tab.name === current"
        :aria-controls="`${id}-panel-${tab.name}`"
        :tabindex="tab.name === current ? 0 : -1"
        @click="choose(tab.name)"
      >
        {{ tab.label }}
      </button>
    </div>
    <div
      v-for="tab in tabs"
      v-show="tab.name === current"
      :id="`${id}-panel-${tab.name}`"
      :key="tab.name"
      role="tabpanel"
      tabindex="0"
      :data-testid="`tabpanel-${tab.name}`"
      :aria-labelledby="`${id}-tab-${tab.name}`"
    >
      {{ tab.text }}
    </div>
  </div>
</template>
