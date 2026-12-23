# Using the sounds

[Tonette](../README.md) / Using the sounds

- [Install](#install)
- [Play a sound](#play-a-sound)
- [Options](#options)
- [Move with the sound](#move-with-the-sound)
- [Change a sound in code](#change-a-sound-in-code)
- [Keep the sounds as they are](#keep-the-sounds-as-they-are)
- [Without React](#without-react)
- [As a sound file](#as-a-sound-file)
- [Good to know](#good-to-know)

## Install

### With your coding agent

Give it this, in your own project:

```text
Install tonette and set it up in my app: npm install tonette
```

The package's README has what an agent needs to know. It may also connect sounds to a few places in your app, like a finished save, so look through what it changed.

### By hand

Install the package with one of these:

```bash
npm install tonette
pnpm add tonette
yarn add tonette
bun add tonette
```

Then add one line, once, to your layout:

```tsx
import { Sounds } from "tonette";

<Sounds />;
```

In the Next.js App Router that's inside `<body>` in `app/layout`, and it needs no `"use client"`. With Vite, it's the top component.

It needs React 18 or later. Buttons, switches, menus and more now [sound by themselves](toolbar.md#what-sounds-by-itself), and a [toolbar](toolbar.md) shows on localhost. That's where you make the sounds yours: what you change on the site stays there.

## Play a sound

```ts
import { play } from "tonette";

play("success");
```

The names are typed, so your editor suggests them. [The sounds](sounds.md) lists all 44.

`play` returns a function that stops the sound early, which suits one that repeats:

```ts
const stop = play("ring");

// When the call is answered:
stop();
play("answer");
```

## Options

```ts
play("tap", { transpose: -5, gain: 0.5 });
```

| Option      | Type      | What it does                                             |
| ----------- | --------- | -------------------------------------------------------- |
| `on`        | `Element` | Moves this element with the sound                        |
| `transpose` | `number`  | Moves the whole sound up or down, in semitones           |
| `gain`      | `number`  | Multiplies the volume: `0.5` is half, `1` is as designed |

Playing a sound a little lower is an easy way to say "off", "closed" or "back". On the site it's `transpose: -5` for most sounds, and `-7` where that keeps it on [the scale](designing-a-sound.md#one-scale-and-one-beat):

```ts
function onToggle(isOn: boolean) {
  play("toggle", isOn ? undefined : { transpose: -5 });
}
```

## Move with the sound

Every sound comes with a movement made from the same settings. A longer fade settles more slowly, a rising note lifts, and each extra note is another beat.

```tsx
<button onClick={(e) => play("tap", { on: e.currentTarget })}>Save</button>
```

The movement is also there without the sound:

| Function                  | What it gives you                                                |
| ------------------------- | ---------------------------------------------------------------- |
| `animate(element, sound)` | Moves the element now, and returns its `Animation`               |
| `motion(sound)`           | The duration and keyframes, for an animation library             |
| `motionCss(name, sound)`  | The same movement as CSS: `@keyframes` and a class with the name |

```ts
import { animate, motionCss, sounds } from "tonette";

const badge = document.querySelector(".badge");
if (badge) animate(badge, sounds.notify);

const css = motionCss("notify", sounds.notify);
```

All of them respect reduced motion except `motion`, which only hands you numbers. If you use it, check `prefers-reduced-motion` yourself.

## Change a sound in code

`sounds` holds the settings of every sound, and `play` takes settings as well as a name:

```ts
import { play, sounds, type Sound } from "tonette";

const softTap: Partial<Sound> = { ...sounds.tap, volume: 0.3, click: 0 };

play(softTap);
```

Anything you leave out uses its default. [Designing a sound](designing-a-sound.md#every-setting) has all the settings, with their ranges and defaults.

## Keep the sounds as they are

`<Sounds />` plays the package's own, and a later version with a new middle number may improve those. What you [saved from the toolbar](toolbar.md#keep-your-changes) keeps its values. To keep a sound exactly as it is, put all of its settings in `sounds`.

## Without React

`tonette/vanilla` has everything but the panel, `<Sounds />` and `useMuted`, and it doesn't need React:

```ts
import { listen, setSounds } from "tonette/vanilla";
import { sounds } from "./sounds";

setSounds(sounds);
listen();
```

Run it once in the browser, as the page loads. `listen` is what makes buttons, switches and menus sound by themselves. It takes `links` and `typing`, like `<Sounds />` does, and gives you a function that stops it. Leave it out if you only want `play`.

It also has `play`, `isMuted`, `setMuted`, `animate`, `motion`, `motionCss` and `sounds`.

In a React server component, read `sounds` or call `motionCss` from here as well. What comes from `tonette` itself only works in the browser.

## As a sound file

For video, prototypes and native apps, open a sound in the panel on the site and press **WAV**. It has what you changed there.

## Good to know

- **The first sound needs an action.** Browsers block audio until someone clicks, taps or presses a key. Until then, `play` does nothing.
- **It runs in the browser.** Importing the package on a server is fine, but call `play` and `animate` from events or effects.
- **It's small.** The sounds and what plays them add about 11 KB zipped to your app, and the package has no dependencies.

---

Next: [Designing a sound](designing-a-sound.md)
