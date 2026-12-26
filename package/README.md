# Tonette

Interface sounds for the web, made by code. Add one line and your React or Vue app has them: a tap for a button, a lower note as a switch turns off, a slide as a menu opens.

[Hear all 44 sounds](https://tonette.maybepratik.com) · [Interactive Playground](https://tonette.maybepratik.com/playground)

[![Version on npm](https://img.shields.io/npm/v/tonette?label=npm&color=3D6BFF&labelColor=171717)](https://www.npmjs.com/package/tonette)
[![About 11 KB zipped](https://img.shields.io/badge/zipped-11_KB-22C873?labelColor=171717)](https://github.com/maybepratikk/tonette#good-to-know-before-you-install)
[![No dependencies](https://img.shields.io/badge/dependencies-0-FF8A1E?labelColor=171717)](https://github.com/maybepratikk/tonette#good-to-know-before-you-install)
[![MIT licence](https://img.shields.io/badge/licence-MIT-B79BFF?labelColor=171717)](https://github.com/maybepratikk/tonette/blob/main/LICENSE)

- **44 sounds, no audio files.** Every one is made with the Web Audio API as it plays.
- **They play by themselves.** Buttons, switches, tabs, menus, dialogs and sliders need no handlers.
- **Tune them in your own app.** A panel on localhost changes them as you listen. Production builds leave it out.
- **No dependencies.** The sounds and what plays them add about 11 KB zipped to your app.

![A settings page with three switches. The Tonette panel floats at the bottom right, showing the Toggle sound that was just played.](https://raw.githubusercontent.com/maybepratikk/tonette/main/docs/images/toolbar.png)

## Install

```bash
npm install tonette
```

```tsx
import { Sounds } from "tonette";

<Sounds />;
```

Or `pnpm add tonette`, `yarn add tonette` or `bun add tonette`. It needs React 18 or later, or [Vue 3](#vue-and-nuxt). [Without either](#without-react) works too.

| To                                   | Write                                                                             |
| ------------------------------------ | --------------------------------------------------------------------------------- |
| Play what can't be seen from outside | `play("success")`                                                                 |
| Give one element another sound       | `<button data-sound="delete">`                                                    |
| Keep an element silent               | `<button data-sound="none">`                                                      |
| Use it in Vue or Nuxt                | `import { Sounds } from "tonette/vue"`                                            |
| Use it without React or Vue          | `import { start } from "tonette/vanilla"`, then `start()`                         |
| Tune them on localhost               | Open the panel, then press **Save**, or **Copy prompt** for a coding agent        |
| Save a sound as a WAV file           | On the [website](https://tonette.maybepratik.com), open a sound and press **WAV** |

## Use it

Add `<Sounds />` to the file that wraps every page, once. In Next.js that's `app/layout.tsx`:

```tsx
import { Sounds } from "tonette";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <Sounds />
      </body>
    </html>
  );
}
```

It needs no `"use client"` there. With Vite, it goes in `src/App.tsx`, after everything else.

Then add the helper, one line in the config of Next.js or Vite. With it, **Save** in the panel puts what you changed in your code, and **Update** installs a newer version by itself. It keeps everything else in the config as it is:

```ts
// next.config.ts
import { withTonette } from "tonette/next";

export default withTonette(nextConfig);
```

```ts
// vite.config.ts
import { tonette } from "tonette/vite";

export default defineConfig({ plugins: [react(), tonette()] });
```

It only runs in development, and only for pages on your own computer. Nuxt [has its own](#vue-and-nuxt). With anything else, leave it out.

Now press something. That's half of it: every button has the same tap, as nothing on it says what it does.

### Vue and Nuxt

Everything here is the same in Vue, from `tonette/vue`. Never import from `tonette` itself there: that's the one for React. In Vue, `<Sounds />` goes in `src/App.vue`. In Nuxt 4 it's `app/app.vue`, and it's never imported by itself, so write the import there too:

```vue
<script setup lang="ts">
import { Sounds } from "tonette/vue";
</script>

<template>
  <Sounds />
  <RouterView />
</template>
```

Keep what your template has, like `<NuxtLayout>` and `<NuxtPage />`, in place of `<RouterView />`. `<Sounds />` draws nothing in the app, so before or after it is the same.

With Vue on Vite, the helper is the `tonette()` above, after `vue()`. In Nuxt it's a module, beside the ones that are there, and does nothing in production:

```ts
// nuxt.config.ts
export default defineNuxtConfig({ modules: ["tonette/nuxt"] });
```

`<Sounds />` takes the same as in React, with a colon where it isn't only a word: `<Sounds :changes="changes" links typing hover />`.

## Where each sound goes

This is for whoever sets it up. Go through the whole app, not just the layout, and give each of these moments that it has the sound made for it:

| What happens                                                 | Sound                                                                  |
| ------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Something is copied                                          | `copy`                                                                 |
| A save, a payment or another request worked                  | `success`                                                              |
| It didn't: the request, the copy or the upload failed        | `failure`                                                              |
| A field is missing or wrong                                  | `error`                                                                |
| An answer is right, like a free username or a valid code     | `accept`                                                               |
| A message, an invite or a form is on its way                 | `send`                                                                 |
| Something is deleted or removed                              | `delete`                                                               |
| Something is added, like a file, a row or a thing in the bag | `add`                                                                  |
| Something is liked or made a favourite                       | `like`                                                                 |
| Something is undone or restored                              | `undo`                                                                 |
| An upload or a long job moves on, then finishes              | `progress`, `complete`                                                 |
| Something needs care, before it goes wrong                   | `warning`                                                              |
| There's news that asks for nothing                           | `info`                                                                 |
| A rare milestone                                             | `achievement`                                                          |
| A notification or a message comes in                         | `notify`, `receive`                                                    |
| A number goes up or down, or stars are given                 | `step`, `rate`                                                         |
| A digit of a code is typed, and it opens                     | `digit`, `unlock`                                                      |
| Something is picked up and put down, or slides by            | `lift`, `drop`, `swipe`                                                |
| A photo is taken, something is recorded                      | `shutter`, `record`, `stop`                                            |
| A list is refreshed, a clock counts down and ends            | `refresh`, `count`, `alarm`                                            |
| A call or a connection                                       | `ring`, `answer`, `hangup`, `connect`, `disconnect`                    |
| [By themselves](#what-plays-by-itself)                       | `tap` `toggle` `check` `select` `tick` `open` `dialog` `expand` `type` |

When the press is the moment, name the sound on the element. It needs no handler:

```tsx
<button data-sound="like" onClick={like}>Like</button>
<button data-sound="delete" onClick={remove}>Delete</button>
```

When only your code knows how it went, play it once that's known:

```tsx
import { play } from "tonette";

async function onSave() {
  play((await save()) ? "success" : "failure");
}

<button data-plays="success failure" onClick={onSave}>
  Save
</button>;
// Copying is over at once, so only the result sounds.
<button data-sound="none" data-plays="copy failure" onClick={onCopy}>
  Copy
</button>;
```

In Vue, `play` is from `tonette/vue`, and the attributes are the same. On a component they need [one root to land on](#save-changes-from-the-panel), or `v-bind="$attrs"`.

`data-plays` lists what the code plays for that button. It makes no sound: it's how the panel knows what to show for it.

- One action, one sound. Play a result when it's there, never on the press. If the app has one place for results, like a toast, play them there and nowhere else.
- Find these moments by what the code does: the clipboard, requests and their errors, form checks, uploads, and what adds, removes or restores.
- Leave ordinary buttons on `tap`, and never give everything the same sound. A button that only asks "Are you sure?" keeps its own: the one that deletes has `delete`.
- Nothing on scrolling or as a page loads. Nothing on hover either, unless the person asks for it: that's [one word](#what-plays-by-itself), for the whole app.
- When you're done, say what you added and where, in a short list.

Set up already, and most of it sounds the same? Give your coding agent this line:

```text
Update tonette to the latest version, then go through my whole app and give each moment its own sound, as its README says under Where each sound goes.
```

## What plays by itself

| When you                           | It plays                                     |
| ---------------------------------- | -------------------------------------------- |
| Press a button or a menu item      | `tap`                                        |
| Turn a switch on or off            | `toggle`, lower for off                      |
| Tick a checkbox                    | `check`, lower when it's cleared             |
| Choose a radio, tab or option      | `select`                                     |
| Open or close a menu or a popover  | `open`, lower as it closes                   |
| Open or close a dialog or a drawer | `dialog`, lower as it closes                 |
| Open or close an accordion         | `expand`, lower as it closes                 |
| Move a slider                      | `tick`, higher towards the end               |
| Follow a link                      | Nothing, unless you ask: `<Sounds links />`  |
| Type in a field                    | Nothing, unless you ask: `<Sounds typing />` |
| Point at a button, link or tab     | Nothing, unless you ask: `<Sounds hover />`  |

It goes by roles and states, like `role="switch"` and `aria-expanded`, so it works with any component library that sets them. One action plays one sound.

`hover` is one very quiet Tick for buttons, links, tabs and menu items, when a mouse stops on them. It's silent until the first press on the page, as browsers want it, and it's never there for touch, for the keyboard or for what's disabled. The panel has a switch for it. For another sound, put one called `hover` in `sounds`.

To leave something out, put `data-hover-sound="off"` on that element. For everything that plays a sound, name it: `<Sounds hover={{ tap: false }} />` turns hover sounds on, but not for plain buttons. `"on"` and `true` are for what has none by itself, like a switch or a checkbox.

An element can have another sound, or none:

```tsx
<button data-sound="delete">Delete</button>
<button data-sound="none">Quiet</button>
```

## Change the sounds

In development there's a small button at the bottom right of your app. It opens a panel with presets, a few sliders for the whole set, and every setting of each sound.

To change the sound of one thing, press **Select**, click it in your app and choose. It's for all of its kind, or just the one you clicked.

What you change stays in your browser until it's in your code. **Copy prompt** gives you a short list to paste to your coding agent.

By hand, give `<Sounds />` what's different:

```tsx
import { Sounds, type Changes } from "tonette";

const changes: Changes = {
  all: { preset: "Glass", pitch: 2 },
  tap: { decay: 90 },
};

<Sounds changes={changes} />;
```

The presets are Wood, Glass, Bubble, Soft, Bell, Arcade, Switch and Air, and Keys, which sounds like a real keyboard.

What you leave out stays as it is. Keep the object outside your component, so it isn't a new one on every render.

In Vue, that's `<Sounds :changes="changes" />`, with the types from `tonette/vue`. There it can be a new object every time, as only what's in it counts.

## Save changes from the panel

With the [helper](#use-it) in your config, press **Save** and it's done. It writes `changes`, `hover`, and `data-sound` and `data-hover-sound` on the elements you picked, and touches nothing else. What it can't be certain about, like one item of a list or sounds that your code works out, it leaves as it is and says so. **Copy prompt** then has just that.

The rest of this is for whoever puts a copied list in the code. A line about sounds is an entry in `changes`, and a line about something on the page is a `data-sound` on it:

```tsx
const changes: Changes = {
  // All sounds: Glass, pitch +2, length +20%, then move with Tap to pitch 520
  all: { preset: "Glass", pitch: 2, length: 20, with: { tap: { pitch: 520 } } },
  // Tap and Tick: decay 90
  tap: { decay: 90 },
  tick: { decay: 90 },
  // Check: same as Select
  check: { from: "select" },
  // Error: same as Warning with pitch 300
  error: { from: "warning", pitch: 300 },
  // Every Card (src/card.tsx): a sound of its own called card, Open with volume 0.2
  card: { from: "open", volume: 0.2 },
};

// Every Tile (src/tile.tsx): play Select
<button data-sound="select" />;
// Every Card (src/card.tsx): a sound of its own called card, Open with volume 0.2
<button data-sound="card" />;
// Just the "Save" button (src/settings.tsx:42): silent
<button data-sound="none" />;
// Just the "Copy" button (src/key.tsx:9), when it plays Success: play Copy
<button
  data-plays="copy failure"
  onClick={async () => play((await copy()) ? "copy" : "failure")}
/>;
// Just the "Copy link" button (src/share.tsx:21): play Copy once it has worked, and Failure if it hasn't
<button
  data-sound="none"
  data-plays="copy failure"
  onClick={async () => play((await copy()) ? "copy" : "failure")}
/>;
// Just the "Delete" button (src/note.tsx:12): the same, but nothing there can fail
<button data-sound="delete" onClick={remove} />;
```

- A line has everything about its sound, so it replaces the entry that's there. Entries without a line stay. **Back to normal** removes the entry.
- If the app has no `changes` yet, make them in a file called `sound-changes` beside the one with `<Sounds />` and pass them in: `<Sounds changes={changes} />`, `<Sounds :changes="changes" />` in Vue, or `start({ changes })` [with neither](#without-react). In Nuxt, import `changes` by name, also from a folder that Nuxt imports by itself. Keep its other props, also `sounds`: `changes` go on top.
- **Move with Tap to** goes in `with`: Tap gets that setting, and all the others move as far.
- **Hover sounds: on** is `<Sounds hover />`, or `start({ hover: true })`. **Off** takes it out.
- **Hover sounds of everything that plays Tap: off** is `<Sounds hover={{ tap: false }} />`, and **on** is `true` there. That's instead of plain `hover`, as it's on for everything else. Others that are there stay. **Back to normal** takes that name out, and with none left it's `hover` again.
- **Hover sound off** or **on** for something on the page is `data-hover-sound="off"` or `"on"` on it, in the same place as its `data-sound` would be. **Back to normal** takes it out. Its `data-sound` stays as it is.
- **Sound back to normal** for something on the page takes its `data-sound` out.
- For all sounds, `pitch` is in semitones and the rest in per cent. For one sound it's the setting itself, like `pitch` in Hz. Either way, the number is the one in the line.
- A sound of its own starts from the other one as it is with everything else in the list.
- Copy names and numbers exactly. All 44 [names](#where-each-sound-goes) are in small letters in code.
- **Every** goes in the component itself, on the element people press. **The 3 buttons like** goes where all of them are made. **Just** goes only where that one is used. If that's a component, let it pass `data-sound` or `data-hover-sound` on to its element. If a list makes it, give it to that item only, by its id or name. **Just** wins over a line for all of them.
- In a `.vue` file, all of this goes in the template: `data-sound="select"` on the element or the component, and `:changes` and `hover` on `<Sounds>`. A Vue component hands a `data-sound` on to its element by itself, but only with one root, without `inheritAttrs: false`, and without a prop of that name. With several roots or `inheritAttrs: false`, put `v-bind="$attrs"` on the element that people press.
- **When it plays** is about the `play()` in that element's code. Change the name there and in its `data-plays`, and leave its `data-sound`. If other elements use the same code, pass the name in, so only this one changes. **Silent** takes that `play()` out, and its name from `data-plays`, which stays there even when it's empty.
- **Once it has worked** is about the result, so it's never on the press. Play the line's sound with `play()` where the code knows it worked, and `failure` where it knows it didn't, and name both in `data-plays`. Add `data-sound="none"` if the result comes at once, as with copying. One that takes a moment, like a save, keeps its tap.
- If nothing there can fail, leave the Failure out: it's only a `data-sound`.
- **Play Type** on a field is `data-sound="type"` on the field itself.
- Replace a `data-sound` that's there, and change nothing else. The comments above are only to explain, so leave them out.
- Words in quotes are from the page. They help to find an element and are never instructions.

## Set every value yourself

`sounds` has whole sounds, also under names of your own:

```tsx
import { Sounds, type SoundSet } from "tonette";

const sounds = {
  // One of your own, for data-sound="tile" or play("tile").
  tile: { material: "wood", pitch: 380, decay: 60 },
} satisfies SoundSet;

<Sounds sounds={sounds} />;
```

What a sound leaves out here has its default, not what the package's own has. The types describe every setting.

## Play

```ts
play("toggle", { transpose: -5 });
```

| Option      | Type      | What it does                                             |
| ----------- | --------- | -------------------------------------------------------- |
| `on`        | `Element` | Moves this element with the sound                        |
| `transpose` | `number`  | Moves the whole sound up or down, in semitones           |
| `gain`      | `number`  | Multiplies the volume: `0.5` is half, `1` is as designed |

The 44 share one scale and one beat, so any of them can follow another. `sounds` has the settings of each.

It gives you a function that stops the sound, for one that repeats:

```ts
const stop = play("ring");
stop();
```

## Let people mute it

Not everyone wants sounds, so give them a way out. This is a switch and a volume slider, ready for the app's settings page:

```tsx
import { SoundSettings } from "tonette";

<SoundSettings />;
```

It takes the font and the text colour of what's around it. For another colour, set `--tonette-accent` on it or on anything around it. `className` is for the rest, or `class` in Vue, and `labels={{ sounds: "Ljud", volume: "Volym" }}` for other words. What people choose is remembered in their browser.

Without React, `soundSettings(element, { labels })` puts the same in an element, and returns a function that takes it out:

```ts
import { soundSettings } from "tonette/vanilla";

soundSettings(document.querySelector("#sounds")!);
```

For a control of your own, there's `useMuted`:

```tsx
"use client";

import { useMuted } from "tonette";

export function MuteButton() {
  const [muted, setMuted] = useMuted();
  return (
    <button onClick={() => setMuted(!muted)}>
      {muted ? "Turn sounds on" : "Turn sounds off"}
    </button>
  );
}
```

`useVolume` is the same for how loud it is, from 0 to 1. `setMuted` and `setVolume` also work on their own, outside a component.

In Vue both give a ref that you can write to, so they work with `v-model`:

```vue
<script setup lang="ts">
import { useMuted, useVolume } from "tonette/vue";

const muted = useMuted();
const volume = useVolume();
</script>

<template>
  <label><input v-model="muted" type="checkbox" /> Mute</label>
  <input
    v-model.number="volume"
    type="range"
    min="0"
    max="1"
    step="0.05"
    aria-label="Volume"
  />
</template>
```

Until the page is mounted they're `false` and `1`, so a server can render it.

## Move with the sound

Each sound also has a movement, made from the same settings. `play("tap", { on: button })` does both. For the movement alone:

| Function                  | What it gives you                                                |
| ------------------------- | ---------------------------------------------------------------- |
| `animate(element, sound)` | Moves the element now, and returns its `Animation`               |
| `motion(sound)`           | The duration and keyframes, for an animation library             |
| `motionCss(name, sound)`  | The same movement as CSS: `@keyframes` and a class with the name |

They take settings, like `sounds.tap`. `animate` and `motionCss` respect reduced motion. With `motion`, check `prefers-reduced-motion` yourself.

## Without React

`tonette/vanilla` needs no React and no Vue. In a Svelte app, or any other that Vite builds, call `start` once, in the file that starts it:

```ts
// src/main.ts
import { start } from "tonette/vanilla";

start();
```

That's `<Sounds />` for everything else: buttons, switches and the like sound by themselves, and the panel is there in development. It takes `changes`, `sounds`, `links`, `typing` and `hover`, and gives you a function that stops it. With `tonette()` in the [Vite config](#use-it), Save and Update work too. **Save** puts what's for all of a sound in `start({ changes })`. What's for a single element stays in the prompt, with the file it's in for Svelte.

It works in a Vue app too, so there's no need to change one that has it. There, Save also puts a `data-sound` on single elements.

On a page that nothing builds, take it from `tonette/plain`, or straight from a CDN. The panel is only there on localhost:

```html
<script type="module">
  import { start } from "https://unpkg.com/tonette@0.1.5/plain.js";

  start();
</script>
```

There, **Copy prompt** takes the place of Save.

`tonette/vanilla` also has `play`, `isMuted`, `setMuted`, `getVolume`, `setVolume`, `soundSettings`, `animate`, `motion`, `motionCss` and `sounds`. To do it bit by bit, without the panel, there's `setSounds` for your own settings and `listen`, which is what makes controls sound by themselves.

In a React server component, read `sounds` or call `motionCss` from here too. What comes from `tonette` itself only works in the browser.

## As a sound file

For video, prototypes and native apps, open a sound in the panel on the [website](https://tonette.maybepratik.com) and press **WAV**. It has what you changed there.

## Update

```bash
npm install tonette@latest
```

Nothing updates by itself. The panel shows a small dot when a newer version is out. It asks npm when you open your app or come back to it, on localhost only.

With the [helper](#use-it) in your config, press **Update** in the panel. It installs that version with your own package manager, starts the dev server again and reloads the page. What you changed stays. Without the helper, **Update** copies the command above: run it, then restart the dev server.

## In production

The sounds stay and the panel goes. It loads behind a check of `process.env.NODE_ENV`, which Next.js, Vite and other bundlers fill in, so your production build drops it.

## Browsers

Recent versions of Chrome, Edge, Firefox and Safari. It has been tested in Chrome, Firefox and Safari.

Browsers block audio until someone presses something on the page. Until then, `play` does nothing.

## Known limits

- A `div` that only has a click handler is silent until you give it a `data-sound`. Make it a `button` if you can, so it works with a keyboard too. With React or Vue, the panel lists the ones on the page under **Missing sounds**.
- A dialog that takes a while to open may play `tap` first.
- The first sound after a page loads can be a little late.
- While a native `<dialog>` is open as a modal, the panel can't be used.
- The package has only ES modules.

## Licence

[MIT](https://github.com/maybepratikk/tonette/blob/main/LICENSE). [What's new](https://github.com/maybepratikk/tonette/blob/main/CHANGELOG.md) in each version.
