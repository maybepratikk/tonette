# Development

[Tonette](../README.md) / Development

- [Set up](#set-up)
- [Scripts](#scripts)
- [Icons](#icons)
- [Leaving comments](#leaving-comments)
- [Add a setting](#add-a-setting)
- [Add a sound](#add-a-sound)
- [Change the engine or the originals](#change-the-engine-or-the-originals)
- [Try it in an app](#try-it-in-an-app)
- [Publish the package](#publish-the-package)
- [Design rules](#design-rules)
- [Before going public](#before-going-public)

## Set up

You need [Node.js](https://nodejs.org) 20.9 or later and [pnpm](https://pnpm.io) 11.

```bash
pnpm install
pnpm dev
```

The site is at [localhost:3000](http://localhost:3000). It needs no environment variables and no other services.

## Scripts

| Script               | What it does                                         |
| -------------------- | ---------------------------------------------------- |
| `pnpm dev`           | Starts the development server                        |
| `pnpm build`         | Builds the site for production                       |
| `pnpm start`         | Serves that build                                    |
| `pnpm typecheck`     | Checks the types                                     |
| `pnpm lint`          | Runs ESLint                                          |
| `pnpm format`        | Formats every file with Prettier                     |
| `pnpm format:check`  | Says what isn't formatted, and changes nothing       |
| `pnpm build:package` | Builds the npm package in `dist`                     |
| `pnpm icons:install` | Switches to Central Icons, which needs a licence key |

Before you push, run `pnpm typecheck`, `pnpm lint`, `pnpm format:check` and `pnpm build`.

## Icons

Every icon comes through `src/components/icons.ts`. For now that file exports plain placeholders, so the project runs without a licence.

The real icons are [Central Icons](https://centralicons.com). Their package checks for a key as it installs:

```bash
export CENTRAL_LICENSE_KEY=your_license_key
pnpm icons:install
```

This adds the package, points `icons.ts` at it and deletes the placeholders. From then on, every machine that installs the project needs the key too, including the one that builds the site. Keep it out of the repository.

## Leaving comments

In development, [Agentation](https://agentation.com) sits at the bottom left. Open it, click anything on the page and write a comment. Production builds leave it out.

## Add a setting

1. Add it to `Sound` and `defaults` in `src/lib/engine.ts`.
2. Use it in `schedule`, in the same file.
3. Describe it in `src/lib/controls.ts`: its group, range, unit and what it does.

Its default has to leave a sound as it is without the setting. The panel, the reference on the site and the package pick it up from there. Add it to [Designing a sound](designing-a-sound.md#every-setting) as well.

## Add a sound

1. Add it to `drafts` and `soundNames` in `src/lib/sounds.ts`, and to the table in `package/README.md`.
2. Give it an example in `src/lib/examples.ts`, and build that in `src/components/examples/`.
3. If it plays often, add it to its list in `src/lib/limits.ts`. If it repeats quickly, add it to `QUICK` in `src/lib/match.ts` too.
4. Run the sound checker on the site. The originals should have nothing to fix.

Give the new sound its own `pitch`, `clickTone`, `clickLength` and `cutoff`, even where they can't be heard yet. That's what keeps it different from the rest when a preset turns those parts up.

## Change the engine or the originals

- **Check the limits.** They were measured on the original sounds. After a change, the originals should still have nothing to fix, and Fix all should leave nothing on every preset.
- **Compare the estimate.** `outline` in `limits.ts` guesses how loud and long a sound is, as rendering all 44 on every move of a slider would be too slow. It was fitted to what `check.ts` measures.
- **Never change `defaults`.** People's sounds [leave them out](architecture.md#installing).

## Try it in an app

Build the package, put it in one file and install that:

```bash
pnpm build:package
cd dist && npm pack
npm install /path/to/tonette/dist/tonette-0.1.0.tgz
```

Run the last one in the app. After another build, package managers may keep the old copy, as the version is the same. Remove `tonette` from the app and install it again.

## Publish the package

1. Raise `packageVersion` in `src/lib/site.ts` and say what's new in `CHANGELOG.md`.
2. Run `pnpm build:package`. It prints the folder it made.
3. In that folder, run `npm publish --dry-run` and read the list of files.
4. Run `npm publish` there.

You need to be signed in with `npm login`. A version that's published can't be changed, only followed by a new one. The picture in its README comes from this repository on GitHub, so it only shows once that's public.

The site's prompt asks for `packageVersion` or later, so publish before you put the site live.

## Design rules

The site is dark, quiet and flat.

- Colours come from the tokens in `src/app/globals.css`. There are no hex values in components.
- Controls are full pills with a faint ring just inside the edge. There are no shadows, gradients or shine.
- Focus is a soft halo, never a solid line.
- Movement stays under 300 ms and only uses opacity and transforms, apart from the panel as it opens. Reduced motion is respected everywhere.
- Text is [Allo](https://www.npmjs.com/package/allo-font), and code is Geist Mono.

`AGENTS.md` has the full list, with the reasons behind the parts that are easy to break.

## Before going public

- [ ] **Limit how often `/design` can be called.** It fetches other sites for anyone who asks, and has no limit yet.
- [ ] **Install the real icons**, with the key set where the site is built.
- [ ] **[Publish the package](#publish-the-package)**, before the site is live.
- [ ] **Set `homepage`** in `package/build.mjs` once the site has an address.
- [ ] **Try it in Safari**, on a Mac and an iPhone.

---

Back to [Tonette](../README.md)
