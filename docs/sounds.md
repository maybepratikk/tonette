# The sounds

[Tonette](../README.md) / The sounds

There are 44, in the seven groups you'll find on the site. The pictures are drawn from the sounds themselves, as they come before any changes.

<p align="center">
  <img src="images/sounds.png" alt="The waveform and length of all 44 sounds, grouped as pressing, writing, moving, opening, outcomes, waiting and people." width="960">
</p>

## Names and uses

The name in code is what you give to `play`. "Plays" is how often people are likely to hear it, which decides [how loud and long it should be](sound-checker.md#limits).

### Pressing

| Sound   | Name in code | Plays        | What it's for                                        |
| ------- | ------------ | ------------ | ---------------------------------------------------- |
| Tap     | `tap`        | Often        | A short press for any button                         |
| Toggle  | `toggle`     | Often        | A switch, lower when it turns off                    |
| Select  | `select`     | Often        | Lighter than a tap, for tabs and options             |
| Tick    | `tick`       | Constantly   | Each step of a slider, its pitch following the value |
| Step    | `step`       | Constantly   | A number going up or down                            |
| Like    | `like`       | Often        | A small pop that slides up                           |
| Rate    | `rate`       | Now and then | One star, each the next note of a scale              |
| Delete  | `delete`     | Now and then | A falling thud once something is gone                |
| Shutter | `shutter`    | Now and then | Two clicks of noise, like a camera                   |

### Writing

| Sound  | Name in code | Plays        | What it's for                                    |
| ------ | ------------ | ------------ | ------------------------------------------------ |
| Type   | `type`       | Constantly   | One key, a little different every time           |
| Check  | `check`      | Often        | Two rising notes for something finished          |
| Digit  | `digit`      | Constantly   | One digit of a passcode, each with its own pitch |
| Unlock | `unlock`     | Now and then | The lock opening after the last digit            |
| Copy   | `copy`       | Often        | Two quick clicks, one for each copy              |
| Undo   | `undo`       | Often        | A step back down, played higher for redo         |

### Moving

| Sound | Name in code | Plays        | What it's for                                     |
| ----- | ------------ | ------------ | ------------------------------------------------- |
| Lift  | `lift`       | Often        | Light, as you pick something up                   |
| Drop  | `drop`       | Often        | Heavy, as you put it down                         |
| Swipe | `swipe`      | Often        | A brush of air as the next one slides in          |
| Add   | `add`        | Now and then | A bright drop into a bag, lower when it comes out |

### Opening

| Sound  | Name in code | Plays        | What it's for                                         |
| ------ | ------------ | ------------ | ----------------------------------------------------- |
| Open   | `open`       | Often        | Slides up as a menu opens, lower as it closes         |
| Expand | `expand`     | Often        | Softer and shorter, for something that opens in place |
| Dialog | `dialog`     | Now and then | Low and slow, because it stops everything else        |

### Outcomes

| Sound       | Name in code  | Plays        | What it's for                                      |
| ----------- | ------------- | ------------ | -------------------------------------------------- |
| Success     | `success`     | Now and then | Three rising notes for when it went through        |
| Failure     | `failure`     | Now and then | Three heavy falling notes for when something broke |
| Warning     | `warning`     | Now and then | The same note twice, as nothing has gone wrong yet |
| Info        | `info`        | Now and then | One clear note that asks for nothing               |
| Accept      | `accept`      | Now and then | A quick yes, for a field that's right              |
| Error       | `error`       | Now and then | A short no, for one that isn't                     |
| Achievement | `achievement` | Now and then | Five notes climbing, for what's worth celebrating  |

### Waiting

| Sound     | Name in code | Plays        | What it's for                              |
| --------- | ------------ | ------------ | ------------------------------------------ |
| Progress  | `progress`   | Constantly   | One step of a bar, climbing as it fills    |
| Complete  | `complete`   | Now and then | Two warm notes when it's done              |
| Count     | `count`      | Often        | A beep for each second                     |
| Time's up | `alarm`      | Now and then | Four quick beeps at the end of a countdown |
| Refresh   | `refresh`    | Now and then | A sweep of noise, like something turning   |
| Record    | `record`     | Now and then | Goes up as a recording starts              |
| Stop      | `stop`       | Now and then | Goes down as it stops                      |

### People

| Sound      | Name in code | Plays        | What it's for                                   |
| ---------- | ------------ | ------------ | ----------------------------------------------- |
| Notify     | `notify`     | Now and then | Arrives on its own, so it rings a little longer |
| Send       | `send`       | Often        | A whoosh as your message leaves                 |
| Receive    | `receive`    | Now and then | Two soft notes as theirs lands                  |
| Ring       | `ring`       | Now and then | A call coming in, repeated until it's answered  |
| Answer     | `answer`     | Now and then | Lifts as you pick up                            |
| Hang up    | `hangup`     | Now and then | Falls away as you hang up                       |
| Connect    | `connect`    | Now and then | A wide leap up                                  |
| Disconnect | `disconnect` | Now and then | The same leap back down                         |

## Picking the right one

- **Actions are one note, outcomes are a few.** Pressing Save is a Tap. Whether the save worked is a Success or a Failure.
- **Up is yes, down is no.** Rising notes read as good news and falling ones as bad. Warning does neither.
- **Lower means off.** Play the same sound with `transpose: -5` for off, closed or back. A few stay on the scale with `-7` instead.
- **The more often it plays, the less of it there should be.** A sound you hear all day has to be short and quiet.

---

Next: [Designing a sound](designing-a-sound.md)
