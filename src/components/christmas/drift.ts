// The snow along the bottom of the window: how high it lies, and what happens
// to it when it's rolled up. Heights are in pixels, from the bottom up, one for
// every pixel across. What it looks like is in paint-snow.ts.

/** Mounds one behind the other, from the back: where across, and how high. */
const MOUNDS: readonly (readonly [at: number, height: number])[][] = [
  [
    [-0.03, 62],
    [0.06, 66],
    [0.16, 50],
    [0.27, 34],
    [0.39, 40],
    [0.5, 30],
    [0.625, 36],
    [0.735, 58],
    [0.83, 64],
    [0.92, 52],
    [1.03, 70],
  ],
  [
    [-0.03, 84],
    [0.04, 76],
    [0.14, 46],
    [0.25, 22],
    [0.36, 6],
    [0.45, -16],
    [0.56, -18],
    [0.64, -10],
    [0.72, 8],
    [0.82, 24],
    [0.91, 48],
    [0.97, 74],
    [1.03, 88],
  ],
  [
    [-0.03, -30],
    [0.24, -26],
    [0.33, -4],
    [0.4, 12],
    [0.49, 24],
    [0.58, 22],
    [0.68, 10],
    [0.77, -8],
    [0.85, -26],
    [1.03, -30],
  ],
];

/** How many balls there can be. After that the oldest falls apart. */
const BALLS = 3;
/** Seconds that a ball lies there before it does so by itself. */
const LASTS = 30;
/** Seconds that the pieces of one lie there, at most. */
const LIES = 14;
/** Seconds that it takes the snow to fill most of what was dug. */
const FILLS = 26;
/** The steepest that snow lies. */
const STEEP = 1.25;

export interface Ball {
  x: number;
  radius: number;
  /** The height of its lowest point. */
  floor: number;
  angle: number;
  /** Pixels a second, when nobody has it. */
  speed: number;
  held: boolean;
  /** Seconds since it last moved. */
  rested: number;
}

export interface Crumb {
  x: number;
  y: number;
  across: number;
  up: number;
  size: number;
  /** How much snow it leaves where it lands. */
  snow: number;
  /** Which way round it is, and how fast it turns. */
  turn: number;
  spin: number;
}

/** A piece that lies on the snow, until that has taken it in. */
export interface Piece {
  x: number;
  /** How far in front of the edge, from 0 to 1. */
  near: number;
  size: number;
  turn: number;
  /** Seconds until it's gone. */
  left: number;
}

/** Powder that hangs in the air for a moment. */
export interface Puff {
  x: number;
  y: number;
  across: number;
  up: number;
  size: number;
  /** From 0, and gone at 1. */
  age: number;
}

/** What there is to hear, and where across. */
export type Heard = { x: number } & (
  | {
      /** A ball rolled this far, over this much snow. */
      kind: "roll";
      far: number;
      dug: number;
      radius: number;
      /** Pixels a second. */
      speed: number;
      angle: number;
    }
  /** It ran into another, or the side of the window. */
  | { kind: "knock"; radius: number; speed: number }
  | { kind: "burst"; radius: number }
  /** A piece of one came down. */
  | { kind: "land"; size: number; speed: number }
);

