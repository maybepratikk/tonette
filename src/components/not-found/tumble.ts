import { Quaternion, Vector3 } from "three";

// Cubes that fall, tip over, slide, knock into each other and stack. It works
// out what holds every corner up, 240 times a second, which is all there is to
// how a real one lands: on a corner, then an edge, then flat.

/** Half of a cube's side. */
export const HALF = 1;
const G = 34;
const STEP = 1 / 240;
const ROUNDS = 14;
// Its edges are rounded by this much.
const ROUND = 0.08;
// How much of its speed it keeps, and how well it grips. Hard plastic on wood.
const BOUNCE = 0.32;
const GRIP = 0.42;
// Slower than this it doesn't bounce, and isn't heard.
const SLOW = 0.45;
const FASTEST = 24;
// For a cube with a mass of 1 and sides of 2.
const TURNS = 6 / (2 * HALF) ** 2;

export interface Cube {
  at: Vector3;
  turned: Quaternion;
  speed: Vector3;
  spin: Vector3;
}

export interface Hit {
  cube: Cube;
  /** The other cube, or what it's kept in by. */
  on: Cube | "floor" | "wall";
  /** How hard, as the speed it took away. */
  force: number;
  /** How many places it touched at once: 1 is a corner, 4 is flat. */
  places: number;
}

/** What they stay within. The sides are the window's, and move with it. */
export interface Room {
  side: number;
  /** How far their middles go, away from you and towards you. */
  back: number;
  front: number;
}

interface Touch {
  a: Cube;
  b?: Cube;
  on: Hit["on"];
  /** The way it pushes `a`. */
  n: Vector3;
  at: Vector3;
  deep: number;
}

interface Held {
  cube: Cube;
  /** Where it's held, in the cube's own space. */
  by: Vector3;
  to: Vector3;
}

const AXES = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];

/** What of a cube can touch something flat: its corners, and its studs. */
const points = [
  ...[-1, 1].flatMap((x) =>
    [-1, 1].flatMap((y) =>
      [-1, 1].map((z) => ({
        at: new Vector3(x, y, z).multiplyScalar(HALF - ROUND),
        round: ROUND,
      })),
    ),
  ),
  ...[-0.5, 0.5].flatMap((x) =>
    [-0.5, 0.5].flatMap((z) =>
      Array.from({ length: 6 }, (_, i) => ({
        at: new Vector3(
          x + 0.3 * Math.cos((i * Math.PI) / 3),
          HALF + 0.2,
          z + 0.3 * Math.sin((i * Math.PI) / 3),
        ),
        round: 0,
      })),
    ),
  ),
];

export const cubeAt = (x: number, y: number, z: number): Cube => ({
  at: new Vector3(x, y, z),
  turned: new Quaternion(),
  speed: new Vector3(),
  spin: new Vector3(),
});

const axesOf = ({ turned }: Cube) =>
  AXES.map((axis) => axis.clone().applyQuaternion(turned));

