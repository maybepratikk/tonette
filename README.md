<p align="center">
  <img src="docs/images/hero.png" alt="Tonette. Design UI sound effects for your website or app." width="960">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#use-the-sounds">Use the sounds</a> ·
  <a href="#documentation">Documentation</a> ·
  <a href="#status">Status</a>
</p>

[Tonette](https://tonette.maybepratik.com) is a website for designing interface sounds. Drag a slider, hear the change on a live example, then paste one prompt to your coding agent to put the whole set in your app.

There are no audio files. Every sound is made by code as it plays, so the 44 sounds and what plays them come to about 6 KB zipped.

<p align="center">
  <img src="docs/images/demo.gif" alt="Opening the panel, picking the Bubble preset, raising the pitch of every sound, pressing a button to edit its sound, then copying the prompt." width="960">
</p>

## What you can do

- **Change every sound at once.** Pick one of eight presets, or move five sliders: pitch, length, loudness, brightness and room. Each sound follows in its own way, so it keeps what makes it different.
- **Change one sound in detail.** Each has 35 settings, from its wave and pitch to its filter, echo and room.
- **Match your site.** Paste a link. Tonette reads the page's corners, timing, easing, spacing and lightness, and makes sounds to suit.
- **Check the set.** The sound checker listens to all 44 and finds what's too loud, too long, too quiet, too sharp or too alike. It can fix them too.
- **Go back and forth.** Every change can be undone, up to 100 steps, even after a reload.
- **Put it in your app.** Copy a prompt for your coding agent, or install it by hand. You can also save the sounds as TypeScript, a console snippet or WAV files.
- **Keep tuning them there.** The package brings a panel that shows on localhost only.

## Quick start

Design at [tonette.maybepratik.com](https://tonette.maybepratik.com). There's nothing to install or sign up for.

To run the site on your own computer, you need [Node.js](https://nodejs.org) 20.9 or later, [pnpm](https://pnpm.io) 11 and a [Central Icons](https://centralicons.com) licence key, set as `CENTRAL_LICENSE_KEY` when you install.

```bash
git clone https://github.com/maybepratikk/tonette.git
cd tonette
pnpm install
pnpm dev
```

Open [localhost:3000](http://localhost:3000) and press **Edit** at the top right. Pick a preset or drag a slider, and the whole page plays your sounds: the examples, and its own buttons, links and fields.

## Use the sounds

Press **Copy prompt** in the panel and paste it to your coding agent, in your own project. The prompt holds your sounds and asks the agent to:

1. install the package `tonette`
2. save your 44 sounds in a file
3. add `<Sounds />` to your layout, which gives buttons, switches, menus and the like their sounds
4. suggest a few places where other sounds fit, like a finished save, and wait for you to choose

Copy it again after you change something, and the same steps update what's there.

By hand, it's one command, a file you download from the site and one line:

```bash
npm install tonette
```

```tsx
import { Sounds } from "tonette";
import { sounds } from "./sounds";

<Sounds sounds={sounds} />;
```

[Using the sounds](docs/using-the-sounds.md) covers the rest, also without React.

## How it works

<p align="center">
  <img src="docs/images/install.png" alt="Your sounds go into a prompt or a file. The package plays them in your project, and its panel lets you change them there." width="960">
</p>

Your sounds are plain settings in a file of your own. The package has the code that plays them, which is the same code this site uses, so what you hear is what you get. Nothing is stored here, and there are no accounts. Once it's installed, your app needs nothing from this site.

## Documentation

| Guide                                          | What's in it                                                  |
| ---------------------------------------------- | ------------------------------------------------------------- |
| [Using the sounds](docs/using-the-sounds.md)   | Installing, playing, motion, updating, and every other export |
| [Designing a sound](docs/designing-a-sound.md) | How a sound is built, all 35 settings, presets and undo       |
| [The sounds](docs/sounds.md)                   | All 44, with their waveforms, names and uses                  |
| [Matching a site](docs/matching-a-site.md)     | What Tonette reads from a page and how it becomes sound       |
| [The sound checker](docs/sound-checker.md)     | What it listens for, its limits and how it fixes things       |
| [The toolbar](docs/toolbar.md)                 | What sounds by itself in your app, and the panel to change it |
| [Architecture](docs/architecture.md)           | How the code fits together, the routes and what's saved       |
| [Development](docs/development.md)             | Scripts, icons, adding a sound or a setting, and going public |

## Status

Tonette is an early version. It's live at [tonette.maybepratik.com](https://tonette.maybepratik.com), the package is [on npm](https://www.npmjs.com/package/tonette), and the [changelog](CHANGELOG.md) says what's new.

Running the site yourself takes a licence for its icons. They're [Central Icons](https://centralicons.com), which check for a key as they install. The npm package doesn't need one. See [Icons](docs/development.md#icons).

## Credits

Designed in [Paper](https://paper.design). Built with [Next.js](https://nextjs.org) 16, [React](https://react.dev) 19, [Tailwind CSS](https://tailwindcss.com) 4, [TypeScript](https://www.typescriptlang.org) and the [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API). The [colophon](https://tonette.maybepratik.com/colophon) names the typefaces, the icons and the sound research.

## Licence

[MIT](LICENSE). The fonts and the icons have licences of their own.
