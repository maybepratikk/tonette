# Architecture

[Tonette](../README.md) / Architecture

- [Overview](#overview)
- [Routes](#routes)
- [The engine](#the-engine)
- [How a set is made](#how-a-set-is-made)
- [Installing](#installing)
- [The playground](#the-playground)
- [What's saved](#whats-saved)
- [Project layout](#project-layout)

## Overview

This is for people who change the code. [How it works](how-it-works.md) says the same in plain words.

Tonette is a site and an npm package. The sounds are edited and played in the browser. The server only reads the design of other sites. There's no database and there are no accounts.

<p align="center">
  <img src="images/architecture.png" alt="In the browser, the panel and examples change the store, the store feeds the engine, and the checker measures what the engine plays. On the server, /design reads another site for the store. Your project gets the same engine from the package on npm." width="960">
</p>

## Routes

| Route              | What it does                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------- |
| `/`                | The sounds, the panel and how to install it                                              |
| `/docs`            | What most people need to use the package, with links to these guides                     |
| `/library`         | The library's sets and the panel's presets as files, to hear and download                |
| `/library/upright` | A page for each preset, and for each kind of sound, like `/library/notification-sounds`  |
| `/library/hear`    | A few presets side by side, for someone whose agent suggested them                       |
| `/mcp`             | The same library for agents, over MCP: suggests presets, and has all it takes to add one |
| `/playground`      | Ten things to play with, each with its own sounds and a panel for them                   |
| `/compare`         | Other ways to give an app its sounds, and when to pick one of those                      |
| `/faq`             | Short answers to what people ask                                                         |
| `/changelog`       | What's new in each version, from `CHANGELOG.md`                                          |
| `/colophon`        | Who and what made it                                                                     |
| `/design?url=`     | Returns a page's corners, timing, easing, spacing and lightness, as JSON                 |
| `/llms.txt`        | What this is, in plain text for language models                                          |

## The engine

`src/lib/engine.ts` is the synthesizer, and `src/lib/motion.ts` makes the movement. The site and the package both use them as they are.

Every function they export needs its return type written out, as the package's types are made from them.

## How a set is made

1. **Start** from the original sounds, a preset or a matched site. `match.ts` and `design.ts` give each sound the new character while keeping what makes it different.
2. **Tune it.** `tune` in `tune.ts` puts the notes on one scale, in the key of Tap, and the timing on one beat. The original sounds are the drafts in `sounds.ts` after this step.
3. **Move the set** with the five sliders. `applyMix` in `set.ts` moves each sound from where it is, within the limits in `limits.ts`.
4. **Apply the linked changes.** `applyLinks` in `family.ts` moves every sound by what was changed on one of them.
5. **Add what's different** about single sounds. `applyOwn` in `family.ts` applies each one's difference from the set, and then the settings it has detached.

Every change goes through `change()` in `store.ts`, with a label. That's what makes it possible to undo.

## Installing

`package/build.mjs` makes the npm package in `dist`. It has these parts:

| File           | What it is                                                               |
| -------------- | ------------------------------------------------------------------------ |
| `index.js`     | `<Sounds />`, `<SoundSettings />` and `play`, for React                  |
| `vue.js`       | The same for Vue, on top of `start`. Vue itself is the app's own         |
| `vanilla.js`   | The same without React, with `start` in place of `<Sounds />`            |
| `plain.js`     | That, for a page nothing builds: the address says if it's in development |
| `shared-*`     | What those have in common, and the maths for a whole set, when it's used |
| `panel.js`     | The panel. `<Sounds />` loads it in development, and production drops it |
| `own-react.js` | The React that the panel brings where an app has none                    |

The panel is made with React, and never brings one to an app that has it. `react.ts` holds the one it uses: `app-react.ts` lends it the app's, and `own-react.ts` the one that comes along. The build has the panel's files read React from there.

The build also puts together the types, the licences of what's inside the panel, and `package.json`. It stops if the README misses a sound or the changelog misses the version.

The site gives everyone the same line for their agent, and the same command. What's changed in its panel stays there. `toolbar/prompt.ts` writes the prompt people copy from the toolbar in their own app, and the package's README says how to put it in code.

An app says what's different in `changes`, in a few words: Glass, two semitones up, and Tap a little longer. The package works the sounds out from that with the panel's own maths. `whole.ts` has the part for the whole set, and only an app that changes it loads that. `toolbar/changes.ts` goes the other way, from what someone has in the panel to the shortest words that give exactly that.

> [!IMPORTANT]
> A project's `sounds` leave out every setting that has its default. So the `defaults` in `engine.ts` can never change, or sounds people already have would change with them. The original sounds can, in a new version of the package: `<Sounds />` alone plays whatever that version has.
>
> The same words in `changes` have to give the same sounds for good. `package/pinned.mjs` has the build stop when they don't.

## The playground

`src/lib/playground.ts` lists the ten examples and the sounds each one has: a sound of the package, and what's different about it. It also keeps what someone changed. An example's own changes never reach the site's set, or another example.

The scenes are in `src/components/playground`, a file each. They play a sound with `sound("cds", "open")`, in the same frame as what's seen. Most are drawn in SVG. The balls and the bricks are 3D: [three.js](https://threejs.org) is loaded on that page only, once one of them is near the screen.

To add one:

1. Add it to `examples` in `src/lib/playground.ts`, with two or three sounds that differ from the package's in a few settings. That's the line of code under it.
2. Make its scene. `useLoop` in `loop.ts` draws frames only while something moves and it's on screen, and `Spring` moves things so they can be caught halfway.
3. Add the scene to `SCENES` in `playground.tsx`.

## What's saved

`toolbar/newest.ts` asks npm for the newest version, for the panel's notice. Only one other thing asks anyone but the app's own server: the list of presets, for the sounds of one that's pointed at or chosen. `index.js` must never have either.

`helper/` is what the app's dev server runs, for **Update**. `next.ts`, `vite.ts` and `nuxt.ts` put it there, `answer.ts` decides who may ask for what, and `install.ts` runs the package manager. `toolbar/helper.ts` is the panel's side: it finds the helper by a value both of them fill in, waits for the server to start again, and loads the page. An app that updates still runs the old helper until then, so what the two say to each other has to stay the same.

In Vite it answers on the dev server itself. Next.js has no room for it, and Nuxt can answer a page before Vite does, so there `server.ts` gives it an address of its own on this computer, with a port that's the same for a project each time.

Only the app's own page may ask for something. `key.ts` makes a key for each project, kept in `node_modules/.cache/tonette`, and the address the page is given has it. Asking which version it is works without, as a page from before an update has an old address.

The same helper does **Save**. `toolbar/save.ts` works out what `changes` have to be and which elements need a `data-sound`, with the file and line of each. `save.ts` finds where the sounds start, checks that the code has what the page plays, and puts in only what differs, with `code.ts` to read and edit and `find.ts` to follow imports. The panel then takes that as the code's own (`savedAs` and `adopt` in `src/lib/store.ts`), so undo still goes back through a save. If a file can't be read, `why` is `"broken"` with its name, and `wrote` says whether anything was written at all, so the panel never says Saved when nothing was. Its parser is Babel's, in a file of its own that's only loaded for the first save.

Vue only says which file an element is from, and Save has to know which of several buttons it is. So `lines.ts` adds a step to Vue's compiler, through the options of its Vite plugin, during development only. It puts the file, line, column and an id of the code on each element, as `data-tonette-at`. A component has the same in its props under a `Symbol`, as Vue warns about attributes that it can't hand on. What's rendered on a server has it on the elements only.

`template.ts` reads a template with the `vue/compiler-sfc` that the app has itself, so none is in the package. Its places count from the start of the `.vue` file, so `code.ts` edits it like any other. `vue.ts` knows where `<Sounds>` has its `changes`, and whether a component hands on what's written on it.

The panel's list of presets is `src/components/preset-row.tsx`, on the site and in the toolbar. Of those in the library it only has the names (`library-list.json`), and `src/lib/panel-presets.ts` makes one into sounds that play from the library's address. It's told apart from an app's own preset by that address. On Save, `helper/bring.ts` puts the files and the lines for them in the app first, all of it or nothing, with what `helper/add.ts` does for the command. Then `arrived` in `toolbar/changes.ts` has the panel, and its undo, go by the app's own files.

`helper/cli.ts` is `npx tonette add`, which puts [a preset from the library](using-the-sounds.md#a-preset-from-the-library) in an app. [Development](development.md#the-command) has more about it. What plays its files, `src/lib/file-sound.ts` and what goes with it, is only loaded in an app that has a preset.

`package/settings.ts` is the switch and the volume slider that apps can show the people who use them. `<SoundSettings />`, for React and for Vue, and `soundSettings` are all made from it.

`toolbar/missing.tsx` finds what has no fitting sound yet. It goes by words, so it only lists what's easy to read, and forgets what someone says is only a press.

Everything is kept in the browser, in `localStorage`:

| Key                  | What it holds                                                                           |
| -------------------- | --------------------------------------------------------------------------------------- |
| `ui-sounds`          | The preset or match, the five sliders, your linked changes, what differs or is detached |
| `ui-sounds-history`  | The last 100 steps, for undo and redo                                                   |
| `tonette-playground` | What was changed in the playground                                                      |
| `tonette-muted`      | That the page is muted                                                                  |
| `tonette-volume`     | How loud it is, while that's less than full                                             |
| `tonette-downloads`  | How far the number of downloads had counted                                             |

`sessionStorage` has one more, `tonette-note`: that "Try it out" was shown, so it comes once in every session.

The first two keys use the name the project had at first, so what people saved then still loads. `saved.ts` also reads older versions of what's saved. From before the sounds were linked, the set gets its scale and beat, and every setting someone changed on a single sound keeps its value, detached.

## Project layout

```text
docs/                        these guides, and their pictures in images/
package/                     what's published on npm: its entries, README and build
toolbar/                     what listens to an app, and the panel in it
helper/                      what an app's dev server runs, for Update and Save
library/                     what makes the sounds to download, a file per set
public/library/              those sounds, as MP3
src/
  app/
    page.tsx                 the site
    icon.svg, favicon.ico    the logo in the tab, with apple-icon.png for phones
    opengraph-image.png      the picture when someone shares a link to any page
    robots.ts, sitemap.ts    what search engines may read, and where it is
    playground/              the playground
    library/                 the sounds to download
    mcp/route.ts             the same for coding agents
    docs/, faq/, compare/    the pages for people who use the package, or might
    changelog/, colophon/    what's new, and who made it
    not-found.tsx            the 404 page
    llms.txt/route.ts        what this is, for language models
    design/route.ts          reads the design of a site
  components/                the panel, the sliders and the page's sections
    examples/                the live examples, a file per group
    playground/              the playground: its scenes, panel and 3D
    library/                 the library: its search, cards, what they show and the address for agents
    not-found/               the 404 page's blocks, and how they fall
    previews/                the colophon's pictures of sites, and how they sway
  lib/
    engine.ts                the synthesizer
    motion.ts                the movement that goes with a sound
    controls.ts              every setting: its group, range and words
    sounds.ts                the drafts, the original sounds and the presets
    examples.ts              the examples' titles and words
    playground.ts            the playground's examples, their sounds and changes
    library.ts               the library's sets and moments, from library.json
    panel-presets.ts         the library's presets in the panel, from library-list.json
    library-player.ts        plays its files
    library-mcp.ts           what an agent can ask it, and the answers
    library-search.ts        finds a sound by what someone says, with library-words.ts
    library-suggest.ts       which presets suit an app, by library-ideas.ts
    library-view.ts          the player that a chat with an agent shows
    library-code.ts          the player that comes with the files
    origin.ts                the address someone asked at, for the links in an answer
    store.ts                 the sounds being edited, and their history
    saved.ts                 what the browser keeps, and older versions of it
    set.ts                   the sliders for all sounds, and differences from the set
    family.ts                links the sounds, detaches settings and links them again
    tune.ts                  puts a set on one scale and one beat
    ranges.ts                the slider ranges that tuning needs
    struck/                  the preset that works out what's really struck
    match.ts                 gives every sound a preset's character
    limits.ts                how loud and long each sound can be
    check.ts                 finds problems in the set, and fixes them
    render.ts                draws the waveform and makes the WAV file
    design.ts                makes sounds from a design
    read-site.ts             fetches a site, safely
    read-design.ts           finds a design in a page, CSS or tokens
    read-page.ts             works out the CSS for a page's buttons
    css.ts                   reads CSS rules and their values
    parts.ts                 what someone picked on the page, and its sound
    changes.ts               what an app's code says is different, and the sounds from it
    whole.ts                 the same for the whole set
    site.ts                  the name, the tab's title, the description, and the package's name and version
    site-url.ts              the site's address
```

---

Next: [Development](development.md)
