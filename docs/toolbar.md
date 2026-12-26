# The toolbar

[Tonette](../README.md) / The toolbar

- [Set it up](#set-it-up)
- [Move it](#move-it)
- [What sounds by itself](#what-sounds-by-itself)
- [Hover sounds](#hover-sounds)
- [Change one thing in your app](#change-one-thing-in-your-app)
- [Find missing sounds](#find-missing-sounds)
- [Give an element its sound in code](#give-an-element-its-sound-in-code)
- [Play your own](#play-your-own)
- [Keep your changes](#keep-your-changes)
- [Let people mute it](#let-people-mute-it)
- [Update it](#update-it)
- [In production](#in-production)
- [Known limits](#known-limits)

The toolbar is part of the `tonette` package, for React, Next.js, Vue, Nuxt, Svelte and plain pages. Add one line and your whole app has sounds, with a panel on localhost to adjust them while you use the app itself.

<p align="center">
  <img src="images/toolbar.png" alt="A settings page with three switches. The Tonette panel floats at the bottom right, showing the Toggle sound that was just played." width="960">
</p>

## Set it up

[Your coding agent can do this](getting-started.md#with-your-coding-agent). By hand, install the package. This is for React 18 or later. [Vue and Nuxt](getting-started.md#vue-and-nuxt) have the same, and there's [a line for everything else](using-the-sounds.md#without-react). [Getting started](getting-started.md#by-hand) says which file it goes in.

```bash
npm install tonette
```

To try a version that isn't published, build it and [install the file](development.md#try-it-in-an-app).

Add it to your layout once:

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

Press something in your app and the panel shows the sound it made, ready to change.

The list at the top of the panel has the sounds your app uses, with how many things on the page have each. It fills up as you visit other pages, and remembers them. **More sounds** has all 44.

## Move it

It starts at the bottom right. Drag the closed button anywhere, or the open panel by its header. It stays where you leave it, also after a reload, and opens towards the middle of the window. If the window gets smaller, it moves over to stay on screen.

To put it back, double-click an empty part of the open panel's header, like the strip above the buttons.

## What sounds by itself

It goes by what an element is, not by which library made it.

| When you                           | It plays                       |
| ---------------------------------- | ------------------------------ |
| Press a button or a menu item      | Tap                            |
| Turn a switch on or off            | Toggle, lower for off          |
| Tick a checkbox                    | Check, lower when it's cleared |
| Choose a radio, tab or option      | Select                         |
| Open or close a menu or a popover  | Open, lower as it closes       |
| Open or close a dialog or a drawer | Dialog, lower as it closes     |
| Open or close an accordion         | Expand, lower as it closes     |
| Move a slider                      | Tick, higher towards the end   |

One action plays one sound. A button that opens a dialog plays Dialog, not Tap and then Dialog. When more than one could play, it's the first of these that fits:

<p align="center">
  <img src="images/which-sound.svg" alt="1. Your own play(): something your code says, like success once a save worked. 2. The element's data-sound: a sound you gave it, or none for silence. 3. What the press did: opened a dialog, turned a switch off, chose a tab. 4. What was pressed: a button that did none of those is a Tap." width="960">
</p>

Links and typing are silent unless you ask for them:

```tsx
<Sounds links typing />
```

## Hover sounds

These are off, and most apps are better without them. If yours is one that suits them, turn on **Hover sounds** in the panel, under the sliders. **Save** puts it in your code, or write it yourself:

```tsx
<Sounds hover />
```

It's one very quiet sound, the same for buttons, links, tabs and menu items. It plays when a mouse stops on one, and not when it only passes over. Browsers keep a page silent until the first press, so it starts after that. Touch and the keyboard never have it.

It's the Tick of your set. For another one, put a sound called `hover` in `sounds`. An element with `data-sound="none"` stays silent here too. This needs version 0.1.5 or later.

### Not on this one

While hover sounds are on, everything you [select](#change-one-thing-in-your-app) has a **Hover sound** switch of its own. Turn it off for all of them or **Just this one**. Its other sound stays as it is. A switch or a checkbox has none by itself, so there you can turn it on.

**Save** puts it in your code. By hand, it's on the element, or on `<Sounds />` for everything that plays a sound, like all buttons that tap:

```tsx
<button data-hover-sound="off">Archive</button>
<Sounds hover={{ tap: false }} />
```

`data-hover-sound="on"` is for one that should have it when the others like it don't. It's about that element, not what's inside it.

## Change one thing in your app

Press **Select**, then click something in your app: a switch, a card, a tile. Your app doesn't notice the click. Press Escape to stop. With the keyboard, Tab to it and press Enter. Escape in the panel closes it.

<p align="center">
  <img src="images/select.png" alt="The same settings page after picking a switch. All three have an outline, and the panel says Switch, with a choice of all 3 or just this one, and its sound." width="960">
</p>

The panel then has its name and three rows:

- **All 3** or **Just this one**: what your choice is for. Everything it's for has an outline. When there's only one, there's nothing to choose.
- **Sound**: silent, or one of a few that suit it. You hear each one as you point at it. **More sounds** has the rest.
- **Adjust**: the sliders, when a sound is nearly right. It's then "Tap, adjusted".

With [hover sounds](#hover-sounds) on, there's a switch for that too.

What you change here is only for what you selected, so nothing else moves with it. **All sounds** takes you back. So does leaving the page it was on, and your change stays.

"All" is every one of that component, like Tile, also those that appear later. For switches, checkboxes and other things that sound alike everywhere, it's all of those. Where it can't tell, it goes by how things look.

It works on things that make no sound yet, too, like a `div` with a click handler.

### Something new in your app

A new button plays Tap, like any other. Select it and the panel asks **What does it do?** Say that it copies, saves, deletes, likes or opens something, and it gets the sound for that, in the set you're using: with Wood, it's a wooden one. **Adjust** has its sliders.

You hear it on the press right away. For something that can fail, like copying or saving, **Save** leaves it to your agent, and **Copy prompt** asks for it to play once it has worked, and Failure if it hasn't. This needs version 0.1.3 or later.

### Sounds your code plays

Some buttons say how it went: they play Success or Failure once a save is done. Select one and you see those sounds, each with its own choice:

- **Everywhere** changes Success for your whole app.
- **Just this one** changes it only when this button plays it.

The panel learns what a button plays as you use your app, and remembers it. If it says **Not heard yet**, press the button once. To show it from the start, [name the sounds in code](#play-your-own). This needs version 0.1.3 or later.

## Find missing sounds

An app grows, and its new buttons only tap. With the panel on **All sounds**, **Missing sounds** says how many parts of this page have no fitting sound yet:

- Buttons that say what they do, like Delete note or Copy link, and only play Tap.
- With React or Vue, things with a click handler that aren't buttons, and so make no sound at all.

Open it and point at one to see where it is. Press it, and it has the sound on the right. From there it's as if you had [selected](#change-one-thing-in-your-app) it: choose another, or put it in your code with **Save**. **Copy prompt** in the list is for your agent, with all of them.

It only goes by the words, so it lists what's easy to read and leaves out the rest. It reads English. An ordinary button isn't missing anything, and neither is one that opens a dialog, once you've pressed it. Is a Tap right for one of them? Choose **Just a press**, and it's not listed again. When nothing is missing, it says None. This needs version 0.1.5 or later.

## Give an element its sound in code

A `data-sound` attribute says what an element plays. It needs no handler, and it works in server components:

```tsx
<button data-sound="select">Monthly</button>
<button data-sound="none">Quiet</button>
<button data-sound="tile">Photos</button>
```

The name is one of the package's sounds, `none` for silence, or a name of your own that you add to `sounds`:

```tsx
import type { SoundSet } from "tonette";

export const sounds = {
  tile: { pitch: 520, decay: 90 },
} satisfies SoundSet;
```

Put it on the element itself, or pass it through your component to it. A name that doesn't exist is ignored, and the element keeps its usual sound.

## Play your own

Some things can't be seen from outside, like whether a save worked. Play those yourself:

```tsx
"use client";

import { play } from "tonette";

export function SaveButton({ save }: { save: () => Promise<boolean> }) {
  return (
    <button onClick={async () => play((await save()) ? "success" : "failure")}>
      Save
    </button>
  );
}
```

It takes a few [options](using-the-sounds.md#options), like playing lower or quieter. [Which sound goes where](../package/README.md#where-each-sound-goes) is in the package's README, for all 44.

`data-plays` tells the panel what the button's code plays, so **Select** shows it before you've ever pressed it. It makes no sound itself:

```tsx
<button data-plays="success failure" onClick={onSave}>
  Save
</button>
```

## Keep your changes

What you change in the panel stays in your browser until it's in your code. Press **Save** and it's there: what's about the sounds in `changes`, and a `data-sound` on the elements you picked. The first time, it makes a file called `sound-changes` for them.

It changes nothing else in your files, and it never guesses. It leaves out what it can't be certain about, like one item of a list, a sound for when something has worked, or `changes` that your code works out. The panel then says how many are left, and **Copy prompt** has just those. In Svelte that's every element you picked, with the file it's in. In Next.js with webpack it's those in client components.

In a `.vue` file it writes in the template, from version 0.1.6. There it also leaves out:

- An element with a bound `:data-sound`, or with a whole object on it, like `v-bind="rest"`.
- **Just this one**, for one item of a `v-for` or an element whose words come from your code.
- A component that [doesn't hand a `data-sound` on](../package/README.md#save-changes-from-the-panel), or may not.
- Templates in Pug, and ones in another file, with `src`.
- `changes` that Nuxt imports by itself. Import them by name, and Save can follow them.

An element's place in your code is looked up when you select it. If you change that file before you save, that one is left too. To save it, select it again and choose its sound once more. Chrome tells Save the most about where things are, so in Safari more of them are left.

Undo still goes back after a save. It only changes what you hear, so press **Save** again to have that in your code. Back at the start, that takes the `data-sound` out again.

Save needs version 0.1.5 or later, and the [helper](#update-it) in your config. If you updated with the panel, it's there already.

### With your coding agent

**Copy prompt** gives you a short list to paste to it, like this:

```text
Save these Tonette sound changes in my app:

- All sounds: Glass, pitch +2
- Tap: decay 90
- Every Tile (src/components/tile.tsx): play Select

The tonette README explains how, under Save changes from the panel.
```

It's only what your code doesn't have yet, with exact values. It never includes what's typed in a field. Read it before you send it, as it does quote short labels from the page.

Once the code has all your changes, the panel starts from the code, and **Save** and **Copy prompt** are greyed out. Undo in the panel still brings back what your browser had.

To do it by hand, write the same in `changes`, and give elements a `data-sound`. [The package's README](../package/README.md#save-changes-from-the-panel) has an example of each line.

## Let people mute it

This is a switch and a volume slider for your app's settings page:

```tsx
import { SoundSettings } from "tonette";

<SoundSettings />;
```

It takes the font and the text colour of what's around it, so it fits a light page and a dark one. Three things change it:

| To change     | Write                                                          |
| ------------- | -------------------------------------------------------------- |
| Its colour    | `--tonette-accent: #4b7bff` in your CSS, on anything around it |
| Its words     | `labels={{ sounds: "Ljud", volume: "Volym" }}`                 |
| Its placement | `className="your-class"`, for its width and what's around it   |

In Vue, those are `:labels` and `class`.

What someone chooses is remembered in their browser. [Without React](using-the-sounds.md#without-react), `soundSettings(element)` puts the same in an element. Both need version 0.1.5 or later.

To make your own, there's `useMuted`:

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

`useVolume` works the same way, from 0 to 1. In Vue, both give a ref [for `v-model`](../package/README.md#let-people-mute-it).

## Update it

When a newer version is out, the panel's button gets a small dot. Open the panel, and there's a line above the buttons:

- **The version** shows what's new in it.
- **Update** installs it, starts your dev server again and reloads the page. The panel then says that you have it. What you changed stays, and your terminal shows the command it ran. If the version is very new, pnpm may also add a line about it to `pnpm-workspace.yaml`, under `minimumReleaseAgeExclude`. That's pnpm's own doing, and you can keep it.

The dot goes once you've seen it.

A page isn't allowed to install anything on your computer, so this takes a helper in your dev server. It's one line, once:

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

```ts
// nuxt.config.ts
export default defineNuxtConfig({ modules: ["tonette/nuxt"] });
```

With Vue on Vite it's the second one, with `vue()` in place of `react()`.

It uses the package manager your project has: npm, pnpm, Yarn or Bun. It only runs in development, only does something for a page with your app's key, and can only do two things: install a newer version of Tonette, and [save your changes](#keep-your-changes) in your project's code.

Without the helper, **Update** copies the command. Paste it in your project's terminal, then restart your dev server. It's for npm. With another package manager it's `pnpm add tonette@latest`, `yarn add tonette@latest` or `bun add tonette@latest`.

It asks npm when you open your app, come back to it or open the panel, on localhost only. Before 0.1.5 it asked once a day, so an older version can tell you up to a day late. The people who use your app never see it. The notice needs version 0.1.2 or later, and the helper 0.1.4, or 0.1.6 in Nuxt.

## In production

The sounds stay, and the panel goes. It's loaded behind a check of `process.env.NODE_ENV`, so your app's own build leaves it out. What remains adds about 11 KB zipped.

## Known limits

[Troubleshooting](troubleshooting.md) has what to do about these, and more.

- A `div` that only has a click handler is silent until you give it a sound. Make it a `button` if you can, so it works with a keyboard too.
- **Select** knows your components from what React, Vue or Svelte says during development. Where it can't tell, it goes by attributes, then by how things look alike, so check the outlines before you change anything.
- **Missing sounds** only knows the page that's open, and words in English.
- The panel links a sound to the press that led to it. When two presses could have, it doesn't guess, so press the button again by itself. `data-plays` settles it.
- An element you picked with **Just this one** is found again by its page and its text. If either changes, pick it again.
- The list of sounds can't know what's on a page you haven't opened, or a failure that hasn't happened, unless `data-plays` says so. A sound that hasn't been seen for ten days of work goes from it.
- A dialog that takes a while to open may play Tap first.
- The first sound after a page loads can be a little late.
- While a native `<dialog>` is open as a modal, the browser blocks the panel, so nothing in it can be picked. Pressing the panel closes a native popover, as any press outside it does.
- Two projects that use the same localhost port share the changes saved in the browser, and where the panel is.

---

Next: [Using the sounds](using-the-sounds.md)
