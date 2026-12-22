# Using the sounds

[Tonette](../README.md) / Using the sounds

- [Install](#install)
- [Play a sound](#play-a-sound)
- [Options](#options)
- [Move with the sound](#move-with-the-sound)
- [Change a sound in code](#change-a-sound-in-code)
- [Update your sounds](#update-your-sounds)
- [What the address says](#what-the-address-says)
- [Other ways to take the sounds](#other-ways-to-take-the-sounds)
- [Good to know](#good-to-know)

## Install

Design your sounds on the site, then press **Copy install command**. It's written for the package manager you chose in the Install section:

```bash
npm install tonette@https://your-domain/p/tap:pitch=520,decay=90.tgz
pnpm add tonette@https://your-domain/p/tap:pitch=520,decay=90.tgz
yarn add tonette@https://your-domain/p/tap:pitch=520,decay=90.tgz
bun add tonette@https://your-domain/p/tap:pitch=520,decay=90.tgz
```

`your-domain` is wherever you have the site open. If that's `localhost`, the command only works on your own computer, while the server runs.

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

Change a sound on the site, then copy the new command and run it. The address is different, so your package manager treats it as a new version and replaces the old one.

Your project keeps the address in `package.json`, so the site has to be reachable whenever the package is installed fresh, such as on a build server. If it can't be, use the [package file](#other-ways-to-take-the-sounds) instead.

## What the address says

The address holds only what you changed from the original sounds:

```text
/p/all:wave=square~tap:pitch=520,decay=90~error:volume=0.2.tgz
```

| Part                     | Meaning                               |
| ------------------------ | ------------------------------------- |
| `all:wave=square`        | Every sound uses a square wave        |
| `tap:pitch=520,decay=90` | Tap is at 520 Hz and fades over 90 ms |
| `error:volume=0.2`       | Error is at a fifth of full volume    |
| `~`                      | Goes between one sound and the next   |

`/p/original.tgz` is the set with no changes. Only known settings, within their range, are accepted. Anything else gets a 404.

## Other ways to take the sounds

You'll find these in the Install section of the site:

| In the site           | What you get                                          | Good for                                                   |
| --------------------- | ----------------------------------------------------- | ---------------------------------------------------------- |
| Package file          | The same `.tgz`, downloaded                           | Keeping it with your code, so installs never need the site |
| One file              | A TypeScript file with the sounds and what plays them | Owning the code, with nothing to install                   |
| Audio                 | A WAV file of the sound you have open                 | Video, prototypes and native apps                          |
| Try it on a live site | A snippet to paste into the browser's console         | Hearing the sounds on any website before you add them      |

## Good to know

- **The first sound needs an action.** Browsers block audio until someone clicks, taps or presses a key. Until then, `play` does nothing.
- **It runs in the browser.** Importing the package on a server is fine, but call `play` and `animate` from events or effects.
- **It's small.** The package is about 6 KB zipped with all 44 sounds, and it has no dependencies.

---

Next: [Designing a sound](designing-a-sound.md)
