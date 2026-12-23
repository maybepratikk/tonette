<p align="center">
  <img src="docs/images/hero.png" alt="Tonette in big white melted letters, with bright stickers of things you press around it: a switch, a like button, a tick box, a play button, a cursor, a Pitch slider and a badge." width="960">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#make-them-yours">Make them yours</a> ·
  <a href="#documentation">Documentation</a> ·
  <a href="#status">Status</a>
</p>

[Tonette](https://tonette.maybepratik.com) gives a React app its interface sounds. Install one package, and buttons, switches and menus have theirs. Then tune them in your own app, with a panel on localhost. The site lets you hear them all, and try the panel first.

There are no audio files. Every sound is made by code as it plays, so the 44 sounds and what plays them add about 11 KB zipped to your app.

<p align="center">
  <img src="docs/images/demo.gif" alt="Opening the panel, picking the Bubble preset, raising the pitch of every sound, playing one, then copying the line that installs it." width="960">
</p>

## What you can do

- **Change every sound at once.** Pick one of eight presets, or move five sliders: pitch, length, loudness, brightness and room. Each sound follows in its own way, so it keeps what makes it different.
- **Change one sound in detail.** Each has 35 settings, from its wave and pitch to its filter, echo and room.
- **Match your site.** Paste a link. Tonette reads the page's corners, timing, easing, spacing and lightness, and makes sounds to suit.
- **Check the set.** The sound checker listens to all 44 and finds what's too loud, too long, too quiet, too sharp or too alike. It can fix them too.
- **Go back and forth.** Every change can be undone, up to 100 steps, even after a reload.
- **Put them in your app.** Give your coding agent one line, or run `npm install tonette` and add `<Sounds />`.
- **Tune them there.** The package brings the panel along, on localhost only. What you change on the site is for trying it out, and stays in your browser.

Or go to the [playground](https://tonette.maybepratik.com/playground), where CDs, bricks, a safe and seven more things have sounds of their own to change.

## Quick start

Give this to your coding agent, in your own project:

```text
Install tonette and set it up in my app: npm install tonette
```

Or do it by hand. Install the package:

```bash
npm install tonette
```

Then add one line, once, to your layout:

```tsx
import { Sounds } from "tonette";

<Sounds />;
```

It needs React 18 or later. [Using the sounds](docs/using-the-sounds.md) covers the rest, also without React.

## Make them yours

Start your app and press something. The toolbar at the bottom right shows the sound it made. Open it to pick a preset or move a slider. With **Select** you click something in your app and choose its sound. **Copy prompt** then gives you a few lines for your coding agent, to put your changes in your code. [The toolbar](docs/toolbar.md) has the details.

## How it works

<p align="center">
  <img src="docs/images/install.png" alt="Install it, with your agent or in two lines. Use your app, where what you press has a sound. Tune it there, with the toolbar on localhost." width="960">
</p>

The package has 44 sounds, the code that plays them and the toolbar. The site uses the same code, so it sounds the same there. Sounds you change are a few plain words in your own code. There are no accounts, and your app needs nothing from this site.

## Run the site

You need [Node.js](https://nodejs.org) 22.13 or later, [pnpm](https://pnpm.io) 11 and a [Central Icons](https://centralicons.com) licence key, set as `CENTRAL_LICENSE_KEY` when you install.

```bash
git clone https://github.com/maybepratikk/tonette.git
cd tonette
pnpm install
pnpm dev
```

Open [localhost:3000](http://localhost:3000).

## Documentation

| Guide                                          | What's in it                                                  |
| ---------------------------------------------- | ------------------------------------------------------------- |
| [Using the sounds](docs/using-the-sounds.md)   | Installing, playing, motion, changing a sound, and WAV files  |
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
