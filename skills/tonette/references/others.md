# Svelte, Astro, other frameworks and plain pages

`tonette/vanilla` needs no framework. `start()` does what `<Sounds />` does elsewhere: things sound by themselves, and the panel is there in development. Call it once, in the browser. It needs tonette 0.1.5 or later.

It takes the same options, like `start({ changes, links: true, hover: true })`, and gives a function that stops it. `play` comes from `tonette/vanilla` too, and `data-sound` and `data-plays` go on elements as everywhere.

## Svelte, and anything else on Vite

In the file that starts the app, like `src/main.ts`:

```ts
import { start } from "tonette/vanilla";

start();
```

And the helper, after the framework's own plugin:

```ts
// vite.config.ts
import { tonette } from "tonette/vite";

export default defineConfig({ plugins: [svelte(), tonette()] });
```

**Save** writes what's for a whole sound in `start({ changes })`. What's for a single element stays in **Copy prompt**.

## Not tested yet

Svelte 5 and plain Vite are tested. These follow from how the package works, but nobody has tried them, so check them in the running app and tell the person.

**SvelteKit**, in `src/routes/+layout.svelte`. Keep what's there. `tonette()` goes after `sveltekit()` in the Vite config:

```svelte
<script lang="ts">
  import { onMount } from "svelte";
  import { start } from "tonette/vanilla";

  let { children } = $props();

  onMount(() => start());
</script>

{@render children()}
```

**Astro**, in the layout that every page has. In `astro.config.mjs` the helper is `vite: { plugins: [tonette()] }`:

```astro
<script>
  import { start } from "tonette/vanilla";

  start();
</script>
```

**Any other framework:** call `start()` once in the browser, where the app starts. The bundler has to fill in `process.env.NODE_ENV`, or the page says that `process` isn't defined. If it doesn't, use `tonette/plain`, which has the same functions and goes by the address instead. Without Vite, leave the helper out.

## A page that nothing builds

Take it from a CDN, with the version that `npm view tonette version` says. Name one, so an update never changes the page by surprise:

```html
<script type="module">
  import { start } from "https://unpkg.com/tonette@0.1.5/plain.js";

  start();
</script>
```

The panel is only there on localhost, with **Copy prompt** in place of Save. Every page of the site needs this, so put it in the shared template if there is one.

## Let people mute it

`soundSettings(element)` puts a switch and a volume slider in an element, and gives a function that takes them out. For a control of your own there are `isMuted`, `setMuted`, `getVolume` and `setVolume`.
