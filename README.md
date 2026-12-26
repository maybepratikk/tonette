<h1 align="center">
  <a href="https://tonette.maybepratik.com">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/hero.png">
      <img src="docs/images/hero.svg" alt="Tonette, in big white melted letters that ripple as a cursor goes round pressing the bright stickers on them: a play button, a Pitch slider, a tick box, a like button and a switch." width="960">
    </picture>
  </a>
</h1>

<p align="center"><b>Interface sounds for your web app, from one line of code. Tune them while you use it.</b></p>

<p align="center">
  <a href="https://tonette.maybepratik.com"><b>Hear all 44 sounds</b></a> ·
  <a href="https://tonette.maybepratik.com/playground"><b>Interactive Playground</b></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/tonette"><img alt="Version on npm" src="https://img.shields.io/npm/v/tonette?label=npm&color=3D6BFF&labelColor=171717"></a>
  <a href="#good-to-know-before-you-install"><img alt="About 11 KB zipped" src="https://img.shields.io/badge/zipped-11_KB-22C873?labelColor=171717"></a>
  <a href="#good-to-know-before-you-install"><img alt="No dependencies" src="https://img.shields.io/badge/dependencies-0-FF8A1E?labelColor=171717"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-B79BFF?labelColor=171717"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="docs/getting-started.md">Guide</a> ·
  <a href="docs/troubleshooting.md">Troubleshooting</a> ·
  <a href="#documentation">Documentation</a>
</p>

---

Buttons tap, switches click lower as they turn off, menus slide open. Tonette gives an app those sounds without a single handler or audio file: it makes each one with code, the moment it plays. A panel on localhost lets you change them in your own app, and stays out of what you ship. Free, open source, and nothing to sign up for.

## Quick start

