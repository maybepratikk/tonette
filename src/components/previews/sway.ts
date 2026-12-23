/**
 * How a card held at one edge sways. Its far edge is a weight on a spring to
 * the hand, with air dragging on it: it trails while the hand moves, and
 * comes back up once the hand stops. The grip takes out the wobble.
 */

/** From the hand to the weight, in px. */
const LENGTH = 150;
/** The spring: back up in about a third of a second. */
const STIFFNESS = 150;
/** The air, which is what makes it lean. */
const DRAG = 7;
/** How firmly it's held. With the air, just short of no swing past at all. */
const GRIP = 14;
/** How soon the hand is where the pointer is, which evens out its jumps. */
const FOLLOW = 20;
/** The furthest it leans, in radians. */
const MOST = 0.16;
const STEP = 1 / 240;

export type Sway = { hand: number; weight: number; speed: number };

/** A card that hangs still at `x`. */
export function stillAt(x: number): Sway {
  return { hand: x, weight: x, speed: 0 };
}

/** Moves the hand towards `x` for `seconds`, and the weight after it. */
export function moveHand(sway: Sway, x: number, seconds: number) {
  const steps = Math.max(1, Math.round(seconds / STEP));
  const step = seconds / steps;
  for (let i = 0; i < steps; i++) {
    const speed = (x - sway.hand) * FOLLOW;
    sway.hand += speed * step;
    const pull = (sway.hand - sway.weight) * STIFFNESS;
    const grip = (speed - sway.speed) * GRIP;
    sway.speed += (pull + grip - sway.speed * DRAG) * step;
    sway.weight += sway.speed * step;
  }
}

/** How far the weight is to the right of the hand, as an angle in radians. */
export function lean({ hand, weight }: Sway) {
  return MOST * Math.tanh((weight - hand) / LENGTH / MOST);
}

/** Whether the hand has reached `x` and the card hangs still. */
export function isStill(sway: Sway, x: number) {
  return (
    Math.abs(x - sway.hand) < 0.05 &&
    Math.abs(sway.weight - sway.hand) < 0.05 &&
    Math.abs(sway.speed) < 1
  );
}
