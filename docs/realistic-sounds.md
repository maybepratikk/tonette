# Realistic sounds

[Tonette](../README.md) / Realistic sounds

How to make a sound that seems to come from a real thing, step by step, and the research behind each step. The code is in `src/lib/sound/struck`, and the preset Keys is made with it.

- [The steps](#the-steps)
- [The model](#the-model)
- [Values to start from](#values-to-start-from)
- [Where sources disagree](#where-sources-disagree)
- [How to judge one](#how-to-judge-one)
- [How the set works](#how-the-set-works)
- [What must not change](#what-must-not-change)
- [Sources](#sources)

## The steps

### 1. What happens?

Say it as a verb: press, release, latch, slide, land. Then list the touches. A key is a light touch on the way down, a landing, and a return. People judge a switch mostly by the louder of its two sounds, so make one of them lead [3].

### 2. What touches?

Two things push on each other for a moment. How long that takes is what we hear as hardness. The exact shape of the push hardly matters [1].

- Hard things touch for less than 0.2 ms, and soft ones for 1 ms or more.
- A harder hit is louder, and it touches for a little less time, so it's brighter too.
- Two hard things rattle: they separate and touch again within about 15 ms. Without that, a hard hit sounds too clean [1].

### 3. What rings?

Every object has its own pitches, called modes, and each fades on its own.

- **How fast it fades matters most.** It tells glass and steel from wood and plastic. Within each of those pairs, pitch does [2, 5].
- **High modes fade first,** in step with their pitch. The material sets how much is lost in each cycle [2]. Holding or mounting something takes away the same at every pitch, on top of that.

Most real things are more than one body. A key is a small hard cap in a large soft case.

### 4. What's around it?

A desk under it and a wall behind send it back within a few milliseconds, a little different in each ear. It's quiet, and without it a sound seems to be nowhere.

### 5. Does it fit?

What the sound says still comes from notes, rhythm and length, and those rules stay as they are: one scale and one beat, and [limits by how often it's heard](sound-checker.md#limits).

## The model

`model.ts` works a sound out one sample at a time, and knows nothing about keys. `strike` gives the left and right side.

1. **The push:** `1 - cos(2πt/T)` for `T` milliseconds. Its sum is the force, so changing the time changes the colour and not the strength.
2. **The ringing:** the push goes into every mode, `a · e^(-dt) · sin(2πft)`, all at once. There's no separate click.
3. **The fading:** `d = π · f · loss + held`. `loss` belongs to the material and `held` to how it's mounted.
4. **Every play is different,** as it is in the world: where it's hit, how hard, how long they touch, and when a key comes back. The pitches of an object stay the same, or it would seem to be another object.

Two more files make sounds with it:

- **`objects.ts` has the materials.** Each is what it's made of, what's around it, and what a press, a hit, a light touch and a slide are with it.
- **`jobs.ts` has the actions.** Each of the 44 jobs is a short list of touches with a time, a note and a force. Drop lands and bounces, Unlock has two teeth and a bolt, and Error is stopped so that nothing rings.

Where a material does a job better in its own way, `own` in `jobs.ts` says so. How loud each is gets worked out by listening to it.

## Values to start from

Every value is one of three kinds:

- **Measured:** someone measured it, and the number is in the source.
- **Worked out:** it follows from a measured number.
- **Ours:** no source has it. It was set by measuring what comes out, and then by ear.

| Value                              | We use                             | Kind               | What sources say                                                                                   |
| ---------------------------------- | ---------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------- |
| Loss of the cap, in each cycle     | 0.036, and 0.012 for Type and Drop | Ours, and measured | Keycap plastic (ABS) loses 0.011 to 0.012, read from a graph [4]. Acrylic loses 0.025 to 0.041 [5] |
| The cap that lands touches for     | 0.17 ms                            | Ours               | Acrylic on acrylic takes 0.15 ms [6]                                                               |
| From down to up                    | 84 ms                              | Measured           | A click takes about 100 ms, with two peaks 77 to 93 ms apart in one plot [7]                       |
| From touch to landing              | 5.5 ms                             | Ours               | About 7 ms in the same plot [7]                                                                    |
| The way up is quieter by           | 9 dB                               | Measured           | 9 dB on a laptop [8], and about 15 on two desktop keyboards [7, 9]                                 |
| Where it's strongest               | 3 to 4 kHz for Type and Drop       | Measured           | 3 to 3.7 kHz in the one published spectrum [7], and most is from 400 Hz to 12 kHz [9]              |
| Pitches of the cap and the case    | See `objects.ts`                   | Ours               | We found nobody who published them                                                                 |
| What a finger or a desk takes away | `held` in `objects.ts`             | Ours               | We found nothing                                                                                   |

`pnpm test` checks that the measured loss stays where it was measured.

**What makes a switch clear:** a short fade, and strength above about 3.5 kHz [3].

## Where sources disagree

- **Is fading the main clue to a material?** It is for glass and steel against wood and acrylic, which 88% of listeners told apart without a mistake. Within each pair it's mostly pitch [5]. An earlier study, with made-up sounds, found that fading counted about twice as much as pitch [2].
- **What annoys.** With plain tones, 400 Hz to 2 kHz confirms best, and 4 kHz and up annoys [10]. Another study wants a switch to be strong above 3.5 kHz [3]. Both can be true: a very short high click is clear, and a high tone that stays is tiring.

## How to judge one

A real sound isn't always a better one, so numbers can't decide. `pnpm test` checks that nothing clicks, clips, is cut off or plays the same twice, and that hard things are brighter than soft ones. It also plays all 44 jobs, and checks that every note is on the scale and that none is too loud, too long, too sharp or too like another.

Then ears decide. Keys was compared with older sounds in blind tests, without names, in a random order and equally loud. What lost was made again. **A measured value isn't always the one that sounds right:** the cap that loses what its plastic was measured to won 2 of 6 jobs, so only those two use it.

## How the set works

`sets.ts` has the set: what it's made of, the jobs another cap does better, and which preset it's closest to. A real sound has all of that preset's settings, plus `real`, which names what's struck, like `"key tap"`.

- **The settings change it from how it comes.** Twice the pitch is an octave up, half the decay rings half as long, and Strike is how hard the contact is. `real.ts` works that out.
- **Without this folder it still plays,** from its settings, as the preset it's closest to. That's how an app sounds until the rest has loaded, and an app without real sounds never loads it.
- **Every play is made ahead,** while the page has nothing else to do, so a press never waits for one.

## What must not change

- **Existing sounds stay as they are,** and so do the presets. Anything made this way needs a new name, and an app has to choose it. `package/pins/pinned.mjs` checks this for the settings, and `pinned.json` for what's played.
- **No audio files,** and nothing copied from anyone's recordings. Only measure recordings that we made or may use.
- **It has to stay quick.** On a recent Mac, working out a play mostly takes 1 to 3 ms. A phone will need more, so `real.ts` works them out ahead.

## Sources

1. Van den Doel, Kry and Pai, [FoleyAutomatic: Physically-based Sound Effects for Interactive Simulation and Animation](https://www.cs.mcgill.ca/~kry/pubs/foleyautomatic/foleyautomatic.pdf), 2001. Modes, the push and the rattle.
2. Klatzky, Pai and Krotkov, [Perception of Material from Contact Sounds](https://www.cs.ubc.ca/labs/lci/papers/docs2000/pai-KlaPai00.pdf), 2000. Fading as the clue to material.
3. Miyairi and others, [Improving tactile feedback during push switch operation using intelligible operating sound](https://www.jstage.jst.go.jp/article/jamdsm/16/5/16_2022jamdsm0053/_article/-char/en), 2022. What makes a switch clear.
4. Shin and others, [Damping properties of plastic with temperature variation](https://koreascience.or.kr/article/JAKO200520828254854.page), 2005, in Korean. What ABS loses, read from its graphs.
5. Giordano and McAdams, [Material identification of real impact sounds](https://brungio.github.io/BLG_SMC_2006_JASA.pdf), 2006. What real steel, glass, wood and acrylic plates lose, and what people take them for.
6. Giordano, [Sound source perception in impact sounds](https://mcgill.ca/mpcl/files/mpcl/giordano_2005_phdthesis.pdf), 2005, table 8.9. How long things touch.
7. Asonov and Agrawal, [Keyboard acoustic emanations](https://web.eecs.umich.edu/~genkin/teaching/fall2019/EECS598-12_files/kbdacoustic.pdf), 2004. The timing and the spectrum of a key.
8. Compagno and others, [Don't Skype & type](https://arxiv.org/abs/1609.09359), 2017. The timing of a laptop's key, read from a plot.
9. Zhuang, Zhou and Tygar, [Keyboard acoustic emanations revisited](https://people.eecs.berkeley.edu/~tygar/papers/Keyboard_Acoustic_Emanations_Revisited/tiss.preprint.pdf), 2005. Where the energy of a key is.
10. Altinsoy, [Perceptual features of everyday push button sounds and audiotactile interaction](https://www.jstage.jst.go.jp/article/ast/41/1/41_E19205/_pdf), 2020. Which button sounds confirm, please and annoy.
