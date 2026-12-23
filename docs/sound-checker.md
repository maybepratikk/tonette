# The sound checker

[Tonette](../README.md) / The sound checker

The checker listens to all 44 sounds and tells you what would bother people. It renders each one and measures the finished audio instead of reading its settings, because two sounds with different settings can still sound the same.

## What it finds

| Problem   | What it means                                            | How it's fixed                                         |
| --------- | -------------------------------------------------------- | ------------------------------------------------------ |
| Too loud  | Louder than its limit for how often it plays             | Turns the volume down                                  |
| Too long  | Rings on past its limit                                  | Shortens the fade, the click, the room and the echo    |
| Too quiet | Under -42 dB, so nobody would notice it                  | Turns it up, and opens the filter if that isn't enough |
| Too sharp | Plays often, with most of its energy between 2 and 5 kHz | Turns the volume down                                  |
| Too alike | Hard to tell from another sound                          | Moves its pitch away from the others                   |

You can hear each problem, fix it on its own, or press **Fix all**. A fix is one step, so Undo takes it back.

## Limits

A sound you hear all day has to be shorter and quieter than one you hear once.

| Plays        | Loudest | Longest | Sounds                                                                                     |
| ------------ | ------- | ------- | ------------------------------------------------------------------------------------------ |
| Constantly   | -22 dB  | 0.25 s  | Tick, Type, Step, Digit, Progress                                                          |
| Often        | -18 dB  | 0.8 s   | Tap, Toggle, Select, Check, Open, Expand, Swipe, Lift, Drop, Copy, Undo, Send, Like, Count |
| Now and then | -13 dB  | 2 s     | Everything else                                                                            |

The limits come from measuring the original sounds, which have nothing to fix.

The five sliders for all sounds stay inside these limits by themselves. Changing a setting in the panel of one sound can go past them, for that sound and the ones linked to it, as that's your choice to make. The checker says when it does. Its fixes change only the sound they name, and keep it on the set's scale.

## Opposites

Some pairs would be misleading if they were mixed up, so they have to be further apart than the rest:

- Success from Failure, Error and Warning
- Error from Accept and Warning
- Failure from Warning and Complete
- Info from Warning
- Record from Stop, Connect from Disconnect, and Answer from Hang up

---

Next: [How it works](how-it-works.md)