/** Where someone points, with the height from the bottom of the window. */
export interface Hand {
  x: number;
  y: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** How far from its middle a ball shows, with its shadow. */
const reachOf = ({ radius }: Ball) => radius * 1.9 + 10;

/** A line through the points that bends smoothly, for every pixel across. */
function through(
  points: readonly (readonly [number, number])[],
  width: number,
  tall: number,
  count: number,
) {
  const slope = (i: number) => {
    const a = points[Math.max(i - 1, 0)];
    const b = points[Math.min(i + 1, points.length - 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  const heights = new Float32Array(count);
  let i = 0;
  for (let x = 0; x < count; x++) {
    const at = x / width;
    while (i < points.length - 2 && at > points[i + 1][0]) i++;
    const [from, start] = points[i];
    const [to, end] = points[i + 1];
    const wide = to - from;
    const t = (at - from) / wide;
    const s = 1 - t;
    heights[x] =
      tall *
      (s * s * (1 + 2 * t) * start +
        t * t * (3 - 2 * t) * end +
        t * s * wide * (s * slope(i) - t * slope(i + 1)));
  }
  return heights;
}

export class Drift {
  /** How high each mound is now, from the back. */
  readonly layers: Float32Array[];
  /** The highest of them. */
  readonly top: Float32Array;
  balls: Ball[] = [];
  crumbs: Crumb[] = [];
  puffs: Puff[] = [];
  pieces: Piece[] = [];
  /** What the last step made a sound with. */
  heard: Heard[] = [];
  /** What the last step changed at once, from left to right. */
  touched: [from: number, to: number][] = [];
  /** Whether it's still growing or filling up somewhere. */
  restless = true;

  private readonly full: Float32Array[];
  /** What was dug out of each, or put on it. */
  private readonly moved: Float32Array[];
  private readonly count: number;
  private readonly largest: number;
  private travelled = 0;
  /** Heard with the next step, as a press comes between two. */
  private broken: Heard[] = [];
  private before: Hand | undefined;
  /** Which are up against something, so they only knock once. */
  private readonly against = new WeakSet<Ball>();

  constructor(
    readonly width: number,
    /** How long it has snowed, in seconds. */
    public age: number,
  ) {
    this.count = Math.ceil(width) + 1;
    const tall = clamp(0.5 + width / 2600, 0.64, 1.1);
    this.largest = clamp(width / 14, 28, 46);
    this.full = MOUNDS.map((mound) => through(mound, width, tall, this.count));
    this.layers = this.full.map(() => new Float32Array(this.count));
    this.moved = this.full.map(() => new Float32Array(this.count));
    this.top = new Float32Array(this.count);
    this.settle(0);
  }

  /** How much of it has fallen by now: some already, and most in a minute. */
  private get grown() {
    return 1 - 0.62 * Math.exp(-this.age / 24);
  }

  /** The height around here. */
  heightAt(x: number, around = 2) {
    let sum = 0;
    for (let i = -around; i <= around; i++)
      sum += this.top[clamp(Math.round(x) + i, 0, this.count - 1)];
    return sum / (2 * around + 1);
  }

  /** Works out the heights, after this many seconds of snow. */
  private settle(seconds: number) {
    const { grown, count, top } = this;
    const dusting = 3 * (1 - grown);
    const left = Math.exp(-seconds / FILLS);
    let most = 0;
    top.fill(-100);
    this.layers.forEach((layer, k) => {
      const full = this.full[k];
      const moved = this.moved[k];
      for (let i = 0; i < count; i++) {
        moved[i] *= left;
        most = Math.max(most, Math.abs(moved[i]));
        layer[i] = full[i] * grown + dusting + moved[i];
      }
      // What's too steep slides down, a little at a time.
      for (let i = 1; i < count; i++) {
        const step = layer[i] - layer[i - 1];
        const over = Math.abs(step) - STEEP;
        if (over <= 0 || Math.max(layer[i], layer[i - 1]) < 0) continue;
        const slides = Math.sign(step) * over * 0.3;
        layer[i] -= slides;
        moved[i] -= slides;
        layer[i - 1] += slides;
        moved[i - 1] += slides;
      }
      for (let i = 0; i < count; i++) top[i] = Math.max(top[i], layer[i]);
    });
    this.restless = grown < 0.998 || most > 0.15 || !!this.pieces.length;
  }

  private touch(x: number, around: number) {
    this.touched.push([x - around, x + around]);
  }

  /** Puts this much snow down, most of it in the middle. */
  private drop(x: number, area: number, spread: number) {
    const reach = Math.ceil(spread * 2.5);
    this.touch(x, reach);
    const from = Math.max(0, Math.round(x) - reach);
    const to = Math.min(this.count - 1, Math.round(x) + reach);
    for (let i = from; i <= to; i++) {
      const more =
        (area / (spread * 2.5066)) *
        Math.exp(-((i - x) ** 2) / (2 * spread * spread));
      // On what's highest there, and less on what only just isn't.
      const { [i]: top } = this.top;
      this.layers.forEach((layer, k) => {
        const part = more * Math.exp((layer[i] - top) / 5);
        this.moved[k][i] += part;
        layer[i] += part;
      });
      this.top[i] = top + more;
    }
  }

  /**
   * Takes the snow from under a ball that comes past, and gives it to it. Tells
   * how much that was.
   */
  private dig(ball: Ball, way: number, step: number) {
    const { x, radius } = ball;
    const ahead = this.heightAt(x + way * (radius + 3));
    const here = clamp(Math.round(x), 0, this.count - 1);
    const whole = Math.max(...this.full.map((full) => full[here]));
    const least = Math.min(ahead, Math.max(3, whole * this.grown * 0.32));
    const aim = Math.max(least, ahead - (1.3 + radius * 0.16));
    ball.floor += (aim - ball.floor) * Math.min(1, step / (radius * 0.7 + 3));

    let dug = 0;
    const from = Math.max(0, Math.ceil(x - radius));
    const to = Math.min(this.count - 1, Math.floor(x + radius));
    for (let i = from; i <= to; i++) {
      // A little higher, as the ball isn't perfectly round.
      const level =
        ball.floor +
        radius -
        Math.sqrt(radius * radius - (i - x) ** 2) +
        Math.min(0.6 + radius * 0.035, Math.abs(i - x) * 0.2);
      if (this.top[i] <= level) continue;
      dug += this.top[i] - level;
      this.top[i] = level;
      this.layers.forEach((layer, k) => {
        if (layer[i] <= level) return;
        this.moved[k][i] += level - layer[i];
        layer[i] = level;
      });
    }

    // It packs together as it goes on.
    const area = Math.PI * radius * radius + dug * 0.8;
    ball.radius = Math.min(Math.sqrt(area / Math.PI), this.largest);
    const over = area - Math.PI * ball.radius ** 2;
    if (over > 0) {
      // One that's as large as it gets ploughs: the snow goes to both sides.
      const lies = this.heightAt(x - way * radius * 1.5);
      if (lies < whole + 14) this.drop(x - way * radius * 1.4, over * 0.6, 9);
    }
    if (radius > 5 && Math.random() < dug * 0.012 && this.crumbs.length < 40)
      this.crumbs.push({
        x: x - way * radius * (0.3 + Math.random() * 0.6),
        y: ball.floor + radius * (0.2 + Math.random() * 0.9),
        across: -way * Math.random() * 70 + ball.speed * 0.25,
        up: 40 + Math.random() * 130,
        size: 0.5 + Math.random() ** 2 * 1.4,
        snow: 0,
        turn: Math.random() * 6,
        spin: 0,
      });
    return dug;
  }

  /** Says once that it ran into something, if that was hard enough to hear. */
  private knock(ball: Ball) {
    const speed = Math.abs(ball.speed);
    if (!this.against.has(ball) && speed > 90)
      this.heard.push({ kind: "knock", x: ball.x, radius: ball.radius, speed });
    this.against.add(ball);
  }

  /** Moves a ball over the snow, a few pixels at a time. */
  private roll(ball: Ball, by: number) {
    const way = Math.sign(by);
    const start = ball.x;
    let dug = 0;
    let free = true;
    this.touch(ball.x, reachOf(ball));
    for (let left = Math.abs(by); left > 0; left -= 3) {
      const step = Math.min(left, 3);
      const to = clamp(
        ball.x + way * step,
        ball.radius * 0.7,
        this.width - ball.radius * 0.7,
      );
      const went = to - ball.x;
      if (!went) {
        this.knock(ball);
        free = false;
        ball.speed = 0;
        break;
      }
      ball.x = to;
      ball.angle += went / ball.radius;
      dug += this.dig(ball, way, step);
      // Others in the way are pushed along.
      for (const other of this.balls) {
        if (other === ball) continue;
        const apart = other.x - ball.x;
        const close = (ball.radius + other.radius) * 0.97 - Math.abs(apart);
        if (close <= 0 || Math.sign(apart) !== way) continue;
        this.knock(ball);
        free = false;
        const was = other.x;
        other.x = clamp(
          other.x + way * close,
          other.radius * 0.7,
          this.width - other.radius * 0.7,
        );
        other.angle += (other.x - was) / other.radius;
        other.speed = ball.speed * 0.7;
        other.rested = 0;
        this.dig(other, way, close);
        // One against the edge holds this one back too.
        if (other.x === was) ball.x -= went;
        this.touch(other.x, reachOf(other) + close);
      }
    }
    if (free) this.against.delete(ball);
    this.touch(ball.x, reachOf(ball));
    this.heard.push({
      kind: "roll",
      x: ball.x,
      far: Math.abs(ball.x - start),
      dug,
      radius: ball.radius,
      speed: Math.abs(ball.speed),
      angle: ball.angle,
    });
  }

  /** The ball that a press here is for, which can be a little beside it. */
  pressed(hand: Hand) {
    return (
      this.ballAt(hand) ??
      this.balls.find(
        ({ held, x, radius }) =>
          held && Math.abs(hand.x - x) < radius + 9 && this.reaches(hand),
      )
    );
  }

  /** Breaks one into the snow it was made of, which falls where it falls. */
  burst(ball: Ball) {
    const { x, radius, floor, speed } = ball;
    this.balls = this.balls.filter((other) => other !== ball);
    this.travelled = 0;
    this.broken.push({ kind: "burst", x, radius });
    this.touch(x, reachOf(ball));

    const middle = floor + radius;
    const count = clamp(Math.round(radius * radius * 0.13 + 14), 16, 250);
    const hard = 0.55 + (0.45 * radius) / this.largest;
    const sizes = Array.from(
      { length: count },
      // Mostly fine, with a few lumps.
      () => 0.6 + Math.random() ** 3.5 * (1 + radius * 0.075),
    );
    const all = sizes.reduce((sum, size) => sum + size * size, 0);
    const area = Math.PI * radius * radius * 0.65;
    for (const size of sizes) {
      const way = Math.random() * 2 * Math.PI;
      const out = Math.sqrt(Math.random());
      // The outside flies furthest, and lumps are lazier than crumbs.
      const fast =
        (70 + 230 * out * Math.random() ** 0.6) * hard * (1.15 - size * 0.08);
      this.crumbs.push({
        x: x + Math.cos(way) * out * radius * 0.9,
        y: middle + Math.sin(way) * out * radius * 0.9,
        across: Math.cos(way) * fast + clamp(speed, -500, 500) * 0.35,
        up: Math.sin(way) * fast * 0.75 + (60 + 110 * Math.random()) * hard,
        size,
        snow: (area * size * size) / all,
        turn: Math.random() * 6,
        spin: ((Math.random() - 0.5) * 22) / size,
      });
    }
    for (let i = 0; i < 5 + radius / 5; i++) {
      const way = Math.random() * 2 * Math.PI;
      const fast = (20 + 70 * Math.random()) * hard;
      this.puffs.push({
        x: x + Math.cos(way) * radius * 0.5,
        y: middle + Math.sin(way) * radius * 0.5,
        across: Math.cos(way) * fast + speed * 0.15,
        up: Math.sin(way) * fast * 0.6 + 18,
        size: radius * (0.45 + 0.4 * Math.random()) + 3,
        age: Math.random() * 0.2,
      });
    }
  }

  /** The ball someone points at. */
  ballAt({ x, y }: Hand) {
    return this.balls.findLast(
      (ball) =>
        Math.hypot(x - ball.x, y - ball.floor - ball.radius) < ball.radius + 9,
    );
  }

  /** Whether that's in the snow, or on a ball. */
  reaches(hand: Hand) {
    return hand.y < this.heightAt(hand.x) + 10 || !!this.ballAt(hand);
  }

  private take(hand: Hand) {
    const lying = this.ballAt(hand);
    if (lying) {
      lying.held = true;
      return;
    }
    const resting = this.balls.filter(({ rested }) => rested < LASTS);
    if (resting.length >= BALLS) resting[0].rested = LASTS;
    this.balls.push({
      x: hand.x,
      radius: 2.5,
      floor: this.heightAt(hand.x) - 1.5,
      angle: Math.random() * 6,
      speed: 0,
      held: true,
      rested: 0,
    });
  }

  /** Moves on by this many seconds, with someone's hand in it or not. */
  step(seconds: number, hand: Hand | undefined) {
    this.touched = [];
    this.heard = this.broken;
    this.broken = [];
    this.age += seconds;
    this.settle(seconds);

    const held = this.balls.find((ball) => ball.held);
    if (held) {
      const above = hand ? hand.y - held.floor - held.radius * 2 : Infinity;
      if (!hand || above > 40) {
        held.held = false;
        held.speed = clamp(held.speed, -700, 700);
      } else {
        const by = clamp(
          (hand.x - held.x) * (1 - Math.exp(-seconds * 17)),
          -3000 * seconds,
          3000 * seconds,
        );
        held.speed = by / seconds;
        if (Math.abs(by) > 0.05) this.roll(held, by);
      }
    } else if (hand && this.reaches(hand)) {
      this.travelled += Math.abs(hand.x - (this.before?.x ?? hand.x));
      if (this.travelled > 6) this.take(hand);
    } else this.travelled = 0;
    if (this.balls.some((ball) => ball.held)) this.travelled = 0;
    this.before = hand && { ...hand };

    for (const ball of this.balls) {
      if (ball.held) {
        ball.rested = 0;
        continue;
      }
      ball.speed *= Math.exp(-seconds * 2.4);
      if (Math.abs(ball.speed) > 5) {
        ball.rested = 0;
        this.roll(ball, ball.speed * seconds);
        continue;
      }
      ball.speed = 0;
      ball.rested += seconds;
      if (ball.rested < LASTS) continue;
      // It falls apart, and what it was made of lies there.
      this.touch(ball.x, reachOf(ball));
      const area = Math.PI * ball.radius ** 2;
      const left = Math.max(0, area * Math.exp(-seconds / 1.4) - seconds * 20);
      this.drop(ball.x, (area - left) * 0.8, ball.radius * 0.9 + 6);
      ball.radius = Math.sqrt(left / Math.PI);
    }
    this.balls = this.balls.filter(({ radius }) => radius > 1.5);

    for (const crumb of this.crumbs) {
      this.touch(crumb.x, 8);
      // The air holds back what's fine.
      const held = Math.exp((-seconds * 1.1) / crumb.size);
      crumb.across *= held;
      crumb.up = crumb.up * held - 620 * seconds;
      crumb.x += crumb.across * seconds;
      crumb.y += crumb.up * seconds;
      crumb.turn += crumb.spin * seconds;
      this.touch(crumb.x, 8);
    }
    this.crumbs = this.crumbs.filter((crumb) => {
      const { x, y, up, size, snow } = crumb;
      if (x < 0 || x > this.width) return false;
      if (up > 0 || y > this.heightAt(x, 0) - 1) return true;
      if (snow) {
        this.drop(x, snow, 13 + size * 5);
        const left = LIES * (0.4 + 0.6 * Math.random());
        const near = Math.random();
        this.pieces.push({ x, near, size, turn: crumb.turn, left });
        this.heard.push({ kind: "land", x, size, speed: -up });
      }
      return false;
    });

    // They sink in, or a ball that comes past takes them along.
    this.pieces = this.pieces.filter((piece) => {
      piece.left -= seconds;
      const taken = this.balls.some(
        ({ x, radius, speed }) => speed && Math.abs(piece.x - x) < radius * 0.8,
      );
      return piece.left > 0 && !taken;
    });

    for (const puff of this.puffs) {
      this.touch(puff.x, puff.size * 2.2);
      const held = Math.exp(-seconds * 3.2);
      puff.across *= held;
      puff.up = puff.up * held - 14 * seconds;
      puff.x += puff.across * seconds;
      puff.y += puff.up * seconds;
      puff.age += seconds / 0.75;
      this.touch(puff.x, puff.size * 2.2);
    }
    this.puffs = this.puffs.filter(({ age }) => age < 1);
  }
}
