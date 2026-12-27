import type { Sounds } from "../sound/match";
import type { SoundId } from "../sound/sounds";
import { only, same, workOf, type Work } from "./saved";

// What undo and redo go back and forth through, and what counts as one change.
// It knows no page and no clock: whoever has those says what time it is.

/** What's said about a change. */
export interface About {
  /** The change, as in "Undo Tap pitch". */
  label: string;
  /** What the panel shows for it. Left out, it stays where it is. */
  about?: SoundId | "all";
  /** The same for a part of an app, by its name. */
  part?: string;
  /** Whether the checker made it. */
  fix?: boolean;
}

/** The work on the other side of one change. */
export interface Step extends Work, About {}

export interface Steps {
  /** The changes undo goes back through, the latest one last. */
  past: Step[];
  /** The changes redo brings back, the next one last. */
  future: Step[];
}

/** The sounds that come out of the work. */
export interface Made {
  /** The set as it came, with the sliders for all sounds. */
  own: Sounds;
  /** That, after the linked changes. */
  set: Sounds;
  /** What plays: the set, with what's different about single sounds. */
  sounds: Sounds;
}

/** Everything that a change changes. */
export interface Kept extends Work, Made, Steps {}

export const aboutOf = only<About>({
  label: true,
  about: true,
  part: true,
  fix: true,
});

const madeOf = only<Made>({ own: true, set: true, sounds: true });

// How many changes can be undone.
const STEPS = 100;

// One drag is one change, however many values it goes through. So is a run of
// key presses on the same control, and a double-click. In milliseconds.
const PAUSE = 800;
const DOUBLE = 400;

const isSame = (a: Work, b: Work) => same(workOf(a), workOf(b));

/** The same where only what plays counts, not how it's said for one sound. */
const playsSame = (a: Work & Made, b: Work & Made) =>
  isSame({ ...a, edits: {} }, { ...b, edits: {} }) && same(a.sounds, b.sounds);

/** Tells which changes are one. `S` is what's there at a moment. */
export function makeHistory<S extends Kept>() {
  let press = 0;
  let pressedAt = -DOUBLE;
  let pressed = false;
  let stream: {
    control: string;
    press: number;
    time: number;
    /** Everything as it was when the drag began. */
    start: S;
  } | null = null;

  /** Where a drag began, if this is still the same one. */
  const startOf = (control: string | undefined, time: number) =>
    stream?.control === control &&
    stream?.press === press &&
    (pressed || time - stream.time < PAUSE)
      ? stream.start
      : null;

  function end() {
    stream = null;
  }

  return {
    startOf,
    /** The next change is one of its own. */
    end,

    pressDown(time: number) {
      if (time - pressedAt > DOUBLE) press++;
      pressedAt = time;
      pressed = true;
    },

    letGo() {
      pressed = false;
    },

    /**
     * What there is after a change from `now` to `next`. Nothing if that's the
     * same. `control` is what's being dragged.
     */
    change(
      now: S,
      next: Work & Made,
      { control, ...about }: About & { control?: string },
      time: number,
    ): Kept | undefined {
      const start = startOf(control, time);
      if (start && playsSame(start, next)) {
        // Dragged back to where it started: nothing happened.
        end();
        const { past, future } = start;
        return { ...workOf(start), ...madeOf(start), past, future };
      }
      if (!start && isSame(now, next)) return;
      stream = control ? { control, press, time, start: start ?? now } : null;
      const { past, future } = now;
      return {
        ...workOf(next),
        ...madeOf(next),
        ...(start
          ? { past, future }
          : {
              past: [...past, { ...workOf(now), ...about }].slice(-STEPS),
              future: [],
            }),
      };
    },

    /** One change back, or forward again. Nothing if there's none. */
    step(now: S, from: keyof Steps, to: keyof Steps) {
      const taken = now[from].at(-1);
      if (!taken) return;
      end();
      const steps: Steps = { past: now.past, future: now.future };
      steps[from] = now[from].slice(0, -1);
      steps[to] = [...now[to], { ...workOf(now), ...aboutOf(taken) }];
      return { work: workOf(taken), about: aboutOf(taken), steps };
    },
  };
}
