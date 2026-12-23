# How it works

[Tonette](../README.md) / How it works

What happens between a press and a sound, and how your changes last. You don't need any of this to use Tonette. It helps when you wonder why something sounds the way it does.

- [The short version](#the-short-version)
- [From a press to a sound](#from-a-press-to-a-sound)
- [Which sound plays](#which-sound-plays)
- [How a sound is made](#how-a-sound-is-made)
- [How the set stays together](#how-the-set-stays-together)
- [From the panel to your code](#from-the-panel-to-your-code)
- [On localhost and live](#on-localhost-and-live)
- [What it won't do](#what-it-wont-do)

## The short version

<p align="center">
  <img src="images/how-it-works.svg" alt="Someone presses a switch. Tonette looks: it's a switch, now off. It picks the sound, Toggle, a bit lower, and plays it. The panel changes the sound as you listen, and your code keeps what you like." width="960">
</p>

- **`<Sounds />`** listens to your whole page. It has no wrapper components and needs no handlers.
- **The engine** is a small synthesizer. It makes each sound as it's needed.
- **The panel** changes the sounds while you use your app, on localhost only.
- **Your code** holds what you decided to keep.

## From a press to a sound

1. **Someone presses something.** With a mouse, a finger or a key: it's all the same.
2. **Tonette notes what it was,** and how things stood: was the switch on, was the menu open?
3. **It looks at what changed right after,** within 150 milliseconds. A dialog may have opened, or a tab been chosen.
4. **It plays one sound for that.** A button that opens a dialog plays Dialog, not Tap and then Dialog.

It goes by what an element is, the way a screen reader does: a `button`, `role="switch"`, `aria-expanded`. So it works with any component library that sets those, and an app that's good for screen readers is good for Tonette.

What changes without anyone pressing anything stays silent. A page that updates itself doesn't make noise.

## Which sound plays

The first of these that fits:

<p align="center">
  <img src="images/which-sound.svg" alt="1. Your own play(): something your code says, like success once a save worked. 2. The element's data-sound: a sound you gave it, or none for silence. 3. What the press did: opened a dialog, turned a switch off, chose a tab. 4. What was pressed: a button that did none of those is a Tap." width="960">
</p>

The lower version of a sound means off, closed or back. It's the same sound, usually five semitones down, and always on a note of the same scale.

## How a sound is made

There are no audio files. A sound is a list of settings, and the browser's own Web Audio API turns them into something you hear.

<p align="center">
  <img src="images/signal.png" alt="Tone and click are mixed, then go through drive, filter, pan and volume to the speakers. Echo and room branch off after pan and come back in at the volume." width="960">
</p>

Two parts matter most:

- **The click** is a few milliseconds of noise at the start. It's what feels like touching something.
- **The tone** is the note that follows. Short and low feels solid, longer and higher feels light.

[Designing a sound](designing-a-sound.md) has every setting, with what it does to what you hear.

## How the set stays together

44 sounds that were changed one by one would soon stop fitting each other. So a change goes to all of them unless you say otherwise:

<p align="center">
  <img src="images/layers.svg" alt="Each step works on what the one before it made. A start: the original sounds, a preset or a site. In tune: one scale and one beat. All sounds: five sliders move them all. Linked: one change moves the rest. Detached: one sound on its own." width="960">
</p>

- **One scale and one beat.** Every note comes from the same five, none of which clash, and the time between notes is a multiple of 40 milliseconds. That's why any sound can follow another.
- **Each moves from where it is.** A slider doesn't set 44 sounds to one value. The quiet ones stay quieter, and what rises still rises.
- **Limits by how often it's heard.** A sound you hear all day has to be shorter and quieter than one you hear once. The five sliders [stay inside that](sound-checker.md#limits) by themselves.

## From the panel to your code

The panel keeps what you change in your browser, so you can try things without touching a file. **Copy prompt** compares that with what your code already has, and lists only the difference:

```text
- All sounds: Glass, pitch +2
- Tap: decay 90
```

In code it's the same few words, in `changes`. The package works the 44 sounds out from them, with the same maths as the panel, so your app sounds like what you heard. Those words will always give those sounds: a new version of the package can't ship if they'd come out differently.

## On localhost and live

<p align="center">
  <img src="images/development-production.svg" alt="While you build, on localhost, your app has the sounds, about 11 KB zipped, and the panel. Live, in your production build, it has the sounds and no panel." width="960">
</p>

The panel loads behind a check that Next.js, Vite and other bundlers fill in when they build for production. The check is then never true, so they leave the panel out. You don't have to remove anything before you ship.

## What it won't do

- **Play before the first press.** Browsers don't let a page make sound until someone has used it.
- **Guess what happened on a server.** It can see that Save was pressed, not whether the save worked. Say that with `play("success")`.
- **Make a `div` sound like a button.** If nothing says that it can be pressed, Tonette doesn't know. Neither does a screen reader.
- **Send anything anywhere.** See [Privacy](privacy.md).

---

Next: [Privacy](privacy.md)