This is for React 18 or newer. [Vue and Nuxt](docs/getting-started.md#vue-and-nuxt) have the same from version 0.1.6, and Svelte and plain pages take [one line of their own](docs/using-the-sounds.md#without-react).

```bash
npm install tonette
```

```tsx
import { Sounds } from "tonette";

<Sounds />;
```

Add `<Sounds />` once, to the file that wraps every page. Start your app and press something. It has a sound.

With Next.js, Vite or Nuxt, add its helper to your config too. **Save** in the panel then puts your changes in your code, and **Update** installs a newer version, in one press each:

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
// nuxt.config.ts, from version 0.1.6
export default defineNuxtConfig({ modules: ["tonette/nuxt"] });
```

Give your coding agent this line, in your project, if you'd rather it do the install:

```text
Install tonette, set it up in my app and give each moment its own sound, as its README says: npm install tonette
```

On localhost, open the button at the bottom right to change a sound: pick a preset, or move a slider while you listen. Then press **Save**, and your sounds are in your code. Without the helper, press **Copy prompt** and paste the result to your agent.

| To                                   | Write                                                                             |
| ------------------------------------ | --------------------------------------------------------------------------------- |
| Play what can't be seen from outside | `play("success")`                                                                 |
| Give one element another sound       | `<button data-sound="delete">`                                                    |
| Keep an element silent               | `<button data-sound="none">`                                                      |
| Use it in Vue or Nuxt                | `import { Sounds } from "tonette/vue"`                                            |
| Use it without React or Vue          | `import { start } from "tonette/vanilla"`, then `start()`                         |
| Save a sound as a WAV file           | On the [website](https://tonette.maybepratik.com), open a sound and press **WAV** |

[Getting started](docs/getting-started.md) has the exact file for Next.js, Vite, Vue and Nuxt, and each step in more detail.

## Good to know before you install

- **The first sound needs a press.** Browsers keep a page silent until someone clicks, taps or presses a key.
- **An iPhone on silent has no sounds.** That goes for all web pages, though their videos still play.
- **It works best with real controls.** Tonette goes by what an element is, like a `button` or `role="switch"`. A `div` with only a click handler is silent until you [give it a sound](docs/toolbar.md#give-an-element-its-sound-in-code).
- **The panel is only there while you build.** Your production build leaves it out, and about 11 KB zipped remains.
- **Not everyone wants sound.** Give people [a way to turn it off](docs/toolbar.md#let-people-mute-it). `<SoundSettings />` is ready for your settings page.
- **It's early.** See [what has been tested](#project-status).

## What's new

**0.1.5 · 25 December 2026**

- **Save, with no agent.** Press **Save** in the panel and what you changed is in your code. It takes the [helper](docs/toolbar.md#update-it) from 0.1.4, changes nothing else in your files, and [says so](docs/toolbar.md#keep-your-changes) when it isn't certain about something.
- **Keys, a new preset.** It sounds like [a real keyboard](docs/realistic-sounds.md), and no two presses are quite the same.
- **Find missing sounds.** Your app grows, and its new buttons only tap. The panel [lists them](docs/toolbar.md#find-missing-sounds), so you can fix them there or have your agent do it.
- **Sound settings for your app.** `<SoundSettings />` is [a switch and a volume slider](docs/toolbar.md#let-people-mute-it) for the people who use it.
- **Hover sounds, if you want them.** [One switch](docs/toolbar.md#hover-sounds) in the panel, off by default, for one very quiet sound.
- **The panel in Vue, Svelte and plain pages.** [One line](docs/using-the-sounds.md#without-react) where your app starts, and no React of your own.
- **You hear about a new version right away.** The panel used to look once a day. Now it looks whenever you open your app or come back to it.

**0.1.4 · 24 December 2026**

- **Updating takes one press.** From here on, **Update** in the panel installs the new version and reloads your app. It takes [one line in your config](docs/toolbar.md#update-it). Give your agent this one:

  ```text
  Update tonette to the latest version, then add its update helper, as its README says.
  ```

- **Your changes no longer get lost.** They're kept when your app is open in two tabs, and when you reload right after one. Thanks to [sethihq](https://github.com/maybepratikk/tonette/pull/3), who found and fixed both.

**0.1.3 · 24 December 2026**

- **Your agent knows which sound goes where.** The package now says it for all 44: copied, saved, failed, deleted and the rest. Already installed? Give your agent this line:

  ```text
  Update tonette to the latest version, then go through my whole app and give each moment its own sound, as its README says under Where each sound goes.
  ```

- **Select shows what your code plays.** Pick a button that ends in Success or Failure and [change either one](docs/toolbar.md#sounds-your-code-plays), everywhere or just there.
- **The panel lists only what your app uses.** Select something new, [say what it does](docs/toolbar.md#something-new-in-your-app), and it gets that sound in the set you're using.

**0.1.2 · 23 December 2026**

- **It says when it's out of date.** A small dot on the panel's button means there's a newer version. One press copies the command that installs it.

**0.1.1 · 23 December 2026**

- **Choosing a sound takes two clicks.** Press **Select**, click something in your app, and pick from a short list that suits it.
- **Saving is a few lines.** **Copy prompt** gives a short list that reads like a request, and `changes` holds it in your code.
- **Steel, a new material:** solid all through, so it clacks where metal rings.

**0.1.0 · 23 December 2026**

- **The first version:** 44 sounds, the panel, and `play` for what your code has to say itself.

[Everything in each version](CHANGELOG.md)

## Features

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/images/features/plays-by-itself.svg" alt="A Save button, a switch and a tick box, each with the waveform of the sound it makes: Tap, Toggle and Check">
<h3>Your app, already sounding</h3>
<p>Buttons, switches, tabs, menus, dialogs and sliders play by themselves. One press plays one sound, and it fits what happened: a switch is lower as it turns off.</p>
</td>
<td width="50%" valign="top">
<img src="docs/images/features/no-audio-files.svg" alt="The waveforms of all 44 sounds in rows, seven of them in colour">
<h3>44 sounds, no audio files</h3>
<p>Each one is made with the Web Audio API as it plays, so there's nothing to download or license. They share one scale and one beat, so any of them can follow another.</p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/images/features/tune-in-your-app.svg" alt="A panel floating over an app, with a cursor dragging its Pitch slider">
<h3>Tune it in your own app</h3>
<p>The panel shows the sound you just heard. Drag a slider and press the same button again. There are 35 settings for each sound, and undo goes back 100 steps, even after a reload.</p>
</td>
<td width="50%" valign="top">
<img src="docs/images/features/choose-its-sound.svg" alt="A tile with an outline around it, beside a short list of sounds: Select, Tap, Tick and None">
<h3>Click a thing, choose its sound</h3>
<p>Press <b>Select</b> and click a card, a tile, anything. Choose for all of its kind or just that one, and hear each sound as you point at it.</p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/images/features/one-move.svg" alt="Eight of the nine presets, Wood, Glass, Bubble, Soft, Bell, Arcade, Switch and Air, with Glass chosen">
<h3>One move changes them all</h3>
<p>Nine presets give the whole set a character, and five sliders move it together. Each sound moves from where it is, so Success still rises and Failure still falls.</p>
</td>
<td width="50%" valign="top">
<img src="docs/images/features/into-your-code.svg" alt="A short list of changes, All sounds Glass pitch plus 2, Tap decay 90, Every Tile play Select, with a button that says Copy prompt">
<h3>Straight into your code</h3>
<p><b>Save</b> puts what you changed in your own files. <b>Copy prompt</b> lists it in a few plain lines instead, for your agent. There's no account and nothing to sync.</p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/images/features/match-your-site.svg" alt="A square button beside a sharp waveform, and a round one beside a fuller one">
<h3>Match a site</h3>
<p>On the website, paste a link. Tonette reads the page's corners, timing, easing, spacing and lightness, and plays a set that suits it: square corners click, round ones hum.</p>
</td>
<td width="50%" valign="top">
<img src="docs/images/features/checked.svg" alt="A row of bars under a dashed line, and one red bar over it, marked Too loud, with a Fix button">
<h3>Checked for what annoys</h3>
<p>The checker, on the website, listens to all 44 and finds what's too loud, too long, too quiet, too sharp or too alike. It can fix that too.</p>
</td>
</tr>
</table>

Also in there: [movement that goes with each sound](docs/using-the-sounds.md#move-with-the-sound), WAV files for video and prototypes, and the [Interactive Playground](https://tonette.maybepratik.com/playground) of CDs, bricks, a safe and seven more things to press.

<p align="center">
  <img src="docs/images/demo.gif" alt="On the website: opening the panel, picking the Bubble preset, raising the pitch of every sound, playing one, then copying the line that installs it." width="960">
</p>

## Using it

**What plays by itself**

| When someone                        | They hear                      |
| ----------------------------------- | ------------------------------ |
| Presses a button or a menu item     | Tap                            |
| Turns a switch on or off            | Toggle, lower for off          |
| Ticks a checkbox                    | Check, lower when it's cleared |
| Chooses a radio, tab or option      | Select                         |
| Opens or closes a menu              | Open, lower as it closes       |
| Opens or closes a dialog            | Dialog, lower as it closes     |
| Opens or closes an accordion        | Expand, lower as it closes     |
| Moves a slider                      | Tick, higher towards the end   |
| Follows a link, or types in a field | Nothing, unless you ask for it |
| Points at any of these              | Nothing, unless you ask for it |

**What you say in code**

| To                                   | Write                                               |
| ------------------------------------ | --------------------------------------------------- |
| Play what can't be seen from outside | `play("success")`                                   |
| Give one element another sound       | `<button data-sound="delete">`                      |
| Keep an element silent               | `<button data-sound="none">`                        |
| Use it without React or Vue          | `start()` from `tonette/vanilla`                    |
| Change the whole set                 | `<Sounds changes={{ all: { preset: "Glass" } }} />` |
| Sound for links, typing or hover too | `<Sounds links typing hover />`                     |
| Let people turn it off or down       | `<SoundSettings />`                                 |

On localhost, the panel changes the sounds while you listen. **Save** puts what you changed in your code, and **Copy prompt** lists it for a coding agent. On the [website](https://tonette.maybepratik.com), **WAV** saves a sound as a file, with what you changed there.

[The toolbar](docs/toolbar.md) covers the panel, and [Using the sounds](docs/using-the-sounds.md) the code.

## How it works

<p align="center">
  <img src="docs/images/how-it-works.svg" alt="Someone presses a switch. Tonette looks: it's a switch, now off. It picks the sound, Toggle, a bit lower, and plays it. The panel changes the sound as you listen, and your code keeps what you like." width="960">
</p>

`<Sounds />` listens to the page. When someone presses something, it looks at what that was and what changed right after, and picks one sound. A small synthesizer makes it on the spot. What you change is a few words in your own code, so your app needs nothing from this site.

[How it works](docs/how-it-works.md) has the details: which sound wins, how the set stays in tune, and what's in your app once it's live.

## Privacy

A live app sends nothing anywhere. On localhost, the panel asks npm whether there's a newer version, and that's all. The website counts visits and what's pressed with Google Analytics, and never sends what you type or paste. [Privacy](docs/privacy.md) lists what's stored, where, and how to clear it.

## Get help

- **Something not working?** [Troubleshooting](docs/troubleshooting.md) goes by what you hear, or don't.
- **Found a bug, or have an idea?** [Open an issue](https://github.com/maybepratikk/tonette/issues/new/choose).
- **A security problem?** Report it privately, as [SECURITY.md](SECURITY.md) says.

Most problems are one of these:

- **There's no sound at all.** Press something first. Then check that the page isn't muted, in the browser or by your own mute button. [More](docs/troubleshooting.md#theres-no-sound-at-all)
- **One thing stays silent.** It's probably a `div` with a click handler. Make it a `button`, or give it a `data-sound`. [More](docs/troubleshooting.md#one-thing-stays-silent)
- **The panel isn't there.** It only comes with your development server, not with a production build. [More](docs/troubleshooting.md#the-panel-isnt-there)

## Documentation

**Use it**

| Guide                                        | What's in it                                                   |
| -------------------------------------------- | -------------------------------------------------------------- |
| [Getting started](docs/getting-started.md)   | Installing, making it yours, going live, updating and removing |
| [The toolbar](docs/toolbar.md)               | The panel in your app, Select, saving changes, and muting      |
| [Using the sounds](docs/using-the-sounds.md) | Playing, options, movement, your own sounds, and without React |
| [Troubleshooting](docs/troubleshooting.md)   | Fixes, by what you hear or see                                 |

**Know the sounds**

| Guide                                          | What's in it                                             |
| ---------------------------------------------- | -------------------------------------------------------- |
| [The sounds](docs/sounds.md)                   | All 44, with their waveforms, names and uses             |
| [Designing a sound](docs/designing-a-sound.md) | How a sound is built, all 35 settings, presets and undo  |
| [Matching a site](docs/matching-a-site.md)     | What Tonette reads from a page, and how it becomes sound |
| [The sound checker](docs/sound-checker.md)     | What it listens for, its limits, and how it fixes things |

**Look inside**

| Guide                                | What's in it                                                     |
| ------------------------------------ | ---------------------------------------------------------------- |
| [How it works](docs/how-it-works.md) | From a press to a sound, in plain words                          |
| [Privacy](docs/privacy.md)           | What's stored, what's sent, and clearing it                      |
| [Architecture](docs/architecture.md) | How the code fits together, for people who change it             |
| [Development](docs/development.md)   | Running the site, adding a sound, publishing, and what's counted |
| [Changelog](CHANGELOG.md)            | What each version changes                                        |

## Project status

Tonette is new. Here's what has been tested so far:

| Setup                                               | Status    |
| --------------------------------------------------- | --------- |
| Next.js 16, App Router and Pages Router, React 19.3 | ✅ Tested |
| Vite 8, React 19.3                                  | ✅ Tested |
| React 18                                            | ✅ Tested |
| Vue 3.5 and Svelte 5, with Vite 8 and `start()`     | ✅ Tested |
| Plain pages, and Vite without a framework           | ✅ Tested |
| Production builds, with the panel left out          | ✅ Tested |
| Chrome, Safari and Firefox                          | ✅ Tested |
| Real phones                                         | ✅ Tested |

This is for 0.1.6, which isn't on npm yet:

| Setup                                          | Status    |
| ---------------------------------------------- | --------- |
| `tonette/vue`, with Vue 3.5.48 and Vite 8.4.6  | ✅ Tested |
| `tonette/nuxt`, with Nuxt 4.7.1 and Vue 3.5.48 | ✅ Tested |

Tried it on another setup? [Tell us how it went](https://github.com/maybepratikk/tonette/issues/new?template=setup_report.yml), even if it just worked.

## Contributing

Bug reports, ideas and fixes are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

```bash
git clone https://github.com/maybepratikk/tonette.git
cd tonette
pnpm install
pnpm dev    # the site at http://localhost:3000
```

Running the site takes a [Central Icons](https://centralicons.com) licence key, as its icons check for one while they install. The npm package doesn't. [Development](docs/development.md) explains that, the code, and how releases work.

## Credits

Made by [Pratik](https://x.com/maybepratik), and designed in [Paper](https://paper.design). Built with [Next.js](https://nextjs.org), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com), [TypeScript](https://www.typescriptlang.org) and the [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API). The [colophon](https://tonette.maybepratik.com/colophon) names the typefaces, the icons and the sound research.

If Tonette is useful to you, you can [buy me a coffee](https://buymeacoffee.com/hisql).

## Licence

[MIT](LICENSE). The fonts and the icons have licences of their own.
