<script setup lang="ts">
import { shallowRef, useId } from "vue";

const emit = defineEmits<{ did: [what: string] }>();

const id = useId();
const email = shallowRef("");
const error = shallowRef("");

function submit() {
  error.value = /^\S+@\S+\.\S+$/.test(email.value)
    ? ""
    : "Enter an email address, like ada@example.com.";
  emit("did", error.value ? "Form has a mistake" : `Signed up ${email.value}`);
}
</script>

<template>
  <form
    class="flex flex-col items-start gap-2"
    data-testid="form"
    novalidate
    @submit.prevent="submit"
  >
    <label :for="id">Email</label>
    <div class="flex gap-3">
      <input
        :id="id"
        v-model="email"
        type="email"
        name="email"
        autocomplete="email"
        class="field"
        data-testid="email"
        :aria-invalid="error !== ''"
        :aria-describedby="error ? `${id}-error` : undefined"
      />
      <button type="submit" class="control" data-testid="submit">
        Sign up
      </button>
    </div>
    <p
      v-if="error"
      :id="`${id}-error`"
      role="alert"
      class="text-destructive"
      data-testid="email-error"
    >
      {{ error }}
    </p>
  </form>
</template>
