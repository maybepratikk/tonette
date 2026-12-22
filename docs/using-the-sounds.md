# Using the sounds

[Tonette](../README.md) / Using the sounds

- [Install](#install)
- [Play a sound](#play-a-sound)
- [Options](#options)
- [Move with the sound](#move-with-the-sound)
- [Change a sound in code](#change-a-sound-in-code)
- [Update your sounds](#update-your-sounds)
- [Without React](#without-react)
- [Other ways to take the sounds](#other-ways-to-take-the-sounds)
- [Good to know](#good-to-know)

## Install

> [!NOTE]
> The package isn't on npm yet. See [Publishing](development.md#publish-the-package).

### With a prompt

Design your sounds on the site, press **Copy prompt** and paste it to your coding agent, in your own project. It installs `tonette`, saves your sounds, adds `<Sounds />` to your layout and checks that it works. Then it lists a few places where other sounds would fit, and waits for you to choose.

It changes nothing else and doesn't commit. The prompt is plain text, so you can read it first in the Install section.

### By hand

Install the package:

```bash
npm install tonette
pnpm add tonette
yarn add tonette
bun add tonette
```

Download `sounds.ts` from the Install section and put it next to your layout. Then add one line:

```tsx
import { Sounds } from "tonette";
import { sounds } from "./sounds";

<Sounds sounds={sounds} />;
```

It needs React 18 or later. Buttons, switches, menus and more now [sound by themselves](toolbar.md#what-sounds-by-itself), and a [panel](toolbar.md) shows on localhost.

The file holds all 44 sounds, also the ones you didn't change. That way they stay as you designed them, even if a later version of the package has other ones.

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

## Update your sounds

Change a sound on the site, then copy the prompt again and paste it. The agent finds the sounds you already have and replaces them. Sounds you added under names of your own stay. By hand, download `sounds.ts` again and replace the old one.

You can also change them in your app, with [the panel](toolbar.md#keep-your-changes). The site doesn't know about those changes, so the last one you put in your code is the one that counts.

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

## Other ways to take the sounds

You'll find these in the Install section of the site:

| In the site           | What you get                                          | Good for                                              |
| --------------------- | ----------------------------------------------------- | ----------------------------------------------------- |
| One file              | A TypeScript file with the sounds and what plays them | Owning the code, with nothing to install              |
| Audio                 | A WAV file of the sound you have open                 | Video, prototypes and native apps                     |
| Try it on a live site | A snippet to paste into the browser's console         | Hearing the sounds on any website before you add them |

## Good to know

- **The first sound needs an action.** Browsers block audio until someone clicks, taps or presses a key. Until then, `play` does nothing.
- **It runs in the browser.** Importing the package on a server is fine, but call `play` and `animate` from events or effects.
- **It's small.** The sounds and what plays them add about 9 KB zipped to your app, and the package has no dependencies.

---

Next: [Designing a sound](designing-a-sound.md)
