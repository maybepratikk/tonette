<script setup lang="ts">
const status = shallowRef("Nothing yet");
</script>

<template>
  <div>
    <h1 class="mb-2 text-xl font-medium">Tonette in Nuxt</h1>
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
    <ScreenSection title="Only in the browser">
      <ClientOnly>
        <BrowserOnly @did="status = $event" />
      </ClientOnly>
    </ScreenSection>
  </div>
</template>
