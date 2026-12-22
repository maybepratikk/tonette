# Designing a sound

[Tonette](../README.md) / Designing a sound

- [All sounds and one sound](#all-sounds-and-one-sound)
- [Presets](#presets)
- [The shape of a sound](#the-shape-of-a-sound)
- [The path of a sound](#the-path-of-a-sound)
- [Every setting](#every-setting)
- [Undo, redo and reset](#undo-redo-and-reset)
- [Where to start](#where-to-start)

## All sounds and one sound

The panel has two levels. The menu at its top moves between them.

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
      <img src="images/panel-one.png" alt="The panel for the Success sound, with its settings in groups: tone, click, shape and more below.">
    </td>
  </tr>
  <tr>
    <td valign="top">Presets, and five sliders that move the whole set. Each sound moves from where it is, so a quiet one stays quieter than the rest.</td>
    <td valign="top">Every setting of a single sound. Changing one sound never changes another. Settings that would do nothing are left out until they matter.</td>
  </tr>
</table>

The two work together. An edit to one sound is kept as its difference from the set, so if you make Error a little lower and then pick another preset, Error is still a little lower there. A choice, like the wave, stays as you picked it.

| Slider     | Range          | What moves                             |
| ---------- | -------------- | -------------------------------------- |
| Pitch      | -12 to +12 st  | How high or low every sound sits       |
| Length     | -100% to +100% | How long each one lasts                |
| Loudness   | -100% to +100% | How loud each one is                   |
| Brightness | -100% to +100% | How much of the high end comes through |
| Room       | -100% to +100% | How much space there is around them    |

These five never push a sound past what's [comfortable for how often it plays](sound-checker.md#limits).

## Presets

A preset gives all 44 sounds one character. They still keep what makes them different: Success still rises, and Failure still falls.

| Preset | Character                                      |
| ------ | ---------------------------------------------- |
| Wood   | A short knock with a hard edge                 |
| Glass  | High and clear, with a light ring              |
| Bubble | Slides up from below, like a pop               |
| Soft   | Low and rounded, with the brightness taken off |
| Bell   | Struck metal with a long tail                  |
| Arcade | Hollow square waves, a note and its octave     |
| Switch | Mostly click, with little tone                 |
| Air    | Only filtered noise, like a breath             |

Picking a preset puts the five sliders back in the middle and keeps your edits to single sounds.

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

| Setting     | Key     | Range                                    | Default | What it does                                                    |
| ----------- | ------- | ---------------------------------------- | ------- | --------------------------------------------------------------- |
| Tone level  | `tone`  | 0% to 100%                               | 100%    | How loud the pitched part is. At zero only the click is left.   |
| Wave        | `wave`  | `sine`, `triangle`, `square`, `sawtooth` | `sine`  | Sine is round, triangle brighter, square hollow, saw buzzy.     |
| Pitch       | `pitch` | 60 Hz to 4.00 kHz                        | 440 Hz  | How high or low it sits. Small controls suit higher sounds.     |
| Depth       | `depth` | 0% to 100%                               | 0%      | Weight from an octave below, so it feels heavier.               |
| Width       | `width` | 0 ct to 60 ct                            | 0 ct    | A second voice slightly out of tune, for a thicker sound.       |
| Metal       | `metal` | 0.0 to 10.0                              | 0.0     | Rings like something struck: wood, then bell, then clang.       |
| Metal ratio | `ratio` | × 0.5 to × 8.0                           | × 2.0   | Which material rings. Whole numbers are musical.                |
| Vary        | `vary`  | ± 0 ct to ± 400 ct                       | ± 0 ct  | A small random pitch change, so repeats don't sound mechanical. |

### Click

The noise at the start: the part that feels like contact.

| Setting      | Key           | Range               | Default  | What it does                                                     |
| ------------ | ------------- | ------------------- | -------- | ---------------------------------------------------------------- |
| Click level  | `click`       | 0% to 100%          | 0%       | A burst of noise at the start: the part that feels like contact. |
| Click pitch  | `clickTone`   | 200 Hz to 12.00 kHz | 3.00 kHz | Low is a thud, high is a tick.                                   |
| Click length | `clickLength` | 1 ms to 400 ms      | 10 ms    | Short is a tap, long is a breath of air.                         |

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
| Clear edits | Beside Presets, once you've edited a sound               | Removes your edits to single sounds                      |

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
| Sound further away   | Raise Room, then Room size                                        |

---

Next: [The sounds](sounds.md)
