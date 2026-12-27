# Changelog

What's new in the `tonette` package on npm. Before 1.0, a new middle number can change how something works or sounds. A new last number can add to it, but never breaks your code or changes your sounds.

<!-- The site's changelog page is made from this. A version is `## 1.2.3 - 2026-12-31`, with a line about it if it's a big one, then lists under Added, Improved, Fixed and Removed, in that order. Without a date it isn't out yet, and the site leaves it out. -->

## 0.1.7

Vue and Nuxt have all that React and Next.js have. None of it changes the sounds you have. Thanks to [hetari](https://github.com/maybepratikk/tonette/pull/15), who built it.

### Added

- `tonette/vue`, with `<Sounds />` and `<SoundSettings />` as Vue components. `useMuted` and `useVolume` give a ref that works with `v-model`. `start()` from `tonette/vanilla` still works in Vue.
- `tonette/nuxt`, a module for **Update** and **Save** in Nuxt. It's one line in `nuxt.config.ts`, and does nothing in production.
- `npx tonette add` and **Save** put a preset of the library on `<Sounds />` in a `.vue` file: `:preset="preset"`. In Nuxt the command adds the module to your config, and says what goes in `app.vue` if `<Sounds />` isn't there yet.
- **Save** writes in the templates of `.vue` files: `:changes` and `hover` on `<Sounds>`, and a `data-sound` on the elements and components you picked. What it isn't certain about it leaves to Copy prompt, as in React.

### Improved

- **Select** knows the line of an element in Vue, and not only its file. It takes the helper in your Vite or Nuxt config.
- **Missing sounds** also finds things in Vue that have several click handlers.
- After adding a preset, the command names the import that fits your app, like `tonette/vue`.

### Fixed

- **Save** in React writes to a button whose words are partly worked out inside something else on it, like `<button>Save <b>{n}</b></button>`. It leaves alone what it can't be certain about, as it does in Vue: one of the things a component draws from a list, and a component that hands a sound on to several elements.

## 0.1.6 - 2026-12-26

One command puts any preset of the library in your app: 42 of them, from felt piano to typewriter, with a sound for 90 moments. None of it changes the sounds you have.

### Added

- `npx tonette@latest add upright` installs the package if you don't have it, saves the preset's sounds in your app, and turns them on. It knows Next.js, React Router and Vite, with React, Vue or Svelte. Where it can't be certain, it changes nothing and says which lines to add. `npx tonette@latest list` has all the presets, `--only click,success` takes only some of the sounds, and `--things drawer-open` adds real things. Another preset takes the place of the one you have.
- The same 42 presets are in the panel, in one list instead of a row of buttons. Point at one to hear it, choose it to hear it all over your app, and press **Save** to have its files put in your app, with no command. It takes the helper from 0.1.4. Without it, **Copy prompt** has the command.
- `<Sounds preset={preset} />`, and `start({ preset })` without React, play those files. The panel works with them like with any other sound: pitch, length, brightness, room and the rest, for all of them or a single one. The names that only the library has, like `paid` or `page-turn`, work in `play` and `data-sound`. `Original`, in the panel or as `changes={{ all: { preset: "Original" } }}`, goes back to what the package comes with.

## 0.1.5 - 2026-12-25

What you change in the panel is in your code with one press, and the panel is no longer only for React. None of it changes the sounds you have.

### Added

- **Save** puts what you changed in your code, with one press and no agent. It takes the helper from 0.1.4 in your Next.js or Vite config, changes nothing else in your files, and leaves out what it isn't certain about. Copy prompt is still there for that.
- **Keys**, a new preset that sounds like a real keyboard. Instead of a wave it works out what happens when a key is pressed, lands and comes back up, so no two presses are quite the same. The sliders move it like any other preset, and only an app that uses it loads the 5 KB it takes. The sounds you have now stay exactly as they are.
- **Hover sounds**, off until you want them. One switch in the panel, or `<Sounds hover />`, gives buttons, links, tabs and menu items the same very quiet sound when a mouse stops on them. **Select** something to turn it off there, for all of its kind or only that one.
- **Missing sounds** in the panel lists what has no fitting sound yet on the page you're on, like a Delete button that only taps. Press one to give it the sound, or copy a prompt for all of them.
- `<SoundSettings />`, a switch and a volume slider for your app's settings page. It takes the font and the colour of the page around it, and remembers what each person chose. `soundSettings` does the same without React, and `useVolume` and `setVolume` are there for a control of your own.
- The panel without React. `start()` from `tonette/vanilla` is one line in a Vue or Svelte app, or any other that Vite builds, and `tonette/plain` is the same for a page that nothing builds.

### Improved

- You hear about a new version right away. The panel looks for one whenever you open your app, come back to it or open the panel, instead of once a day.
- With a mouse or the keyboard, the first sound after a page loads comes as fast as the ones after it. On a touch screen it still takes a moment, as browsers wait for the finger to lift.
- Many sounds at the same moment add up to far less, so they rarely distort. Up to three sound as they always have.
- **Select** is easier to aim: just beside a link in a list is the link. Links made with Next.js's `<Link>` are called Link, and Save can give them a sound, also inside a component of your own.
- Escape closes the panel when you're in it.
- The helper only does something for a page that has your app's key, and only your app's page is given it.

### Fixed

- On an iPhone, sounds come back after a call, or after you've been in another app or tab. They could stay off until the page was loaded again.
- In Safari, what your code plays long after a press is heard, also when that press made no sound of its own.
- Sounds from while the page couldn't play no longer all come at once with the next press.
- **Update** no longer says that it failed when pnpm installed the new version and only left out another package's build script.

## 0.1.4 - 2026-12-24

From here on, updating takes one press, and what you change in the panel no longer gets lost. Thanks to [sethihq](https://github.com/maybepratikk/tonette/pull/3), who found and fixed both of the bugs below.

### Added

- **Update** in the panel installs the new version, starts your dev server again and reloads the page. It takes one line in your Next.js or Vite config, once. Give your agent this one: `Update tonette to the latest version, then add its update helper, as its README says.`

### Improved

- The panel's word that a newer version is out is a single line, and its dot goes once you've seen it.

### Fixed

- With your app open in two tabs, pressing something in one no longer puts its older sounds back over what you changed in the other. All your tabs keep the same sounds, and undo works in each.
- A change you made just before a reload is kept.

## 0.1.3 - 2026-12-24

Your coding agent knows which sound goes where, and **Select** knows the sounds your code plays.

### Added

- A guide in the README to where each sound goes: copied, saved, failed, deleted and the rest, for all 44. Your agent follows it when it sets Tonette up. Have it already? Give your agent this line: `Update tonette to the latest version, then go through my whole app and give each moment its own sound, as its README says under Where each sound goes.`
- Select a button and the panel shows what its code plays with `play()`, like Success and Failure. Change each one everywhere, or just for that button.
- Select something new and the panel asks **What does it do?** Say that it copies, saves or deletes, and it gets that sound in the set you're using. If it can fail, the prompt asks your agent to play it once it has worked, and Failure if it hasn't.
- `data-plays` on an element names what its code plays, so the panel knows before you've pressed it. It makes no sound, and you don't need it: without it, the panel learns as you use your app.

### Improved

- The list at the top of the panel has only the sounds your app uses, with how many there are on the page. The rest are behind **More sounds**.

### Fixed

- The panel's play button stays where it is while a sound plays.
- A button with `data-sound="none"` no longer looks silent when its code plays a sound.

## 0.1.2 - 2026-12-23

The panel says when there's a newer version.

### Added

- A small dot on the panel's button when a newer version is out. Open the panel and press **Update** to copy the command that installs it, or skip that version. It asks npm once a day, on localhost only.

## 0.1.1 - 2026-12-23

Choosing a sound for something in your app takes two clicks, and the prompt that saves it is a few lines.

### Added

- `changes` on `<Sounds />` says what's different about the sounds in a few words, like `{ all: { preset: "Glass", pitch: 2 }, tap: { decay: 90 } }`. The `sounds` you have keep working as they are.
- Steel, a new `material`: solid all through, so it clacks where metal rings like a bell.

### Improved

- **Select** is simpler. Click something, then choose its sound from a short list that suits it. You hear each one as you point at it.
- A selection is either all of its kind or just the one you clicked.
- The panel goes back to all sounds when what you selected is no longer on the page. Your changes stay.
- **Copy prompt** gives a short list that reads like a request. How to save it is in the README, which your agent has already.
- Select works with the keyboard: Tab to something and press Enter.
- The panel's icons are bigger and all drawn to one size.

### Fixed

- A sound with an `attack` or `clickLength` of 0 could go silent, or lose what you had changed in the panel.
- **Just this one** also works when what you clicked has the same name as its kind.
- Following the prompt no longer changes a second sound that's made `from` the first.
- Mute works where the browser blocks storage.
- An element that's centred or scaled with `translate` or `scale` stays in place as it moves with its sound.
- A slider lets go when you do, even off its row. On a phone, tap its value to type one.

## 0.1.0 - 2026-12-23

The first version.

### Added

- `<Sounds />` gives a React app its sounds: buttons, switches, checkboxes, tabs, menus, dialogs, accordions and sliders.
- 44 sounds, made by code as they play. There are no audio files.
- A panel on localhost to change the sounds in your own app. Production builds leave it out.
- `play` for what an app has to say itself, and `data-sound` to give an element its sound.
- `setMuted` and `useMuted`, so people can turn the sounds off.
- `animate`, `motion` and `motionCss` for movement that goes with a sound.
- `tonette/vanilla` for projects without React.