/** Where two cubes touch, if they do. */
function between(a: Cube, b: Cube): Touch[] {
  const way = b.at.clone().sub(a.at);
  if (way.lengthSq() > 12 * HALF * HALF) return [];
  const [as, bs] = [axesOf(a), axesOf(b)];
  const reach = (axes: Vector3[], n: Vector3) =>
    HALF * axes.reduce((sum, axis) => sum + Math.abs(axis.dot(n)), 0);

  // They're apart if there's any direction in which a gap can be seen. If not,
  // they part the way that's shortest.
  let least = Infinity;
  let best: { n: Vector3; edge?: [number, number]; of?: "a" | "b" } | undefined;
  const tryOut = (n: Vector3, how: Omit<NonNullable<typeof best>, "n">) => {
    const far = way.dot(n);
    const deep = reach(as, n) + reach(bs, n) - Math.abs(far);
    if (deep < 0) return false;
    // A face holds better than an edge does, so an edge has to be clearly less.
    if (how.edge ? deep < least * 0.92 - 0.01 : deep < least - 1e-4) {
      least = deep;
      best = { n: n.clone().multiplyScalar(far < 0 ? -1 : 1), ...how };
    }
    return true;
  };
  for (const n of as) if (!tryOut(n, { of: "a" })) return [];
  for (const n of bs) if (!tryOut(n, { of: "b" })) return [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const n = as[i].clone().cross(bs[j]);
      if (n.lengthSq() < 1e-4) continue;
      if (!tryOut(n.normalize(), { edge: [i, j] })) return [];
    }
  const { n, edge, of } = best!;
  const touch = (at: Vector3, deep: number): Touch => ({
    a: b,
    b: a,
    on: a,
    n,
    at,
    deep,
  });

  if (edge) {
    const [i, j] = edge;
    const corner = (axes: Vector3[], from: Vector3, not: number, to: number) =>
      axes.reduce(
        (at, axis, k) =>
          k === not
            ? at
            : at.addScaledVector(axis, HALF * to * Math.sign(axis.dot(n))),
        from.clone(),
      );
    const [p, q] = [corner(as, a.at, i, 1), corner(bs, b.at, j, -1)];
    const across = q.clone().sub(p);
    const [u, v] = [as[i], bs[j]];
    const uv = u.dot(v);
    const along = (across.dot(u) - across.dot(v) * uv) / (1 - uv * uv);
    return [
      touch(p.addScaledVector(u, along).addScaledVector(n, -least / 2), least),
    ];
  }

  // Face on face: the one that faces it, cut to where they overlap.
  const [mine, other] = of === "a" ? [a, b] : [b, a];
  const [mineAxes, otherAxes] = of === "a" ? [as, bs] : [bs, as];
  const out = of === "a" ? n : n.clone().negate();
  const facing = otherAxes
    .map((axis, k) => ({ k, dot: axis.dot(out) }))
    .reduce((x, y) => (Math.abs(y.dot) > Math.abs(x.dot) ? y : x));
  const [s, t] = [0, 1, 2]
    .filter((k) => k !== facing.k)
    .map((k) => otherAxes[k]);
  const middle = other.at
    .clone()
    .addScaledVector(otherAxes[facing.k], -Math.sign(facing.dot) * HALF);
  let shape = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ].map(([x, y]) =>
    middle
      .clone()
      .addScaledVector(s, x * HALF)
      .addScaledVector(t, y * HALF),
  );
  for (const axis of mineAxes) {
    if (Math.abs(axis.dot(out)) > 0.9) continue;
    for (const side of [1, -1]) {
      const past = (p: Vector3) =>
        p.clone().sub(mine.at).dot(axis) * side - HALF;
      shape = shape.flatMap((p, i) => {
        const next = shape[(i + 1) % shape.length];
        const [here, there] = [past(p), past(next)];
        const kept = here <= 0 ? [p] : [];
        if (here < 0 !== there < 0 && here !== there)
          kept.push(p.clone().lerp(next, here / (here - there)));
        return kept;
      });
    }
  }
  return shape.flatMap((p) => {
    const deep = HALF - p.clone().sub(mine.at).dot(out);
    return deep >= 0 ? [touch(p, deep)] : [];
  });
}

const FLOOR = new Vector3(0, 1, 0);
const LEFT = new Vector3(1, 0, 0);
const RIGHT = new Vector3(-1, 0, 0);

