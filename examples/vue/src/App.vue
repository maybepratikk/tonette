<script setup lang="ts">
import { shallowRef } from "vue";
import { Sounds } from "tonette/vue";
import ComponentKinds from "@/components/ComponentKinds.vue";
import ItemList from "@/components/ItemList.vue";
import PlainButtons from "@/components/PlainButtons.vue";
import PlainCheckbox from "@/components/PlainCheckbox.vue";
import PlainDialog from "@/components/PlainDialog.vue";
import PlainMenu from "@/components/PlainMenu.vue";
import PlainSwitch from "@/components/PlainSwitch.vue";
import PlainTabs from "@/components/PlainTabs.vue";
import RekaSlider from "@/components/RekaSlider.vue";
import ScreenSection from "@/components/ScreenSection.vue";
import ShadcnParts from "@/components/ShadcnParts.vue";
import SignupForm from "@/components/SignupForm.vue";

const status = shallowRef("Nothing yet");
</script>

<template>
  <Sounds />
  <main class="mx-auto max-w-3xl px-6 py-10">
    <h1 class="mb-2 text-xl font-medium">Tonette in Vue</h1>
    <div class="sticky top-0 z-10 bg-background py-3">
      <p role="status" data-testid="status">{{ status }}</p>
    </div>
    <ScreenSection title="Buttons">
      <PlainButtons @did="status = $event" />
    </ScreenSection>
    <ScreenSection title="Switch and checkbox">
      <PlainSwitch @did="status = $event" />
      <PlainCheckbox @did="status = $event" />
    </ScreenSection>
    <ScreenSection title="Tabs">
      <PlainTabs @did="status = $event" />
    </ScreenSection>
    <ScreenSection title="Dialog and menu">
      <PlainDialog @did="status = $event" />
      <PlainMenu @did="status = $event" />
    </ScreenSection>
    <ScreenSection title="Form">
      <SignupForm @did="status = $event" />
    </ScreenSection>
    <ScreenSection title="List">
      <ItemList @did="status = $event" />
    </ScreenSection>
    <ScreenSection title="Kinds of components">
      <ComponentKinds @did="status = $event" />
    </ScreenSection>
    <ScreenSection title="shadcn-vue">
      <ShadcnParts @did="status = $event" />
    </ScreenSection>
    <ScreenSection title="Reka UI">
      <RekaSlider @did="status = $event" />
    </ScreenSection>
  </main>
</template>
