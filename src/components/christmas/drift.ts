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
}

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
  private before: Hand | undefined;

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
    this.restless = grown < 0.998 || most > 0.15;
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

  /** Takes the snow from under a ball that comes past, and gives it to it. */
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
      });
  }

  /** Moves a ball over the snow, a few pixels at a time. */
  private roll(ball: Ball, by: number) {
    const way = Math.sign(by);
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
        ball.speed = 0;
        break;
      }
      ball.x = to;
      ball.angle += went / ball.radius;
      this.dig(ball, way, step);
      // Others in the way are pushed along.
      for (const other of this.balls) {
        if (other === ball) continue;
        const apart = other.x - ball.x;
        const close = (ball.radius + other.radius) * 0.97 - Math.abs(apart);
        if (close <= 0 || Math.sign(apart) !== way) continue;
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
    this.touch(ball.x, reachOf(ball));
  }

  /** The ball someone points at. */
  private ballAt({ x, y }: Hand) {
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
      this.touch(crumb.x, 4);
      crumb.up -= 620 * seconds;
      crumb.x += crumb.across * seconds;
      crumb.y += crumb.up * seconds;
      this.touch(crumb.x, 4);
    }
    this.crumbs = this.crumbs.filter(
      ({ x, y }) => x > 0 && x < this.width && y > this.heightAt(x, 0) - 1,
    );
  }
}
