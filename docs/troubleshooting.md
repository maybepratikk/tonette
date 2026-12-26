# Troubleshooting

[Tonette](../README.md) / Troubleshooting

Find what you hear, or don't. Most problems come down to three things: nobody has pressed anything yet, the page is muted, or what was pressed isn't a real control.

**The sounds**

- [There's no sound at all](#theres-no-sound-at-all)
- [One thing stays silent](#one-thing-stays-silent)
- [It plays the wrong sound](#it-plays-the-wrong-sound)
- [The first sound is late](#the-first-sound-is-late)
- [A sound gets on my nerves](#a-sound-gets-on-my-nerves)

**The panel**

- [The panel isn't there](#the-panel-isnt-there)
- [The panel is in the way](#the-panel-is-in-the-way)
- [My changes are gone](#my-changes-are-gone)
- [There's no Save, only Copy prompt](#theres-no-save-only-copy-prompt)
- [Save leaves something for my agent](#save-leaves-something-for-my-agent)
- [Save or Copy prompt is greyed out](#save-or-copy-prompt-is-greyed-out)
- [Select doesn't pick what I click](#select-doesnt-pick-what-i-click)

**Installing**

- [npm complains about React](#npm-complains-about-react)
- [My Vue app can't find React](#my-vue-app-cant-find-react)
- [Something in these guides doesn't exist](#something-in-these-guides-doesnt-exist)
- [An error in a server component](#an-error-in-a-server-component)

**The website**

- [Match can't read a page](#match-cant-read-a-page)
- [The site won't install on my computer](#the-site-wont-install-on-my-computer)

[Still stuck?](#still-stuck)

---

## The sounds

### There's no sound at all

Go through these in order:

1. **Press something first.** A browser keeps a page silent until someone clicks, taps or presses a key. This is also why nothing can play as a page loads.
2. **Check that it isn't muted.** Look at the speaker in the panel, your own mute button or volume, and the browser's tab. All but the last are remembered, so it may have been turned off days ago.
3. **Check your computer or phone.** Turn it up, and look at which speakers it uses. An iPhone that's set to silent also silences the sounds of web pages, even though videos on them still play. A page can't tell, or change that. The speaker of a phone also hardly plays low sounds, like Dialog, which are clear with headphones.
4. **Check that `<Sounds />` is on the page,** once, in the file that wraps every page. [Where that is](getting-started.md#by-hand)
5. **Press a plain `<button>`.** If that sounds, Tonette works, and the problem is [the thing you pressed](#one-thing-stays-silent).

### One thing stays silent

| What you pressed                                     | What to do                                                                                                                                                                                 |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A `div` or a card with a click handler               | Make it a `button`, which also makes it work with a keyboard. Or [give it a sound](toolbar.md#give-an-element-its-sound-in-code). The panel [lists these](toolbar.md#find-missing-sounds). |
| A link, or a text field                              | They're silent unless you ask: `<Sounds links typing />`                                                                                                                                   |
| Something that's disabled                            | Nothing. It's meant to be silent.                                                                                                                                                          |
| Something inside an element with `data-sound="none"` | Give it a `data-sound` of its own                                                                                                                                                          |
| Something with a `data-sound` that you made up       | Add the name to your `sounds` or `changes`. An unknown name is ignored, so the element keeps its usual sound.                                                                              |

### It plays the wrong sound

Tonette goes by roles and states. A switch that's built from a plain button sounds like a button: give it `role="switch"` and `aria-checked`, and it sounds like a switch. Screen readers need the same.

If it opens something slowly, you may hear Tap first, as nothing had opened yet when it had to decide. Give it `data-sound="dialog"` or `data-sound="open"`.

To choose for yourself, press **Select** in the panel and click it.

### The first sound is late

The browser starts its audio on the first press, which can take a moment. The ones after that are on time. Bluetooth headphones add a delay of their own to everything.

### A sound gets on my nerves

That's worth listening to, as the people who use your app hear it more than you do. In the panel, lower **Loudness** and **Length** for all sounds. If it's one sound, make that one shorter first, then quieter. [Where to start](designing-a-sound.md#where-to-start) has more.

## The panel

### The panel isn't there

- **Is it your development server?** The panel only comes with `npm run dev` or the like. A production build leaves it out, also when you run that on your own computer, with `next start` or `vite preview`.
- **Is it off to one side?** It stays where it was last dragged. To put it back, remove `tonette-place` from [the page's storage](privacy.md#clear-it).
- **Are you using `tonette/vanilla`?** The panel comes with `start()`, from version 0.1.5. `listen()` alone has none.
- **Does your site have a strict Content Security Policy?** The panel brings its own styles, in a `<style>` element. Allow those in development.

### The panel is in the way

Drag its button anywhere, or drag the open panel by its header. It remembers where you left it.

### My changes are gone

They're kept in your browser, for one address. So they don't show up in another browser, in a private window, or when your app moves from `localhost:3000` to `localhost:3001`. Put them in your code with **Save** or **Copy prompt**, and they're there for everyone.

Before 0.1.4, they could also get lost with your app open in two tabs, or in a reload right after a change. [Update Tonette](getting-started.md#updating) if you have an older version.

Two projects that take turns on the same port share what's saved there. Copy the changes of one before you start the other.

### Update didn't install

Your terminal says why, under `tonette:`. **Copy command** has the same thing to run yourself. If **Update** only ever copies, the [helper](toolbar.md#update-it) isn't in your config, or the page isn't on `localhost`.

### There's no Save, only Copy prompt

Save needs [the helper](toolbar.md#update-it) in your Next.js, Vite or Nuxt config. If it's there, restart your dev server, as one that was running before the update still has the old helper.

### Save leaves something for my agent

It only writes where it's certain, so nothing in your code ends up wrong. **Copy prompt** has what's left. If it says that your code has changed, reload the page. If it still says so, restart your dev server: Next.js sometimes holds on to an old version of a file. If it names a file that has an error, fix that first, then save again. [The toolbar](toolbar.md#keep-your-changes) says what it leaves out.

### Save or Copy prompt is greyed out

Your code already has everything that's in the panel, so there's nothing left to do.

### Select doesn't pick what I click

While a native `<dialog>` is open as a modal, the browser blocks everything outside it, and that includes the panel. Give what's inside it a `data-sound` in your code instead.

If it picks more than you meant, choose **Just this one**. The outlines show what your choice is for.

## Installing

### npm complains about React

Tonette needs React 18 or newer. `npm ls react` shows which one you have. On an older version you can still use [the package without React](using-the-sounds.md#without-react).

### My Vue app can't find React

Something imports from `tonette`, which is for React. In Vue and Nuxt, import from `tonette/vue` instead, also `play` and the types.

### Something in these guides doesn't exist

The guides describe the newest version, which can be a little ahead of npm. Compare the two:

```bash
npm view tonette version
npm ls tonette
```

[The changelog](../CHANGELOG.md) says which version has what.

### An error in a server component

Sounds play in a browser, so `play` belongs in an event handler in a file that starts with `"use client"`. `<Sounds />` itself is fine in a server component. To read `sounds` or call `motionCss` there, import them from `tonette/vanilla`.

## The website

### Match can't read a page

Some sites turn away anything that isn't a browser, and some draw everything with scripts. Copy the CSS of one of its buttons from your browser's inspector and paste that instead. After ten tries in a minute, wait one.

### The site won't install on my computer

Its icons are [Central Icons](https://centralicons.com), which check for a licence key as they install. [Development](development.md#icons) shows how to give it. To use the sounds in your app, you need only the npm package, which doesn't ask for one.

## Still stuck

[Open an issue](https://github.com/maybepratikk/tonette/issues/new?template=bug_report.yml) and say what you pressed, what you heard, and which browser and framework you use. If you can, add the HTML of what you pressed: that's what Tonette goes by.

---

Next: [The sounds](sounds.md)
