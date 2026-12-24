# Designing a sound

[Tonette](../README.md) / Designing a sound

- [All sounds and one sound](#all-sounds-and-one-sound)
- [Linked and detached](#linked-and-detached)
- [One scale and one beat](#one-scale-and-one-beat)
- [Presets](#presets)
- [The shape of a sound](#the-shape-of-a-sound)
- [The path of a sound](#the-path-of-a-sound)
- [Every setting](#every-setting)
- [Undo, redo and reset](#undo-redo-and-reset)
- [Where to start](#where-to-start)

## All sounds and one sound

Press **Edit** to open the panel. It has two levels, and the menu at its top moves between them.

The whole page plays the sounds you're making: the examples, and the site's own buttons, links and fields. The speaker beside the panel mutes it, and stays that way until you turn it back on. On a phone it's beside **Edit**, while the panel is closed.

<table>
  <tr>
    <th width="50%">All sounds</th>
    <th width="50%">One sound</th>
  </tr>
  <tr>
    <td valign="top">
      <img src="images/panel-all.png" alt="The panel for all sounds, with eight presets and five sliders: pitch, length, loudness, brightness and room.">
    </td>
    <td valign="top">
      <img src="images/panel-one.png" alt="The panel for the Success sound, with its settings in groups: tone, click, shape and more below. A broken link at the end of the Pitch row shows that it's detached.">
    </td>
  </tr>
  <tr>
    <td valign="top">Presets, and five sliders that move the whole set. Each sound moves from where it is, so a quiet one stays quieter than the rest.</td>
    <td valign="top">Every setting of a single sound. The rest of the set moves with it, unless you detach the setting. Settings that would do nothing are left out until they matter.</td>
  </tr>
</table>

| Slider     | Range          | What moves                             |
| ---------- | -------------- | -------------------------------------- |
| Pitch      | -12 to +12 st  | How high or low every sound sits       |
| Length     | -100% to +100% | How long each one lasts                |
| Loudness   | -100% to +100% | How loud each one is                   |
| Brightness | -100% to +100% | How much of the high end comes through |
| Room       | -100% to +100% | How much space there is around them    |

These five never push a sound past what's [comfortable for how often it plays](sound-checker.md#limits).

**Hear together**, beside "Every sound", plays Open, Select, Toggle, Check and Success one after another on the set's beat.

## Linked and detached

Every setting of every sound is linked. Change one on any sound and the whole set moves with it, each sound from where it is:

| Setting                               | What the others do                                                        |
| ------------------------------------- | ------------------------------------------------------------------------- |
| Pitch, decay and other amounts        | Move by the same interval or proportion, so their differences stay        |
| Wave, filter type, notes and interval | Change if they came with the same one as this sound. The rest keep theirs |

An amount near the end of its slider closes in on the end instead of passing it, and spreads out again when you come back. The interval settles on the nearest one that keeps every note in the scale. Sounds that play many times a second, like Type and Tick, stay at one note when you add notes elsewhere.

<p align="center">
  <img src="images/layers.svg" alt="Each step works on what the one before it made. A start: the original sounds, a preset or a site. In tune: one scale and one beat. All sounds: five sliders move them all. Linked: one change moves the rest. Detached: one sound on its own." width="960">
</p>

To change one sound alone, **detach** the setting. Press the link at the end of its row. It works for one setting of one sound: detach the volume of Tap, and its pitch still moves with the rest.

- **Detached**, the row shows a broken link. The setting stays exactly where you put it, whatever you do to the other sounds, the five sliders or the preset. Sounds with something detached have a dot in the menu.
- **Linked again**, the sound keeps its difference from the set and follows it from there. A pitch, interval or gap between two notes or beats moves to the nearest one.

Double-click a row to put it back. If the sound differs from the set, it goes back to the set. If it doesn't, the linked change is taken off every sound.

## One scale and one beat

The original sounds, the presets and matched sites are all tuned to go together:

- **Notes** come from the major pentatonic scale in the key of Tap. No two of its notes clash, so the sounds go together in any order.
- **The time between notes** is always a multiple of 40 ms. Length moves this beat for the whole set at once.
- **Lengths** are steps of the same beat.

Linked changes move the whole set, so it stays in tune. Something you detach can be anything.

## Presets

A preset gives all 44 sounds one character. They still keep what makes them different: Success still rises, and Failure still falls.

| Preset | Character                                                          |
| ------ | ------------------------------------------------------------------ |
| Wood   | A block and a hard stick: a dull knock, over at once               |
| Glass  | A fingernail on a wine glass: high, clean and slow to fade         |
| Bubble | One note that keeps rising as it fades                             |
| Soft   | A felt mallet: only the lowest pitch rings                         |
| Bell   | A handbell: many pitches that shimmer and settle into a hum        |
| Arcade | An old console: a thin pulse wave and fast jumps of an octave      |
| Switch | A key that touches, then lands, on something that rings a little   |
| Air    | Something passing by: it swells, then goes, with no click          |
| Keys   | A good keyboard: the cap, the case it lands in and the way back up |

Wood, Glass, Soft, Bell and Switch use a [material](#materials). They are as long as an interface can take, so a bell here is a bell with a hand on it.

Keys is worked out from what really happens when a key is pressed, and it's a little different on every press. It has fewer settings, as its material is what it is: Strike, Pitch, Decay, Gap and what comes after, like the filter and the room. [Realistic sounds](realistic-sounds.md) explains how it works.

Picking a preset puts the five sliders back in the middle and takes off your linked changes. What you detached stays as it is, and a sound you linked again keeps its difference.

## The shape of a sound

<p align="center">
  <img src="images/envelope.png" alt="A sound over time. It fades in during the attack, stays full during the hold and fades to silence during the decay. A short click sits at the start, and the room and echo ring on after the end." width="960">
</p>

Most interface sounds are all start and no middle: an attack near zero, no hold and a short decay. The click at the front is what makes one feel like touching something.

## The path of a sound

<p align="center">
  <img src="images/signal.png" alt="Tone and click are mixed, then go through drive, filter, pan and volume to the speakers. Echo and room branch off after pan and come back in at the volume." width="960">
</p>

A sound starts as a tone, a click or both. Drive adds grit, the filter takes part of it away, and echo and room are mixed in beside the result. A limiter at the end rounds off anything too loud, so no combination of settings can clip.

## Every setting

The names under "Key" are the ones to use [in code](using-the-sounds.md#change-a-sound-in-code). There, percentages are numbers from 0 to 1, kilohertz are written in hertz, and pan goes from -1 for left to 1 for right.

Short units: `st` is semitones, 12 to an octave. `ct` is cents, 100 to a semitone. `oct` is octaves.

### Tone

What the sound is made of.

| Setting     | Key        | Range                                                | Default | What it does                                                                      |
| ----------- | ---------- | ---------------------------------------------------- | ------- | --------------------------------------------------------------------------------- |
| Tone level  | `tone`     | 0% to 100%                                           | 100%    | How loud the pitched part is. At zero only the click is left.                     |
| Material    | `material` | `none`, `wood`, `glass`, `metal`, `steel`, `plastic` | `none`  | Something struck, which rings at several pitches that fade one by one.            |
| Strike      | `strike`   | 0% to 100%                                           | 70%     | Soft like a fingertip, or hard like a stick, which is brighter.                   |
| Wave        | `wave`     | `sine`, `triangle`, `square`, `sawtooth`, `pulse`    | `sine`  | Sine is round, triangle brighter, square hollow, saw buzzy. Pulse is an old game. |
| Pitch       | `pitch`    | 60 Hz to 4.00 kHz                                    | 440 Hz  | How high or low it sits. Small controls suit higher sounds.                       |
| Depth       | `depth`    | 0% to 100%                                           | 0%      | Weight from an octave below, so it feels heavier.                                 |
| Width       | `width`    | 0 ct to 60 ct                                        | 0 ct    | A second voice slightly out of tune, for a thicker sound.                         |
| Metal       | `metal`    | 0.0 to 10.0                                          | 0.0     | Bends the wave with a second one: an edge at first, then clang.                   |
| Metal ratio | `ratio`    | × 0.5 to × 8.0                                       | × 2.0   | How far apart the two waves are. Whole numbers are musical.                       |
| Vary        | `vary`     | ± 0 ct to ± 400 ct                                   | ± 0 ct  | A small random pitch change, so repeats don't sound mechanical.                   |

#### Materials

A real thing that's struck doesn't ring at one pitch. It rings at several, which don't fit together like the notes of a chord, and the high ones fade first. That's most of how you can tell what it's made of:

| Material  | Rings at                                                                        | Where that comes from                                                                |
| --------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `wood`    | × 1, 2.57, 4.64, 6.98, 9.72                                                     | An even wooden bar, from [Csound's table](https://csound.com/manual/misc/modalfreq/) |
| `glass`   | × 1, 2.32, 4.25, 6.63, 9.38                                                     | A wine glass, from the same table                                                    |
| `metal`   | × 1, 2.03, 3, 4.74, 5.09, 6.05, three of them in pairs that beat                | A handbell, [measured](https://arxiv.org/pdf/1004.0491) by Cha, Buschert and King    |
| `steel`   | × 1, 1.42, 1.47, 1.79, 1.96, 2.15, 2.25, 2.49, 2.71, each with another close by | A solid ball, from Csound's table                                                    |
| `plastic` | × 1, 1.47, 2.09, 2.56                                                           | A small plate, from Csound's table                                                   |

How long it rings matters even more than the pitches: short is wood or plastic, long is glass or metal. Metal is hollow and sings like a bell. Steel is solid and clacks like a ball bearing. That's still the Decay slider, so a short glass sounds like plastic. With a material on, Wave, Width and Metal do nothing and are hidden.

### Click

The noise at the start: the part that feels like contact.

| Setting      | Key           | Range               | Default  | What it does                                                     |
| ------------ | ------------- | ------------------- | -------- | ---------------------------------------------------------------- |
| Click level  | `click`       | 0% to 100%          | 0%       | A burst of noise at the start: the part that feels like contact. |
| Click pitch  | `clickTone`   | 200 Hz to 12.00 kHz | 3.00 kHz | Low is a thud, high is a tick.                                   |
| Click length | `clickLength` | 1 ms to 400 ms      | 10 ms    | Short is a tap, long is a breath of air.                         |
| Contacts     | `clicks`      | 1 to 4              | 1        | Two or three, a few milliseconds apart, sound like a switch.     |
| Swell        | `swell`       | 0% to 100%          | 0%       | Rises and falls like something passing, with no sudden start.    |

### Shape

How it moves from start to finish.

| Setting   | Key        | Range            | Default | What it does                                                                                         |
| --------- | ---------- | ---------------- | ------- | ---------------------------------------------------------------------------------------------------- |
| Volume    | `volume`   | 0% to 100%       | 60%     | Interface sounds should sit under everything else.                                                   |
| Attack    | `attack`   | 1 ms to 300 ms   | 1 ms    | How long the tone takes to arrive. Near zero is snappy.                                              |
| Hold      | `hold`     | 0 ms to 400 ms   | 0 ms    | How long it stays at full level.                                                                     |
| Decay     | `decay`    | 5 ms to 2000 ms  | 120 ms  | How long it takes to fade. Shorter feels smaller.                                                    |
| Bend      | `bend`     | -24 st to +24 st | 0 st    | Starts above or below the pitch and slides in. From above feels like a press, from below like a pop. |
| Bend time | `bendTime` | 2 ms to 400 ms   | 30 ms   | How long that slide takes.                                                                           |

### Notes

One for an action, a few for an outcome.

| Setting  | Key        | Range            | Default | What it does                                    |
| -------- | ---------- | ---------------- | ------- | ----------------------------------------------- |
| Notes    | `notes`    | 1 to 5           | 1       | One for an action, two or three for an outcome. |
| Interval | `interval` | -12 st to +12 st | +5 st   | Rising reads as good news, falling as bad.      |
| Gap      | `gap`      | 15 ms to 400 ms  | 90 ms   | The time between notes.                         |

### Filter

Which part of it gets through.

| Setting     | Key         | Range                                     | Default  | What it does                                              |
| ----------- | ----------- | ----------------------------------------- | -------- | --------------------------------------------------------- |
| Filter type | `filter`    | `none`, `lowpass`, `highpass`, `bandpass` | `none`   | Low takes off the brightness, high the weight, band both. |
| Cutoff      | `cutoff`    | 100 Hz to 12.00 kHz                       | 2.00 kHz | Where it starts to cut.                                   |
| Resonance   | `resonance` | 0.0 to 20.0                               | 0.0      | How much it rings at the cutoff.                          |
| Sweep       | `sweep`     | -4 oct to +4 oct                          | 0 oct    | Opens up or closes down as the sound plays.               |
| Drive       | `drive`     | 0% to 100%                                | 0%       | Distortion: warmth at first, then grit.                   |

### Space

What's around it.

| Setting      | Key           | Range            | Default | What it does                                         |
| ------------ | ------------- | ---------------- | ------- | ---------------------------------------------------- |
| Room         | `room`        | 0% to 100%       | 0%      | Puts it in a space, further away the higher it goes. |
| Room size    | `roomSize`    | 0.1 s to 3.0 s   | 0.8 s   | From a small box to a hall.                          |
| Echo         | `echo`        | 0% to 100%       | 0%      | Repeats it after itself.                             |
| Echo time    | `echoTime`    | 20 ms to 600 ms  | 140 ms  | The wait between repeats.                            |
| Echo repeats | `echoRepeats` | 0% to 85%        | 35%     | How long they go on before dying away.               |
| Pan          | `pan`         | 100% L to 100% R | Centre  | Left or right. Easiest to hear on headphones.        |

## Undo, redo and reset

| Action      | Where                                                    | What it does                                             |
| ----------- | -------------------------------------------------------- | -------------------------------------------------------- |
| Undo        | Top of the panel, <kbd>⌘</kbd> <kbd>Z</kbd>              | Takes back the last change of any kind                   |
| Redo        | Top of the panel, <kbd>⇧</kbd> <kbd>⌘</kbd> <kbd>Z</kbd> | Brings it back                                           |
| Reset       | Top of the panel                                         | Puts back what the panel shows: the set or the one sound |
| Clear edits | Beside Presets, once a sound differs from the set        | Links every setting again, in line with the set          |

On Windows and Linux, use <kbd>Ctrl</kbd> instead of <kbd>⌘</kbd>. A drag counts as one step. The last 100 steps are kept in your browser, so you can still go back after a reload. Reset and Clear edits can be undone as well.

## Where to start

| To make it           | Try                                                               |
| -------------------- | ----------------------------------------------------------------- |
| Feel like contact    | Raise Click level, and keep Click length under 15 ms              |
| Feel heavier         | Lower Pitch and raise Depth                                       |
| Feel snappier        | Set Attack to 1 ms and shorten Decay                              |
| Softer               | Raise Attack to about 15 ms, and set the filter to low near 1 kHz |
| Sound like good news | Use two or three notes with a positive Interval                   |
| Sound like bad news  | Use a negative Interval and a lower Pitch                         |
| Less mechanical      | Add a little Vary to anything that repeats                        |
| Change on its own    | Detach the setting first, with the link beside its row            |
| Sound further away   | Raise Room, then Room size                                        |

---

Next: [Matching a site](matching-a-site.md)
