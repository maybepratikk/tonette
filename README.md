<p align="center">
  <img src="docs/images/hero.png" alt="Tonette. Design the sounds your interface makes." width="960">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#use-the-sounds">Use the sounds</a> ·
  <a href="#documentation">Documentation</a> ·
  <a href="#status">Status</a>
</p>

Tonette is a website for designing interface sounds. Drag a slider, hear the change on a live example, then install the whole set in your project with one command.

There are no audio files. Every sound is made by code as it plays, so the 44 sounds and what plays them come to under 6 KB zipped.

<p align="center">
  <img src="docs/images/demo.gif" alt="Picking the Bubble preset, raising the pitch of every sound, pressing a button to edit its sound, then copying the install command." width="960">
</p>

## What you can do

- **Change every sound at once.** Pick one of eight presets, or move five sliders: pitch, length, loudness, brightness and room. Each sound follows in its own way, so it keeps what makes it different.
- **Change one sound in detail.** Each has 35 settings, from its wave and pitch to its filter, echo and room.
- **Match your site.** Paste a link. Tonette reads the page's corners, timing, easing, spacing and lightness, and makes sounds to suit.
- **Check the set.** The sound checker listens to all 44 and finds what's too loud, too long, too quiet, too sharp or too alike. It can fix them too.
- **Go back and forth.** Every change can be undone, up to 100 steps, even after a reload.
- **Take it with you.** Install the set with npm, pnpm, yarn or bun, or save it as TypeScript, a console snippet or WAV files.

## Quick start

You need [Node.js](https://nodejs.org) 20.9 or later and [pnpm](https://pnpm.io) 11.

```bash
git clone https://github.com/maybepratikk/tonette.git
cd tonette
pnpm install
pnpm dev
```

Open [localhost:3000](http://localhost:3000), press any example to hear it, and drag a slider in the panel on the right.

## Use the sounds

Press **Copy install command** in the panel and run it in your project. The command holds your edits:

```bash
npm install tonette@https://your-domain/p/tap:pitch=520,decay=90.tgz
```

Then play a sound by its name:

```ts
import { play } from "tonette";

play("success");

// Lower, for something turning off.
play("toggle", { transpose: -5 });
```

A sound can also move the element that made it:

```tsx
<button onClick={(e) => play("tap", { on: e.currentTarget })}>Save</button>
```

The package has no dependencies, comes with types and respects reduced motion. [Using the sounds](docs/using-the-sounds.md) covers the rest.

## How it works

<p align="center">
  <img src="docs/images/install.png" alt="Your sounds become an address that holds only what you changed. The address becomes a package, built when it's asked for, which your project installs." width="960">
</p>

Your edits are written into the address of the package, and the server builds it when a package manager asks. Nothing is stored, and there are no accounts. The code that plays a sound on the site is the same code you install, so what you hear is what you get.

## Documentation

| Guide                                          | What's in it                                                  |
| ---------------------------------------------- | ------------------------------------------------------------- |
| [Using the sounds](docs/using-the-sounds.md)   | Installing, playing, motion, updating, and every other export |
| [Designing a sound](docs/designing-a-sound.md) | How a sound is built, all 35 settings, presets and undo       |
| [The sounds](docs/sounds.md)                   | All 44, with their waveforms, names and uses                  |
| [Matching a site](docs/matching-a-site.md)     | What Tonette reads from a page and how it becomes sound       |
| [The sound checker](docs/sound-checker.md)     | What it listens for, its limits and how it fixes things       |
| [The toolbar](docs/toolbar.md)                 | A test package that adds sounds and a panel to your own app   |
| [Architecture](docs/architecture.md)           | How the code fits together, the routes and what's saved       |
| [Development](docs/development.md)             | Scripts, icons, adding a sound or a setting, and going public |

## Status

Tonette is an early version, and it isn't live yet.

- **The package isn't on the npm registry.** It installs from the address of your own copy of the site. A `localhost` address only works on your computer, while the server runs.
- **The toolbar is a test.** It works, but its options may change.
- **The icons are placeholders.** The real ones are [Central Icons](https://centralicons.com), which need a licence. See [Icons](docs/development.md#icons).
- **It isn't ready for public traffic.** [Before going public](docs/development.md#before-going-public) lists what's left.

## Built with

[Next.js](https://nextjs.org) 16, [React](https://react.dev) 19, [Tailwind CSS](https://tailwindcss.com) 4, [TypeScript](https://www.typescriptlang.org) and the [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API).
