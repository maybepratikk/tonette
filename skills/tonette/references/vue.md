# Vue and Nuxt

Needs Vue 3 and tonette 0.1.6 or later. Everything comes from `tonette/vue`, also `play` and the types. Never import from `tonette` itself here: that's for React.

If `node_modules/tonette/vue.js` isn't there, the version is too old. See [An older version](#an-older-version).

## Where `<Sounds />` goes

`src/App.vue` in Vue, and `app/app.vue` in Nuxt 4 (`app.vue` in the project's folder if it has no `app/`). Nuxt doesn't import it by itself, so write the import there too:

```vue
<script setup lang="ts">
import { Sounds } from "tonette/vue";
</script>

<template>
  <Sounds />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
```

Keep the template that's there, and only add the one line. It draws nothing, and it does nothing on a server, so it needs no `<ClientOnly>`. A Nuxt app without an `app.vue` needs one, with what's above.

## The helper

Vue with Vite, after `vue()`:

```ts
// vite.config.ts
import { tonette } from "tonette/vite";

export default defineConfig({ plugins: [vue(), tonette()] });
```

Nuxt has a module of its own. Add it to the `modules` that are there, and don't put `tonette/vite` in Nuxt as well:

```ts
// nuxt.config.ts
export default defineNuxtConfig({ modules: ["tonette/nuxt"] });
```

## In the code

```vue
<script setup lang="ts">
import { play } from "tonette/vue";

async function onSave() {
  play((await save()) ? "success" : "failure");
}
</script>

<template>
  <button data-plays="success failure" @click="onSave">Save</button>
  <button data-sound="delete" @click="remove">Delete</button>
</template>
```

- Call `play` from handlers, never while a component is set up, as that also runs on a server.
- A component hands `data-sound` on to its element by itself only if it has one root, no `inheritAttrs: false` and no prop of that name. Otherwise put `v-bind="$attrs"` on the element people press.
- A prop with a value has a colon: `<Sounds :changes="changes" links hover />`.
- In Nuxt, import `changes` by name, also from a folder that Nuxt imports by itself, or Save can't follow it.
- `<SoundSettings />` is a switch and a volume slider for the settings page.
- `useMuted()` and `useVolume()` each give one ref, for `v-model`. They don't give a pair, as in React.

## An older version

First try to get a newer one: `npm view tonette version` says what's out. If 0.1.6 isn't, 0.1.5 works in Vue with `start()`. In Vue with Vite, that's in `src/main.ts`, with the same `tonette()` in the Vite config:

```ts
import { start } from "tonette/vanilla";

start();
```

`play` then comes from `tonette/vanilla` too. Save doesn't write in templates there, so the panel's **Copy prompt** has those changes.

In Nuxt, 0.1.5 has no module, and `start()` there hasn't been tested. If the person doesn't want to wait, put it in a plugin that only runs in the browser, `app/plugins/tonette.client.ts`, and tell them that it's untested:

```ts
import { start } from "tonette/vanilla";

export default defineNuxtPlugin(() => {
  start();
});
```

When a newer version is there, take `start()` out as `<Sounds />` goes in.
