# Development

[Tonette](../README.md) / Development

- [Set up](#set-up)
- [Scripts](#scripts)
- [Icons](#icons)
- [Leaving comments](#leaving-comments)
- [Add a setting](#add-a-setting)
- [Add a sound](#add-a-sound)
- [Add a framework](#add-a-framework)
- [What's pinned](#whats-pinned)
- [Change the engine or the originals](#change-the-engine-or-the-originals)
- [Try it in an app](#try-it-in-an-app)
- [Publish the package](#publish-the-package)
- [Design rules](#design-rules)
- [Before going public](#before-going-public)

## Set up

You need [Node.js](https://nodejs.org) 22.13 or later, [pnpm](https://pnpm.io) 11 and a licence key for the [icons](#icons).

```bash
pnpm install
pnpm dev
```

The site is at [localhost:3000](http://localhost:3000). Once it's installed, it needs no environment variables and no other services.

## Scripts

| Script               | What it does                                   |
| -------------------- | ---------------------------------------------- |
| `pnpm dev`           | Starts the development server                  |
| `pnpm build`         | Builds the site for production                 |
| `pnpm start`         | Serves that build                              |
| `pnpm typecheck`     | Checks the types                               |
| `pnpm lint`          | Runs ESLint, with a few rules from `AGENTS.md` |
| `pnpm format`        | Formats every file with Prettier               |
| `pnpm format:check`  | Says what isn't formatted, and changes nothing |
| `pnpm test`          | Runs the tests                                 |
| `pnpm build:package` | Builds the npm package in `dist`               |
| `pnpm build:library` | Makes the library's sounds, and checks them    |

Before you push, run `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check` and `pnpm build`.

For every pull request and every push to `main`, GitHub runs `test`, `lint`, `format:check` and `build:package` (`.github/workflows/checks.yml`). It leaves out `typecheck` and `build`, as those use the [icons](#icons), and a pull request from a fork has no licence key. So those two are only checked where someone runs them. `build:package` does check the types of all that goes into the package, with the panel's own icons, so what the package says about itself can't go wrong unseen.

## Icons

Every icon on the site is from [Central Icons](https://centralicons.com), and comes through `src/components/icons.ts`. To use another one, add its name to that list.

The package checks for a licence key as it installs, on every machine, including the one that builds the site:

```bash
read -rs CENTRAL_LICENSE_KEY; export CENTRAL_LICENSE_KEY
pnpm install
```

Paste the key after the first line. It isn't shown, and doesn't end up in your shell's history. Keep it out of the repository.

Central Icons are drawn through a mask, so a `fill` does nothing. For one that fills, like the heart and the stars, pass `mode="raw"`.

The panel in the npm package has icons of its own, in `toolbar/icons.tsx`, as the people who install it have no licence.

## Leaving comments

In development, [Agentation](https://agentation.com) sits at the bottom left. Open it, click anything on the page and write a comment. Production builds leave it out.

## Add a setting

1. Add it to `Sound` and `defaults` in `src/lib/sound/engine.ts`.
2. Use it in `schedule`, in the same file.
3. Describe it in `src/lib/sound/controls.ts`: its group, range, unit and what it does.

Its default has to leave a sound as it is without the setting, and every sound and preset there is has to keep that default, or `pnpm build:package` stops. The panel, the reference on the site and the package pick it up from there. Add it to [Designing a sound](designing-a-sound.md#every-setting) as well.

## Add a sound

1. Add it to `drafts` in `src/lib/sound/sounds.ts`. `pnpm typecheck` then names each place that has to know it, which are the next two.
2. Say what it means: how often it plays, and which file it is in a preset of the library, in `src/lib/sound/traits.ts`, and its name, its group and what it's for in `src/lib/sound/about.ts`. The limits, the checker, the menus, the panel and `llms.txt` go by those. If it can be mixed up with one that means the opposite, add the two to `opposites` there. If a word on a button gives it away, add that to `MEANS` in `toolbar/suggest.ts`. If it goes well with some kind of thing, like a switch or a field, put it in that one's short list there, in `SUITS`.
3. Say what happens when something real plays it, in `jobs` in `src/lib/sound/struck/jobs.ts`.
4. Give it an example in `src/lib/site/examples.ts`, and build that in `src/components/home/examples/`. Add it to the table in `package/README.md`, too.
5. Run the sound checker on the site. The originals should have nothing to fix.
6. Run `pnpm test`. The site counts its sounds, and this names each line in the guides where the number is now wrong.

Give the new sound its own `pitch`, `clickTone`, `clickLength` and `cutoff`, even where they can't be heard yet. That's what keeps it different from the rest when a preset turns those parts up.

## Add an option

For `<Sounds />` and `start`, or something else an app can use.

1. Add it to `Options` or `StartOptions` in `package/types/vanilla.ts`, with a comment for the people who use it. `pnpm typecheck` then names each place in `package/` that has to hand it on. What `listen` or `give` does with it is up to you: nothing can tell that it's left unused there.
2. Say what it does in `package/README.md`.

Something new to import, like `tonette/vue`, is a row in `package/build/entries.mjs`. The build then asks for its types, in `package/types/` under the same name, and for a line in `check.ts` there that compares them with its code.

## Add a framework

An app with any framework can play sounds. These are for what's beside that, and each works without the others.

- **The panel** asks where an element was made. That's a file in `toolbar/frameworks/` in the way of `Framework` (`framework.ts` there), and its name in the list in `toolbar/origin.ts`. Return `undefined` for an element that isn't the framework's, and leave out what it doesn't say. Without one, the panel goes by attributes and by what looks alike.
- **The command** goes by what an app installs. That's one more `if` in `madeWith` in `helper/turn-on.ts`, with all there is to know: the folder it serves, where the line goes, and the config that the helper goes in. Nothing else there asks which framework it is, but give it a test in `helper/add.test.mjs`.
- **Save** reads and writes markup, in the way of `helper/markup.ts`, and `helper/places.ts` picks who reads a file.

The tests of the panel run on pages recorded from real apps, in `toolbar/recorded/`. To record one, run a small app with a dev server and paste `record.mjs` from there in the browser's console, without its `export`. Then `copy(record({ made: "Vue 3.5.48" }))` has all of it. Record it again for a version that says things differently, and keep the old one for as long as that version works.

## What's pinned

The same `changes` in an app have to give the same sounds after an update, so `pnpm build:package` compares them with what they were (`package/pins/pinned.mjs`), and stops if one differs or is gone. A new sound, preset or setting is fine. Until it's pinned it can still change, and the build ends with its name so that it isn't forgotten.

`node package/pins/pin.mjs` pins what's new, as part of [publishing](#publish-the-package). It adds lines to `package/pins/pinned-since.jsonl` and never changes what's pinned already. Don't edit that file, `pinned.txt` or `pinned.json.gz` by hand.

## Change the library

The sounds people download at `/library` are files, made on your computer by code: the same code always makes the same files. [How they're made](library-sounds.md) says what's behind them. A set is one file in `library/sets/`. The panel's nine presets are played by the package's engine instead, and `library/presets.mjs` says which of its 44 sounds each moment gets, and the room they're in.

1. At the top of a set is what it's made of, and under it a recipe for each of 45 moments. All 90 are in `library/moments.mjs`, with all that's said about each: how often it plays, so how loud and long it may be, when it plays, and the package's sound it goes with.
2. Run `node library/make.mjs`, or `node library/make.mjs paper` for one set, once you've made all of them on your computer. It needs `ffmpeg`, and writes an MP3 of each to `public/library/`, `src/lib/library/library.json` for the page, and two short lists: `library-list.json` for the panel, and `library-sounds.json` for apps with a preset. If only the package's sound that something goes with has changed, `node library/list.mjs` is enough. The WAVs they're made from are in `library/out/`, to listen to.
3. After a change to the engine or a preset, first run `node library/play.mjs`. It has Chrome play the presets (`CHROME` is where it is, if not in the usual place) and keeps that in `library/played/`.
4. `node library/check.mjs` names what's too loud, too long, lost on a phone's speaker or in mono, or too much like another. For a preset it only checks how it was finished, as it has to sound as it does in the panel. It should find nothing. Then listen, as it can't tell you whether a sound is any good.

What a preset is like and which apps it goes with is in `library/characters.mjs`, in the words that people and agents choose from. It's what suggestions go by, so keep the most fitting word first, and give no two presets the same ones.

### Add a moment

1. Add it to `library/moments.mjs`, in its group. `pnpm typecheck` names what's left out, and that the search has no words for it yet: those go in `src/lib/library/library-words.ts`.
2. Give it a recipe. In `library/shared-sounds.mjs` it's once for all the sets made by code, and in each `library/recorded/*/index.mjs` for that preset. `plays` in `library/presets.mjs` has what the panel's presets play.
3. Run `node library/play.mjs` and `node library/make.mjs` with its id, then `node library/check.mjs`.
4. Put it in a card, in `src/components/library/cards.ts`, with something real that uses it.
5. Run `pnpm test`. It names what isn't in a card, has no recipe in the panel's presets, or hasn't been made again, and each number in the guides that's now wrong.

### What people download

`node library/pack.mjs` makes the zips, in a second, and `pnpm build` always does it first, so they aren't in the repository. There's one for every preset, one for the real things, and one with all of it. Each has both the MP3 files and the code that plays them, so there's nothing to choose. `src/lib/library/library-packs.json` has their sizes, which the page shows.

- The code is one file, `tonette.js`, with its types. It's put together from the package's own parts by `node library/code/build.mjs`, into `src/lib/library/library-code.json`: the care for iPhones from the engine, and what listens to buttons and menus from `runtime/listen.ts`. `library/code/sounds.ts` stands in for what makes the sounds, and plays files instead. Run it after changing any of those. A test says so if you forget.
- `library/guide.mjs` has how to use it, for each kind of app. The downloads and the MCP link both say it from there, so it's changed once.
- `README.md` in a download is for people, and `SKILL.md` for agents. With its first lines, the folder also works as a Claude skill.
- `/library/{preset}/tonette.js?only=click,success` is the same player for just those sounds, for an agent to fetch.

### The command

`npx tonette add` is in `helper/`: `cli.ts` reads what was typed, `library.ts` gets the preset, `plan.ts` looks at the app, and `turn-on.ts` puts the line in. It has all the files before it writes any, and where it isn't certain it says which lines to add. It reads `/library/presets.json`, `/library/{preset}/preset.json` and the MP3s, so those addresses can't change.

To try it with sounds that aren't on the site yet, have it ask your own:

```bash
TONETTE_LIBRARY=http://localhost:3000 npx tonette add upright
```

### Pages for search

Each preset has a page, and so does each kind of sound that people look for by name, like notifications. All are made by `src/app/library/[set]/page.tsx`.

- What a preset's page says is in `src/lib/library/preset-stories.ts`. Write it from the recipes, with nothing in it that can't be heard.
- The kinds are in `src/lib/library/sound-kinds.ts`, each with three questions of its own. Count the numbers in an answer from the library, as the others do, and measure what you claim: `library/out/heard.json` has how loud, long and bright each sound is.
- Only add a kind if there's something to say about it that no other page says. A test holds them against each other.

### The search

`src/lib/library/library-search.ts` reads what someone typed, on the library's page and in `find_sounds`. It runs where it's asked, in a few milliseconds, with no model and no request. The page loads it by itself, a moment after the rest.

- The words are in `src/lib/library/library-words.ts`, for each sound: first what it is or what sets it off, any of which finds it alone, then what only helps to choose. One form of a word is enough. Endings (`library-stem.ts`), typing mistakes and words written together or apart are taken care of.
- “Didn't save” is an error though it has “save” in it, “without deleting” deletes nothing, and “my friend sent me a message” is one that comes in.
- What's about an app or a style goes to `library-suggest.ts` for presets. `knownAs` in `library-ideas.ts` has what people ask for that a preset's own line doesn't say, like a guitar for Nylon.
- When someone can't find a sound, add their words to its list, and the search to the test in `src/lib/library/library.test.mjs`. Don't add a rule for a single search.

### The MCP link

`/mcp` has four tools, in `src/lib/library/library-mcp.ts`: `suggest_presets`, `add_sounds`, `find_sounds` and `list_presets`. How it goes is that an agent describes the app, a person listens and picks, and one call has the rest.

- `src/lib/library/library-suggest.ts` picks the presets, from what's asked for and `library/characters.mjs`. One of the four is always unlike the others. `src/lib/library/library-ideas.ts` has which sounds each kind of app has a use for, what's easy to miss there, and the words people use.
- Apps that can show it, such as Claude, get a small player in the chat (`src/lib/library/library-view.ts`). A terminal can't, so there's a link to `/library/hear` too.
- It has no limits and no accounts, and it answers in a few milliseconds from what's in memory. Keep it that way: nothing in it may fetch or render.

### The shared half

Half of the 90 moments don't have a recipe in every set: assistants, calls, payments, moving things about, finding, files, codes, media and what others do. Their gestures are shared, in `library/shared-sounds.mjs`: paid is two notes that rise and ring, declined two low ones that stop, zoom in goes up and zoom out comes down. What each set brings is its `hands`, at the end of its file: twelve `notes` from low to high, and how it plays one (`note`), touches something (`tap`), sets it down (`land`) and moves it (`move`). Where a set has something better of its own, like the camera's shutter or the tape deck's keys, that goes in `own`, by the moment's id, and is played instead.

The panel's presets get theirs from the engine: `plays`, in `library/presets.mjs`, says which of its sounds, at which pitch and when. After changing those, run `node library/play.mjs` with the ids, then `make.mjs`. Both take ids of moments, and `make.mjs` of sets too: `node library/make.mjs paper shutter`.

### The real things

24 cards of real things, with 55 sounds: a safe, a typewriter, a drawer, a deck of cards. They're the same in every preset, as a drawer sounds like a drawer, and they go with any of them. Each has a few takes, which take turns, so it's never quite the same twice.

To add a card or change one:

1. A sound is a recipe in `library/things/sounds.mjs`: which pieces of which recordings, when, and how loud. `use` stands under the card's name whenever that sound was the last one played, so it has to make sense by itself. `when` is the same for agents, and `sound` is the package's sound it goes with. No name may be one of the 90 moments, as they share a folder in people's apps.
2. Run `node library/things/make.mjs`, with ids for only those. `SAY=1` before it says how long and how loud each came out.
3. Its card is in `src/components/library/thing-cards.ts`, and what's in it in `src/components/library/demos/things/`. It has to fit in 224 pixels, as that's all there is on a phone.
4. Listen. Nothing here can tell you whether it's any good.

The cards show how an interface would use the sound, with the same rows, pills and buttons as the others, and never a drawing of the thing.

### A preset made from recordings

Upright, Typewriter, Lounge, Café, Baroque, Watchmaker, Teahouse, Storybook, Workshop and Carnival are in `library/recorded/`. Each is a place with a few real things in it, and all 90 moments come from those. What really sounds there, in which order, and which notes belong to it is in [the research on presets](research/presets.md).

- `pieces.mjs` says what's cut from which recording, and `index.mjs` has a recipe for each moment: a list of layers, each a piece, when it starts, how loud it is and what's done to it. `compose.mjs` plays them.
- The 30 moments that are heard most, `again` in `library/moments.mjs`, have three takes: `click.mp3`, `click-2.mp3` and `click-3.mp3`. A recipe gets the number of the take as `i`, to pick another recording or press a little differently. The page plays them in turn.
- They're dry and close. A touch is something being touched, and only what's rare or matters gets notes.
- Keep to what belongs to the place. Workshop, Typewriter and Café hardly have a melody, as nothing there plays one: done is a bell, a till or a last blow.

After a change:

1. `node library/bank/cut.mjs --of upright`, if a piece changed. It needs the recordings.
2. `node library/make.mjs upright`, then `node library/check.mjs`. Every take is held against the takes of every other preset, too.
3. Listen to it next to two others. If you can't tell which one it is from five sounds, it isn't done.

The ids of the sets and the moments are in people's code and addresses, so they never change.

## Change the engine or the originals

- **Check the limits.** They were measured on the original sounds. After a change, the originals should still have nothing to fix, and Fix all should leave nothing on every preset.
- **Compare the estimate.** `outline` in `limits.ts` guesses how loud and long a sound is, as rendering all 44 on every move of a slider would be too slow. It was fitted to what `check.ts` measures.
- **Never change `defaults`.** People's sounds [leave them out](architecture.md#installing).

## Try it in an app

Build the package, put it in one file and install that:

```bash
pnpm build:package
cd dist && npm pack
npm install /path/to/tonette/dist/tonette-0.1.1.tgz
```

Run the last one in the app. After another build, package managers may keep the old copy, as the version is the same. Remove `tonette` from the app and install it again.

## Publish the package

1. Raise `packageVersion` in `src/lib/site/site.ts` and say what's new in `CHANGELOG.md`, with the date. The site's changelog page is made from it.
2. Change **What's new** and **Project status** in the README to match: they say which version is on npm, and what was tested.
3. Run `pnpm build:package`. It prints the folder it made, and what's [not pinned yet](#whats-pinned). If there's any, run `node package/pins/pin.mjs` and commit `package/pins/pinned-since.jsonl`.
4. In that folder, run `npm publish --dry-run` and read the list of files.
5. Run `npm publish` there.
6. Push. The site then shows the new version, which it takes from the changelog.
7. Make a release on GitHub, tagged `v` and the version, with what the changelog says.

You need to be signed in with `npm login`. A version that's published can't be changed, only followed by a new one. The picture in its README comes from this repository on GitHub, so it only shows once that's public.

The site's install section is about the version on npm. So publish first, and put what needs the new version on the site after. The command for a preset needs both: it's in the package, and gets its files from the site.

## Design rules

The site is dark, quiet and flat.

- Colours come from the tokens in `src/app/globals.css`. There are no hex values in components.
- Controls are full pills with a faint ring just inside the edge. There are no shadows, gradients or shine.
- Focus is a soft halo, never a solid line.
- Movement stays under 300 ms and only uses opacity and transforms, apart from the panel as it opens. Reduced motion is respected everywhere.
- Text is [Allo](https://www.npmjs.com/package/allo-font), and code is Geist Mono.

`AGENTS.md` and the ones it lists, beside the code, have the full list, with the reasons behind the parts that are easy to break.

## Stars and downloads

The stars in the Star button and the downloads beside it, at the top of the home page, are made with the page (`src/lib/site/counts.ts`), and made again on the server when someone visits after five minutes. Visitors' browsers never ask for them.

- **Stars** come from GitHub, or from shields.io if GitHub says no.
- **Downloads** are npm's, since the first version. npm adds a day once it's over, so the total moves once a day.

From 1,000 downloads on, the page counts the newest ones in while someone watches (`src/components/home/downloads.tsx`). It starts at the total before npm's last day, or 3% under it after a very busy one, and takes a step every few seconds until it's there. So the movement isn't downloads happening right then, but the number never says more than npm does. A reload carries on where it was, and people who asked for less motion get the total at once.

Without an answer, the page leaves that number out, and the button only says Star.

## What's counted

The live site has Google Analytics (`src/components/page/analytics.tsx`). Previews, a copy on your computer and the npm package don't. Google counts visits, moves between pages, scrolling and links to other sites by itself. These are ours, sent with `track()` from `src/lib/site/track.ts`:

| Event                                     | When                                                             | With                                                                                                            |
| ----------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `install_copy`                            | What installs it is copied, on the home page or in the docs      | `method`: agent or manual. `what`: prompt, command, code, helper or selection. `place`: header, install or docs |
| `install_tab`                             | Agent or Manual is chosen                                        | `method`                                                                                                        |
| `github_click`, `x_click`, `coffee_click` | Our GitHub, X or Buy Me a Coffee is opened                       | `place`: footer, panel, the section or page                                                                     |
| `npm_click`, `portfolio_click`            | The package on npm, or Pratik's site, is opened                  | `place`                                                                                                         |
| `nav_click`                               | A link within the site is pressed                                | `to`, `place`                                                                                                   |
| `section_view`                            | A section stays mid-screen for a second, once a visit to a page  | `section`                                                                                                       |
| `example_use`                             | An example on the home page is first used                        | `example`                                                                                                       |
| `panel_open`, `panel_close`               | The panel opens or closes                                        |                                                                                                                 |
| `preset_apply`                            | A preset is chosen                                               | `preset`                                                                                                        |
| `sound_edit`                              | A sound is changed. One drag is one change                       | `change`, such as "Tap pitch"                                                                                   |
| `sound_undo`, `sound_redo`                | A change is taken back, or brought back                          |                                                                                                                 |
| `sound_pick`, `sound_fix`                 | Something is picked with Select, or the checker makes a change   |                                                                                                                 |
| `sound_download`                          | A sound is saved as a WAV file                                   | `sound`                                                                                                         |
| `match_site`                              | A site or CSS is matched                                         | `result`: matched, nothing_found, unreadable or too_many. `from`: link or css                                   |
| `code_copy`                               | Code is copied outside Install                                   | `what`: css, or the playground's example                                                                        |
| `playground_play`, `playground_edit`      | An example there is first played, or a setting first changed     | `example`, and `sound` and `setting`                                                                            |
| `library_set`                             | A set is chosen in the library                                   | `set`                                                                                                           |
| `library_play`                            | A sound in the library is played                                 | `set`, `sound`, and `way`: demo or pill, when that's how it was played                                          |
| `library_play_all`                        | Hear them plays a sound from every preset, or the four that fit  | `sound`, or `what`: presets                                                                                     |
| `library_search`                          | Someone searches the library, or asks for presets for an app     | `way`: typed or example. `result`: sound, app or none. Never the words                                          |
| `library_show_all`                        | Show all opens the rest of a shelf                               | `what`: examples, presets or real things                                                                        |
| `library_random`                          | The random button picks a set                                    | `set`                                                                                                           |
| `library_download`                        | A sound there, a whole set or all of them, is downloaded         | `set`, `sound`                                                                                                  |
| `library_connect`                         | An app is connected to the library, or its address copied        | `app`                                                                                                           |
| `library_open`                            | Someone goes to a preset's page from the panel, on the home page | `from`: panel                                                                                                   |
| `library_describe`                        | Someone describes an app, and presets that fit it are shown      | `app`: the kind of app, `way`: typed or example                                                                 |
| `library_command`                         | The command that adds a preset is copied                         | `set`                                                                                                           |
| `library_get`                             | The list to connect or download at the top is opened             | `way`: connect-agent or download-sounds                                                                         |
| `library_ask`                             | What to say to an agent is copied                                | `app`: which of the examples                                                                                    |
| `library_pick`                            | A preset is copied on the page an agent sent someone to          | `set`                                                                                                           |
| `mute`, `unmute`                          | The sounds are turned off or on                                  |                                                                                                                 |
| `page_not_found`                          | The 404 page is shown                                            |                                                                                                                 |

What people type or paste is never sent, nor which site they matched. Nothing is used for ads.

## Before going public

- [x] **Try it in Safari**, on a Mac and an iPhone.
- [ ] **Private reports.** On GitHub, open Settings, then Advanced Security, and turn on private vulnerability reporting. `SECURITY.md` sends people there, and it's only possible once the repository is public.
- [ ] **Repository picture.** On GitHub, open Settings, then General, then Social preview, and upload `docs/images/social/github-preview.png`. The pictures for X are in the same folder.

The site is on Vercel, at its project's main domain. To host it anywhere else, set `CENTRAL_LICENSE_KEY` and `SITE_URL`, such as `https://example.com`, where it's built. Search engines and shared links use that address.

`/design` fetches other sites for people, so it only answers this site's own page, ten times a minute for each address and 120 for everyone (`src/lib/matching/rate-limit.ts`). Each server counts for itself. If someone still overdoes it, add a rule to the host's firewall.

---

Back to [Tonette](../README.md)