export function tumble(cubes: Cube[], room: Room, onHit: (hit: Hit) => void) {
  let held: Held | undefined;
  let quiet = 0;
  // What's left of a frame, for the next one: every step is as long, so that
  // they land the same at any frame rate.
  let late = 0;
  // Which ones something else than the floor holds up.
  const propped = new Set<Cube>();
  const r = new Vector3();
  const rb = new Vector3();
  const v = new Vector3();
  const turn = new Quaternion();
  const push = new Vector3();

  const speedAt = (cube: Cube, from: Vector3, out: Vector3) =>
    out.copy(cube.spin).cross(from).add(cube.speed);
  const shove = (cube: Cube, from: Vector3, by: Vector3, much: number) => {
    cube.speed.addScaledVector(by, much);
    cube.spin.addScaledVector(push.copy(from).cross(by), much * TURNS);
  };
  /** How much one moves for a push there. */
  const gives = (from: Vector3, n: Vector3) =>
    1 + TURNS * push.copy(from).cross(n).lengthSq();

  function touches() {
    const all: Touch[] = [];
    const walls: [Vector3, number, Hit["on"]][] = [
      [FLOOR, 0, "floor"],
      [LEFT, -room.side, "wall"],
      [RIGHT, -room.side, "wall"],
    ];
    for (const cube of cubes) {
      const near = walls.filter(([n, d]) => cube.at.dot(n) - d < 2.2 * HALF);
      if (!near.length) continue;
      for (const { at, round } of points) {
        const p = at.clone().applyQuaternion(cube.turned).add(cube.at);
        for (const [n, d, on] of near) {
          const deep = d + round - p.dot(n);
          if (deep > 0)
            all.push({
              a: cube,
              on,
              n,
              deep,
              at: p.clone().addScaledVector(n, -round),
            });
        }
      }
    }
    for (let i = 0; i < cubes.length; i++)
      for (let j = i + 1; j < cubes.length; j++)
        all.push(...between(cubes[i], cubes[j]));
    return all;
  }

  function move(dt: number) {
    for (const cube of cubes) {
      cube.speed.y -= G * dt;
      cube.speed.clampLength(0, FASTEST);
      cube.spin.clampLength(0, 16).multiplyScalar(Math.exp(-0.25 * dt));
    }

    propped.clear();
    const solved = touches().map((touch) => {
      const { a, b, n, at, deep } = touch;
      if (touch.on !== "floor") propped.add(a);
      if (b) propped.add(b);
      const ra = at.clone().sub(a.at);
      const rb = b && at.clone().sub(b.at);
      speedAt(a, ra, r);
      if (b) r.sub(speedAt(b, rb!, v));
      const closing = -r.dot(n);
      const t1 = new Vector3().copy(r).addScaledVector(n, closing);
      if (t1.lengthSq() < 1e-8)
        t1.set(n.y, n.z, n.x).addScaledVector(
          n,
          -(n.x * n.y + n.y * n.z + n.z * n.x),
        );
      t1.normalize();
      const t2 = n.clone().cross(t1);
      const mass = (way: Vector3) =>
        1 / (gives(ra, way) + (rb ? gives(rb, way) : 0));
      return {
        ...touch,
        ra,
        rb,
        closing,
        t1,
        t2,
        mass: [mass(n), mass(t1), mass(t2)],
        // Back up where it bounces, and out of what it has sunk into.
        aim: Math.max(
          closing > SLOW ? closing * BOUNCE : 0,
          Math.min(Math.max(deep - 0.004, 0) * 36, 3),
        ),
        done: [0, 0, 0],
      };
    });

    const hand = held && {
      ...held,
      from: held.by.clone().applyQuaternion(held.cube.turned),
      done: new Vector3(),
    };
    for (let round = 0; round < ROUNDS; round++) {
      if (hand) {
        // Pulled along where it's held, so it swings from there, and what it
        // hits can hit back.
        speedAt(hand.cube, hand.from, v);
        r.copy(hand.to).sub(hand.cube.at).sub(hand.from).multiplyScalar(22);
        r.clampLength(0, FASTEST).sub(v);
        const much = 1 / (1 + TURNS * hand.from.lengthSq() * 0.67);
        const before = hand.done.clone();
        hand.done.addScaledVector(r, much).clampLength(0, 620 * dt);
        const by = hand.done.clone().sub(before);
        shove(hand.cube, hand.from, by, 1);
      }
      for (const one of solved) {
        const { a, b, ra, n, t1, t2, mass, done } = one;
        const along = (way: Vector3) => {
          speedAt(a, ra, r);
          if (b) r.sub(speedAt(b, rb.copy(one.rb!), v));
          return r.dot(way);
        };
        const give = (i: number, way: Vector3, to: number) => {
          const much = to - done[i];
          done[i] = to;
          shove(a, ra, way, much);
          if (b) shove(b, one.rb!, way, -much);
        };
        give(0, n, Math.max(0, done[0] + (one.aim - along(n)) * mass[0]));
        const most = GRIP * done[0];
        for (const [i, way] of [
          [1, t1],
          [2, t2],
        ] as const)
          give(
            i,
            way,
            Math.min(Math.max(done[i] - along(way) * mass[i], -most), most),
          );
      }
    }

    // Everything one cube felt from one thing at one moment is one knock.
    const knocks = new Map<string, Hit>();
    for (const { a, on, closing, done } of solved) {
      if (closing < SLOW || !done[0]) continue;
      const other = typeof on === "string" ? on : cubes.indexOf(on);
      const key = `${cubes.indexOf(a)} ${other}`;
      const knock = knocks.get(key) ?? { cube: a, on, force: 0, places: 0 };
      knock.force += done[0];
      knock.places++;
      knocks.set(key, knock);
    }
    knocks.forEach(onHit);

    for (const cube of cubes) {
      // There's nothing to see in front or behind, so nothing to lean on: it
      // only comes back.
      const past =
        cube.at.z - Math.min(Math.max(cube.at.z, room.back), room.front);
      if (past * cube.speed.z > 0) cube.speed.z *= -BOUNCE;
      if (past) cube.speed.z -= past * 30 * dt;
      if (held?.cube === cube) cube.spin.multiplyScalar(Math.exp(-5 * dt));
      cube.at.addScaledVector(cube.speed, dt);
      const fast = cube.spin.length();
      if (fast > 1e-5)
        cube.turned
          .premultiply(
            turn.setFromAxisAngle(
              r.copy(cube.spin).divideScalar(fast),
              fast * dt,
            ),
          )
          .normalize();
    }
  }

  return {
    /** Moves everything on, and says whether anything still moves. */
    step(seconds: number) {
      for (late += seconds; late >= STEP; late -= STEP) move(STEP);
      const still = cubes.every(
        ({ speed, spin }) =>
          speed.lengthSq() < 0.012 && spin.lengthSq() < 0.012,
      );
      quiet = still && !held ? quiet + seconds : 0;
      if (quiet < 0.35) return true;
      // One that's balancing on a stud or an edge tips over, as it would.
      const tipping = cubes.filter(
        (cube) =>
          !propped.has(cube) &&
          Math.max(...axesOf(cube).map(({ y }) => Math.abs(y))) < 0.97,
      );
      if (tipping.length) {
        for (const { spin, at } of tipping)
          spin.set(0.9, 0, at.x > 0 ? 0.9 : -0.9);
        quiet = 0;
        return true;
      }
      for (const { speed, spin } of cubes) {
        speed.set(0, 0, 0);
        spin.set(0, 0, 0);
      }
      return false;
    },
    /** Takes hold of one, at a point on it. */
    hold(cube: Cube, at: Vector3) {
      const by = at.clone().sub(cube.at);
      by.applyQuaternion(cube.turned.clone().invert());
      held = { cube, by, to: at.clone() };
      quiet = 0;
    },
    /** Moves the hand. */
    pull: (to: Vector3) => held?.to.copy(to),
    letGo() {
      held = undefined;
      quiet = 0;
    },
    /** Something happened to it from outside. */
    stir() {
      quiet = 0;
    },
  };
}
