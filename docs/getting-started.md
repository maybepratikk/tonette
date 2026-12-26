# Getting started

[Tonette](../README.md) / Getting started

From nothing to an app with its own sounds. Installing takes a minute. The rest is as long as you like listening.

- [What you need](#what-you-need)
- [1. Install it](#1-install-it)
- [2. Hear it](#2-hear-it)
- [3. Make it yours](#3-make-it-yours)
- [4. Put it in your code](#4-put-it-in-your-code)
- [5. Let people mute it](#5-let-people-mute-it)
- [6. Go live](#6-go-live)
- [Updating](#updating)
- [Removing it](#removing-it)

## What you need

- An app with **React 18 or newer**, such as one made with Next.js or Vite, or with **Vue 3**, also in Nuxt 4. For Svelte or a plain page, there's [a line without React](using-the-sounds.md#without-react).
- **Headphones or speakers.** The sounds are quiet on purpose.

You don't need an account, a key or this repository.

## 1. Install it

### With your coding agent

Give it this, in your own project:

```text
Install tonette, set it up in my app and give each moment its own sound, as its README says: npm install tonette
```

The package's README has what an agent needs to know. It also gives [moments in your app](../package/README.md#where-each-sound-goes) their own sound, like a finished save or a failed one, so look through what it changed.

There's also a [skill](../skills/tonette/SKILL.md), for agents that take them. It knows the setup for React, Next.js, Vue, Nuxt, Svelte and others, so your agent also thinks of Tonette when you only ask for sounds:

```bash
npx skills add maybepratikk/tonette
```

### By hand

Install the package with one of these:

```bash
npm install tonette
pnpm add tonette
yarn add tonette
bun add tonette
```

pnpm waits a day before it takes a new version. To have the newest one sooner, name it: `pnpm add tonette@0.1.5`.

Then add `<Sounds />` once, in the file that wraps every page:

| Your app               | The file          | Where in it                         |
| ---------------------- | ----------------- | ----------------------------------- |
| Next.js, App Router    | `app/layout.tsx`  | Inside `<body>`, after `{children}` |
| Next.js, Pages Router  | `pages/_app.tsx`  | After `<Component />`               |
| Vite                   | `src/App.tsx`     | After everything else               |
| Anything else in React | The top component | After everything else               |
| Vue                    | `src/App.vue`     | [In the template](#vue-and-nuxt)    |
| Nuxt                   | `app/app.vue`     | [In the template](#vue-and-nuxt)    |

In the App Router, that looks like this. It needs no `"use client"`:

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

With Next.js, Vite or [Nuxt](#vue-and-nuxt), add [the helper](toolbar.md#update-it) to your config as well. It's one line. **Save** in the panel then puts your changes in your code, and **Update** installs a newer version.

And with Vite, like this:

```tsx
import { Sounds } from "tonette";

export default function App() {
  return (
    <>
      <Home />
      <Sounds />
    </>
  );
}
```

`<Sounds />` shows nothing on the page itself, so it doesn't move your layout.

### Vue and Nuxt

These need version 0.1.6 or later. Import from `tonette/vue`, as `tonette` itself is for React:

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

That's `app/app.vue` in Nuxt, which doesn't import `<Sounds />` by itself. In Vue, put it in `src/App.vue`, beside what you have there. Then add [the helper](toolbar.md#update-it), for **Save** and **Update**.

The rest of these guides is written for React. In Vue the names are the same, from `tonette/vue`, and a prop with a value has a colon: `<Sounds :changes="changes" />`.

## 2. Hear it

Start your app as usual and press a button. That's Tap. Try a switch, a tab, a menu or a slider: [each has its own](toolbar.md#what-sounds-by-itself).

If it's silent, [Troubleshooting](troubleshooting.md#theres-no-sound-at-all) has the short list of reasons.

## 3. Make it yours

There's a small button at the bottom right of your app now, only on localhost. It shows the last sound you heard. Open it.

<p align="center">
  <img src="images/toolbar.png" alt="A settings page with three switches. The Tonette panel floats at the bottom right, showing the Toggle sound that was just played." width="960">
</p>

A good order:

1. **Pick a preset** that suits your app, like Glass or Soft. It changes all 44 sounds at once.
2. **Move the five sliders** if the set is nearly right: pitch, length, loudness, brightness and room.
3. **Press Select** and click anything that should sound different, or that should be silent.

Everything can be undone, so try things. [The toolbar](toolbar.md) has all of it.

## 4. Put it in your code

What you change stays in your browser until it's in your code. With [the helper](toolbar.md#update-it) in your config, press **Save** and you're done. [It says](toolbar.md#keep-your-changes) if there's something it can't be certain about.

Without it, press **Copy prompt** and paste the result to your coding agent. It's a short list:

```text
Save these Tonette sound changes in my app:

- All sounds: Glass, pitch +2
- Tap: decay 90

The tonette README explains how, under Save changes from the panel.
```

By hand, it's an object you give to `<Sounds />`:

```tsx
import { Sounds, type Changes } from "tonette";

const changes: Changes = {
  all: { preset: "Glass", pitch: 2 },
  tap: { decay: 90 },
};

<Sounds changes={changes} />;
```

`changes` needs version 0.1.1 or later.

Some things can't be seen from outside, like whether a save worked. Play those yourself:

```tsx
import { play } from "tonette";

play((await save()) ? "success" : "failure");
```

## 5. Let people mute it

Some people don't want sounds. Put `<SoundSettings />` in your app's settings: a switch and a volume slider that remember what they chose. [The toolbar](toolbar.md#let-people-mute-it) has that, and a mute button to copy.

## 6. Go live

There's nothing to switch off. Your production build keeps the sounds and leaves the panel out.

<p align="center">
  <img src="images/development-production.svg" alt="While you build, on localhost, your app has the sounds, about 11 KB zipped, and the panel. Live, in your production build, it has the sounds and no panel." width="960">
</p>

Before you ship:

- [ ] What you like is in your code, and **Save** or **Copy prompt** is greyed out.
- [ ] There's a way to mute it.
- [ ] You've used the app for a few minutes with the sound on. What you hear most should be what you notice least.

## Updating

Nothing updates by itself: your app keeps the version you installed until you change it. The panel [says when there's a newer one](toolbar.md#update-it). With its helper in your Next.js, Vite or Nuxt config, pressing **Update** there does it all. Otherwise, run this and restart your dev server:

```bash
npm install tonette@latest
```

Before 1.0, a new middle number, such as 0.2.0, can change how something works or sounds. A new last number, such as 0.1.1, can add to it, but never breaks your code or changes your sounds. [The changelog](../CHANGELOG.md) says what's new.

## Removing it

1. Take out `<Sounds />`, the helper in your config and every import from `tonette`. Your `changes` can go too.
2. Run `npm uninstall tonette`.
3. Any `data-sound` that's left does nothing. Remove it when it suits you.

What it kept in your browser is a few small entries for localhost. [Privacy](privacy.md#clear-it) says how to clear them.

---

Next: [The toolbar](toolbar.md)
