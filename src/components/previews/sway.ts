/**
 * How a card held at one edge sways. Its far edge is a weight on a spring to
 * the hand, with air dragging on it: it trails while the hand moves, and
 * swings past and settles once the hand stops.
 */

/** From the hand to the weight, in px. */
const LENGTH = 150;
/** The spring, for a swing of about half a second. */
const STIFFNESS = 130;
/** The air. Low enough to swing past once or twice. */
const DRAG = 7;
/** The furthest it leans, in radians. */
const MOST = 0.21;
const STEP = 1 / 240;

export type Sway = { hand: number; weight: number; speed: number };

/** A card that hangs still at `x`. */
export function stillAt(x: number): Sway {
  return { hand: x, weight: x, speed: 0 };
}

/** Moves the hand to `x` over `seconds`, and the weight after it. */
export function moveHand(sway: Sway, x: number, seconds: number) {
  const steps = Math.max(1, Math.round(seconds / STEP));
  const step = seconds / steps;
  const from = sway.hand;
  for (let i = 1; i <= steps; i++) {
    const hand = from + ((x - from) * i) / steps;
    sway.speed += ((hand - sway.weight) * STIFFNESS - sway.speed * DRAG) * step;
    sway.weight += sway.speed * step;
  }
  sway.hand = x;
}

/** How far the weight is to the right of the hand, as an angle in radians. */
export function lean({ hand, weight }: Sway) {
  return MOST * Math.tanh((weight - hand) / LENGTH / MOST);
}

export function isStill(sway: Sway) {
  return Math.abs(sway.weight - sway.hand) < 0.05 && Math.abs(sway.speed) < 1;
}
