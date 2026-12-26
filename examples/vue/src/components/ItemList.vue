<script setup lang="ts">
import { ref } from "vue";

const emit = defineEmits<{ did: [what: string] }>();

const items = ref([
  { id: 1, name: "Item 1" },
  { id: 2, name: "Item 2" },
  { id: 3, name: "Item 3" },
]);
let last = 3;

function add() {
  last += 1;
  items.value.push({ id: last, name: `Item ${last}` });
  emit("did", `Added item ${last}`);
}

function remove(id: number) {
  items.value = items.value.filter((item) => item.id !== id);
  emit("did", `Removed item ${id}`);
}
</script>

<template>
  <div class="flex flex-col items-start gap-3">
    <ul class="flex flex-col gap-2" data-testid="items">
      <li
        v-for="item in items"
        :key="item.id"
        class="flex items-center gap-3"
        :data-testid="`item-${item.id}`"
      >
        <span :id="`item-name-${item.id}`">{{ item.name }}</span>
        <button
          type="button"
          class="control"
          :data-testid="`remove-${item.id}`"
          :aria-describedby="`item-name-${item.id}`"
          @click="remove(item.id)"
        >
          Remove
        </button>
      </li>
    </ul>
    <button type="button" class="control" data-testid="add" @click="add">
      Add
    </button>
  </div>
</template>
