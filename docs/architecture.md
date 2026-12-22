# Architecture

[Tonette](../README.md) / Architecture

- [Overview](#overview)
- [Routes](#routes)
- [The engine](#the-engine)
- [How a set is made](#how-a-set-is-made)
- [Installing](#installing)
- [What's saved](#whats-saved)
- [Project layout](#project-layout)

## Overview

Tonette is one page and two routes. The sounds are edited and played in the browser. The server only builds packages and reads the design of other sites. There's no database and there are no accounts.

<p align="center">
  <img src="images/architecture.png" alt="In the browser, the panel and examples change the store, the store feeds the engine, and the checker measures what the engine plays. On the server, /design reads another site for the store, and /p builds the package your project installs from the store's edits." width="960">
</p>

## Routes

| Route            | What it does                                                                  |
| ---------------- | ----------------------------------------------------------------------------- |
| `/`              | The whole site                                                                |
| `/p/<edits>.tgz` | Builds an npm package from the edits in its address. 404 if they aren't valid |
| `/design?url=`   | Returns a page's corners, timing, easing, spacing and lightness, as JSON      |

## The engine

`src/lib/engine.ts` is the synthesizer, and `src/lib/motion.ts` makes the movement. Both are used by the site and copied into every package as they are. `loaders/engine-source.mjs` turns them into text, JavaScript and type declarations when the site is built.

That puts two rules on them. They can't import anything they don't bring along, and every function they export needs its return type written out, or the build stops with an error.

## How a set is made

1. **Start** from the original sounds, a preset or a matched site. `match.ts` and `design.ts` give each sound the new character while keeping what makes it different.
2. **Tune it.** `tune` in `tune.ts` puts the notes on one scale, in the key of Tap, and the timing on one beat. The original sounds are the drafts in `sounds.ts` after this step.
3. **Move the set** with the five sliders. `applyMix` in `set.ts` moves each sound from where it is, within the limits in `limits.ts`.
4. **Apply the linked changes.** `applyLinks` in `family.ts` moves every sound by what was changed on one of them.
5. **Add what's different** about single sounds. `applyOwn` in `family.ts` applies each one's difference from the set, and then the settings it has detached.

Every change goes through `change()` in `store.ts`, with a label. That's what makes it possible to undo.

## Installing

`link.ts` writes the difference between your sounds and the originals into an address, and reads it back. It accepts nothing but known settings within their range, because those values end up in code that people run.

`package.ts` builds the files and puts them in a `.tgz`. The same address always gives the same bytes: the dates in it are fixed, and it's stored without compression, as that can differ between versions of Node.js.

> [!IMPORTANT]
> Lockfiles keep a checksum of the package. Once the site is public, a change to the engine, the original sounds or the package's files changes what existing addresses give. Clean installs with an older lockfile would then fail. Before such a change, give the route a version, like `/p/2/…`, and keep the old one.

## What's saved

Everything is kept in the browser's `localStorage`:

| Key                 | What it holds                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `ui-sounds`         | The preset or match, the five sliders, your linked changes, what differs or is detached, and your package manager |
| `ui-sounds-history` | The last 100 steps, for undo and redo                                                                             |

The keys use the name the project had at first, so what people saved then still loads. `saved.ts` also reads older versions of what's saved. From before the sounds were linked, the set gets its scale and beat, and every setting someone changed on a single sound keeps its value, detached.

## Project layout

```text
docs/                        these guides and their pictures
loaders/engine-source.mjs    the engine as text, JavaScript and types
scripts/                     switches the icons to Central Icons
toolbar/                     the toolbar package and its build
src/
  app/
    page.tsx                 the site
    p/[file]/route.ts        serves the packages
    design/route.ts          reads the design of a site
  components/                the panel, the sliders and the page's sections
    examples/                the live examples, a file per group
  lib/
    engine.ts                the synthesizer
    motion.ts                the movement that goes with a sound
    controls.ts              every setting: its group, range and words
    sounds.ts                the drafts, the original sounds and the presets
    examples.ts              the examples' titles and words
    store.ts                 the sounds being edited, and their history
    saved.ts                 what the browser keeps, and older versions of it
    set.ts                   the sliders for all sounds, and differences from the set
    family.ts                links the sounds, detaches settings and links them again
    tune.ts                  puts a set on one scale and one beat
    ranges.ts                the slider ranges that tuning needs
    match.ts                 gives every sound a preset's character
    limits.ts                how loud and long each sound can be
    check.ts                 finds problems in the set, and fixes them
    render.ts                draws the waveform and makes the WAV file
    design.ts                makes sounds from a design
    read-site.ts             fetches a site, safely
    read-design.ts           finds a design in a page, CSS or tokens
    read-page.ts             works out the CSS for a page's buttons
    css.ts                   reads CSS rules and their values
    link.ts                  edits to and from an address
    package.ts               builds the npm package
    install.ts               the install commands
    export.ts                the TypeScript file and the console snippet
    site.ts                  the project's name, and the package's
```

---

Next: [Development](development.md)
