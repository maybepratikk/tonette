import { ball as ballColours, flake, mounds, shade } from "./colours";
import type { Ball, Drift } from "./drift";

// Draws the snow that lies along the bottom, a pixel at a time. The light comes
// from the top left. Only what changed is drawn again.

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** The same numbers every time, so the snow never flickers as it's redrawn. */
function randomly(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Uneven, from about -1 to 1, and it goes on at its edges where it began. */
function clouds(
  width: number,
  height: number,
  across: number,
  down: number,
  octaves: number,
  seed: number,
) {
  const random = randomly(seed);
  const all = new Float32Array(width * height);
  let level = 0.6;
  for (let o = 0; o < octaves; o++) {
    const wide = across << o;
    const high = down << o;
    const grid = Float32Array.from(
      { length: wide * high },
      () => random() * 2 - 1,
    );
    for (let y = 0; y < height; y++) {
      const v = (y / height) * high;
      const row = Math.floor(v);
      const fy = smooth(v - row);
      const above = row * wide;
      const below = ((row + 1) % high) * wide;
      for (let x = 0; x < width; x++) {
        const u = (x / width) * wide;
        const left = Math.floor(u);
        const right = (left + 1) % wide;
        const fx = smooth(u - left);
        all[y * width + x] +=
          level *
          ((grid[above + left] * (1 - fx) + grid[above + right] * fx) *
            (1 - fy) +
            (grid[below + left] * (1 - fx) + grid[below + right] * fx) * fy);
      }
    }
    level *= 0.55;
  }
  return all;
}

/** What fades away under something, looked up as it's needed for every pixel. */
function fading(over: number) {
  const table = Float32Array.from({ length: 512 }, (_, i) =>
    Math.exp(-i / 4 / over),
  );
  return (pixels: number) => table[Math.min(511, (pixels * 4) | 0)];
}
const lightFades = fading(13);
const crestFades = fading(2.6);
const shadeFades = fading(5);

const WIDE = 1024;
const HIGH = 256;

interface Textures {
  /** Its soft hollows, lit from the left. */
  relief: Float32Array;
  lumps: Float32Array;
  grain: Float32Array;
}

function weave(scale: number): Textures {
  const across = Math.round(WIDE / scale / 85);
  const down = Math.max(2, Math.round(HIGH / scale / 32));
  const soft = clouds(WIDE, HIGH, across, down, 4, 12);
  const relief = new Float32Array(WIDE * HIGH);
  const step = Math.round(3 * scale);
  for (let y = 0; y < HIGH; y++)
    for (let x = 0; x < WIDE; x++) {
      const i = y * WIDE + x;
      const beside = soft[y * WIDE + ((x + step) % WIDE)];
      const under = soft[((y + step) % HIGH) * WIDE + x];
      const hollow = Math.min(0, soft[i] - 0.05);
      relief[i] = hollow * 46 + (soft[i] * 2 - beside - under) * 34;
    }
  const random = randomly(3);
  const grain = Float32Array.from({ length: HIGH * HIGH }, () => {
    const at = random();
    // Now and then one catches the light.
    return at > 0.9982 ? 70 : (random() + random() - 1) * 15;
  });
  return { relief, lumps: clouds(HIGH, HIGH, 5, 5, 4, 5), grain };
}

/** Made once for each kind of screen, not again as a window is resized. */
const woven = new Map<number, Textures>();

export class SnowPainter {
  private readonly relief: Float32Array;
  private readonly lumps: Float32Array;
  private readonly grain: Float32Array;
  private readonly rows: number;
  /** How uneven a ball is, all the way round. */
  private readonly rim: Float32Array;
  private readonly spare = document.createElement("canvas");

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly drift: Drift,
    height: number,
    private readonly scale: number,
  ) {
    this.rows = Math.round(height * scale);
    const textures = woven.get(scale) ?? weave(scale);
    woven.set(scale, textures);
    this.relief = textures.relief;
    this.lumps = textures.lumps;
    this.grain = textures.grain;
    this.rim = Float32Array.from({ length: HIGH * 4 }, (_, i) => {
      const round = (i / HIGH / 4) * 2 * Math.PI;
      const row = Math.floor(HIGH / 2 + 58 * Math.sin(round));
      return this.lumps[
        row * HIGH + Math.floor(HIGH / 2 + 58 * Math.cos(round))
      ];
    });
  }

  /** How uneven a mound's edge is there, in pixels. */
  private rough(x: number, k: number) {
    const at = (row: number, by: number) =>
      this.lumps[row * HIGH + (Math.floor(x * by + k * 91) & (HIGH - 1))];
    return at(20 + k * 60, 0.7) * 1.7 + at(200 - k * 50, 3.1) * 0.9;
  }

  /** The colour of a mound this far under its surface, into `into`. */
  private colour(
    into: Float32Array,
    k: number,
    under: number,
    deep: number,
    slope: number,
    x: number,
    y: number,
  ) {
    const [crest, foot] = mounds[k];
    const down = clamp(under / deep, 0, 1);
    const t = down * (1.6 - 0.6 * down);
    const light =
      this.relief[(y & (HIGH - 1)) * WIDE + ((x + k * 377) & (WIDE - 1))] *
        clamp(under / 9, 0.15, 1) +
      this.grain[(y & (HIGH - 1)) * HIGH + ((x + k * 53) & (HIGH - 1))] +
      slope * 46 * lightFades(under) +
      13 * crestFades(under);
    for (let c = 0; c < 3; c++)
      into[c] =
        crest[c] +
        (foot[c] - crest[c]) * t +
        // What's in the shade is a little blue.
        (light < 0 ? light * (1 - c * 0.09) : light);
  }

  /**
   * A ball has sunk in a little, so some snow is in front of it: which mound
   * that's part of, and how high it is there.
   */
  private front({ x, radius, floor }: Ball) {
    const { layers } = this.drift;
    const last = layers[0].length - 1;
    let mound = 0;
    layers.forEach((layer, k) => {
      if (layer[clamp(Math.round(x), 0, last)] > floor - 4) mound = k;
    });
    const layer = layers[mound];
    const reach = radius * 0.85;
    const high = floor + 0.8 + radius * 0.07;
    const height = (at: number) => {
      const near = 1 - Math.abs(at - x) / reach;
      if (near <= 0) return -Infinity;
      const own = layer[clamp(Math.round(at), 0, last)];
      const more = Math.max(0, high - own);
      return own + more * smooth(Math.min(1, near * 1.7));
    };
    return { mound, height };
  }

  /** Draws everything between these two again. */
  paint(from: number, to: number) {
    const { ctx, drift, scale, rows } = this;
    const balls = drift.balls
      .filter(
        ({ x, radius }) => Math.abs(x - from) < radius * 1.9 + (to - from),
      )
      .map((ball) => ({ ball, front: this.front(ball) }));
    const left = clamp(Math.floor(from * scale), 0, ctx.canvas.width);
    const right = clamp(Math.ceil(to * scale), 0, ctx.canvas.width);
    const wide = right - left;
    if (wide <= 0) return;
    const image = ctx.createImageData(wide, rows);
    const { data } = image;
    const count = drift.layers.length;
    const last = drift.top.length - 1;
    const edge = new Float32Array(count);
    const slope = new Float32Array(count);
    const mix = new Float32Array(3);
    const one = new Float32Array(3);

    for (let column = 0; column < wide; column++) {
      const px = left + column;
      const x = px / scale;
      const i = Math.min(Math.floor(x), last);
      const next = Math.min(i + 1, last);
      let highest = 0;
      for (let k = 0; k < count; k++) {
        const layer = drift.layers[k];
        edge[k] =
          layer[i] + (layer[next] - layer[i]) * (x - i) + this.rough(x, k);
        slope[k] = clamp(
          (layer[Math.min(i + 4, last)] - layer[Math.max(i - 4, 0)]) / 8,
          -1.3,
          1.3,
        );
      }
      for (const { front } of balls)
        edge[front.mound] = Math.max(
          edge[front.mound],
          front.height(x) + this.rough(x, front.mound),
        );
      for (const at of edge) highest = Math.max(highest, at);
      const start = Math.max(0, rows - Math.ceil((highest + 1) * scale));
      for (let row = start; row < rows; row++) {
        const y = (rows - row - 0.5) / scale;
        let shown = 0;
        mix.fill(0);
        for (let k = count - 1; k >= 0 && shown < 0.999; k--) {
          const cover = clamp((edge[k] - y) * scale * 0.7 + 0.5, 0, 1);
          if (!cover) continue;
          const under = Math.max(0, edge[k] - y);
          this.colour(one, k, under, 58, slope[k], px, row);
          // It's darker right behind what's in front of it.
          let dark = 0;
          for (let j = k + 1; j < count; j++)
            dark = Math.max(
              dark,
              0.34 *
                clamp(edge[j] / 10 + 1, 0, 1) *
                shadeFades(Math.max(0, y - Math.max(edge[j], 0))),
            );
          const part = cover * (1 - shown);
          for (let c = 0; c < 3; c++)
            mix[c] += part * (one[c] + (shade[c] - one[c]) * dark);
          shown += part;
        }
        if (!shown) continue;
        const at = (row * wide + column) * 4;
        data[at] = mix[0] / shown;
        data[at + 1] = mix[1] / shown;
        data[at + 2] = mix[2] / shown;
        data[at + 3] = shown * 255;
      }
    }
    ctx.putImageData(image, left, 0);

    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, wide, rows);
    ctx.clip();
    for (const { ball, front } of balls) this.ball(ball, front);
    for (const { x, y, size, age } of drift.puffs) {
      const reach = size * (0.8 + 1.3 * Math.sqrt(age)) * scale;
      const left = x * scale;
      const top = rows - y * scale;
      const fill = ctx.createRadialGradient(left, top, 0, left, top, reach);
      const seen = 0.3 * (1 - age) ** 1.6;
      fill.addColorStop(0, `rgba(${flake}, ${seen})`);
      fill.addColorStop(0.45, `rgba(${flake}, ${seen * 0.5})`);
      fill.addColorStop(1, `rgba(${flake}, 0)`);
      ctx.fillStyle = fill;
      ctx.fillRect(left - reach, top - reach, reach * 2, reach * 2);
    }
    for (const { x, near, size, turn, left } of drift.pieces) {
      if (x < from - 8 || x > to + 8) continue;
      const seen = size * Math.min(1, left / 4);
      const high = drift.heightAt(x);
      const y = high - near ** 1.6 * Math.min(24, high * 0.8) + seen * 0.35;
      this.crumb(x, y, seen, turn);
    }
    for (const { x, y, size, turn } of drift.crumbs)
      if (x > from - 8 && x < to + 8) this.crumb(x, y, size, turn);
    ctx.restore();
  }

  /** A crumb, or a broken lump with a side in the shade. */
  private crumb(x: number, y: number, size: number, turn: number) {
    const { ctx, scale, rows } = this;
    const left = x * scale;
    const top = rows - y * scale;
    const shape = (across: number, down: number, wide: number) => {
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        // Uneven, and each in its own way.
        const out = wide * (0.82 + 0.3 * Math.sin(i * i * 2.3 + size * 40));
        const way = turn + (i / 7) * 2 * Math.PI;
        ctx.lineTo(
          across + Math.cos(way) * out,
          down + Math.sin(way) * out * 0.85,
        );
      }
      ctx.fill();
    };
    const wide = size * scale;
    if (size > 1.3) {
      const [r, g, b] = ballColours[1];
      ctx.fillStyle = `rgb(${r + 34}, ${g + 34}, ${b + 34})`;
      shape(left, top, wide);
    }
    const off = size > 1.3 ? wide * 0.2 : 0;
    ctx.fillStyle = `rgb(${flake})`;
    // Lit from the top left, whichever way round it is.
    shape(left - off, top - off, wide - off * 1.2);
  }

  private ball(
    { x, radius, floor, angle }: Ball,
    front: ReturnType<SnowPainter["front"]>,
  ) {
    const { ctx, scale, rows, spare, lumps, grain } = this;

    // Its shadow, on the snow only.
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.translate((x + radius * 0.35) * scale, rows - (floor + 2) * scale);
    ctx.scale(1, 0.42);
    const wide = radius * 1.45 * scale;
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, wide);
    const [r, g, b] = shade;
    shadow.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.5)`);
    shadow.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.27)`);
    shadow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = shadow;
    ctx.fillRect(-wide, -wide, wide * 2, wide * 2);
    ctx.restore();

    const middle = Math.ceil(radius * 1.06 * scale) + 2;
    const size = middle * 2;
    if (spare.height < size) spare.width = spare.height = size + 24;
    const on = spare.getContext("2d")!;
    on.clearRect(0, 0, spare.width, spare.height);
    const image = on.createImageData(size, size);
    const { data } = image;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const [lit, dark] = ballColours;
    // Where it is on the page, so that its grain doesn't swim.
    const atX = Math.round(x * scale) - middle;
    const atY = rows - Math.round((floor + radius) * scale) - middle;
    const uneven = Math.min(1, radius / 9);
    // What's in front of it, which hides it.
    const lies = Float32Array.from({ length: size }, (_, column) => {
      const at = x + (column + 0.5 - middle) / scale;
      return front.height(at) + this.rough(at, front.mound) - floor;
    });

    for (let row = 0; row < size; row++)
      for (let column = 0; column < size; column++) {
        const dx = (column + 0.5 - middle) / (radius * scale);
        const dy = (middle - row - 0.5) / (radius * scale);
        const out = Math.hypot(dx, dy);
        if (out > 1.06) continue;
        // On the ball itself, which has turned.
        const u = dx * cos - dy * sin;
        const v = dx * sin + dy * cos;
        const round = Math.atan2(v, u);
        const spot =
          lumps[
            (Math.floor((v * 0.32 + 0.5) * HIGH) & (HIGH - 1)) * HIGH +
              (Math.floor((u * 0.32 + 0.5) * HIGH) & (HIGH - 1))
          ];
        const turned = (round / 2 / Math.PI + 1) * HIGH * 4;
        const rim = 0.985 + uneven * this.rim[turned & (HIGH * 4 - 1)] * 0.05;
        const hidden = (lies[column] - (dy + 1) * radius) * scale * 0.7 - 0.5;
        const cover =
          clamp((rim - out) * radius * scale * 0.8 + 0.5, 0, 1) *
          (1 - clamp(hidden, 0, 1));
        let red = 0;
        let green = 0;
        let blue = 0;
        const bit =
          grain[
            ((row + atY) & (HIGH - 1)) * HIGH + ((column + atX) & (HIGH - 1))
          ];
        if (cover) {
          const far = Math.min(out / rim, 0.999);
          const nz = Math.sqrt(1 - far * far);
          // The layers it was rolled up from.
          const rolled =
            Math.sin(far * radius * 0.62 - round) *
            0.07 *
            uneven *
            clamp(radius / 24, 0.3, 1) *
            (1 - far * 0.5);
          const facing = -0.5 * dx + 0.72 * dy + 0.48 * nz;
          const light = clamp(
            0.42 + 0.62 * facing + spot * 0.2 * uneven + rolled,
            0,
            1,
          );
          // The snow around it lights it from below.
          const up = 0.12 * clamp(-dy, 0, 1);
          const t = clamp(light + up, 0, 1);
          red = dark[0] + (lit[0] - dark[0]) * t + bit * 0.8;
          green = dark[1] + (lit[1] - dark[1]) * t + bit * 0.8;
          blue = dark[2] + (lit[2] - dark[2]) * t + bit * 0.8;
        }
        if (!cover) continue;
        const at = (row * size + column) * 4;
        data[at] = red;
        data[at + 1] = green;
        data[at + 2] = blue;
        data[at + 3] = cover * 255;
      }
    on.putImageData(image, 0, 0);
    ctx.drawImage(spare, 0, 0, size, size, atX, atY, size, size);
  }
}
