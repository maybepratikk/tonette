import {
  Color,
  DirectionalLight,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  Plane,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { paint } from "@/components/playground/colours";
import type { Start, World } from "@/components/playground/in-3d";
import { isStill, Spring } from "@/components/playground/loop";
import { studio } from "@/components/playground/studio";
import { sound } from "@/lib/playground";

// A stud is one wide, and a brick a little taller than that.
const PLATE = { w: 12, d: 8 };
const TALL = 1.2;
const G = 90;

/** Each brick, and where it starts: its corner on the plate and its level. */
const bricks: {
  w: number;
  d: number;
  colour: string;
  x: number;
  z: number;
  level: number;
}[] = [
  { w: 4, d: 2, colour: paint.sea, x: 1, z: 1, level: 0 },
  { w: 2, d: 2, colour: paint.paper, x: 5, z: 1, level: 0 },
  { w: 4, d: 2, colour: paint.clay, x: 3, z: 1, level: 1 },
  { w: 2, d: 2, colour: paint.ochre, x: 4, z: 1, level: 2 },
  { w: 2, d: 4, colour: paint.moss, x: 9, z: 1, level: 0 },
  { w: 3, d: 2, colour: paint.paper, x: 2, z: 5, level: 0 },
  { w: 2, d: 2, colour: paint.clay, x: 7, z: 5, level: 0 },
];

function stud() {
  const points = [
    [0, 0.21],
    [0.27, 0.21],
    [0.295, 0.198],
    [0.305, 0.17],
    [0.305, 0],
  ].map(([x, y]) => new Vector2(x, y));
  return new LatheGeometry(points.reverse(), 28);
}

function brickOf(w: number, d: number): BufferGeometry {
  const body = new RoundedBoxGeometry(
    w - 0.03,
    TALL - 0.015,
    d - 0.03,
    3,
    0.05,
  );
  body.translate(0, TALL / 2, 0);
  const parts: BufferGeometry[] = [body.index ? body.toNonIndexed() : body];
  for (let x = 0; x < w; x++)
    for (let z = 0; z < d; z++) {
      const one = stud().toNonIndexed();
      one.translate(x - w / 2 + 0.5, TALL - 0.01, z - d / 2 + 0.5);
      parts.push(one);
    }
  return mergeGeometries(parts);
}

const plastic = (colour: string, rough = 0.32) =>
  new MeshPhysicalMaterial({
    color: new Color(colour),
    roughness: rough,
    clearcoat: 0.25,
    clearcoatRoughness: 0.2,
  });

export interface BricksWorld extends World {
  /** Picks a brick up, or puts down the one that's up. */
  take: (i: number) => void;
  /** Moves the one that's up by studs. */
  nudge: (x: number, z: number) => void;
  isUp: () => boolean;
  turn: () => void;
  /** Puts the one that's up back where it was. */
  cancel: () => void;
  /** The same as the focus leaves, unless the pointer has one. */
  leave: () => void;
}

export function makeBricks({ canvas, box, wake }: Start): BricksWorld {
  const stage = studio(canvas, {
    fov: 23,
    from: [8.4, 12, 18.6],
    to: [0.1, 0.55, 0.25],
  });
  stage.scene.environmentIntensity = 0.8;
  stage.renderer.shadowMap.enabled = true;
  const sun = new DirectionalLight(0xfff4e6, 1.7);
  sun.position.set(-7, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -9,
    right: 9,
    top: 9,
    bottom: -9,
    near: 2,
    far: 30,
  });
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.03;
  // So the sides away from it keep their colour.
  const fill = new DirectionalLight(0xe8efff, 1.1);
  fill.position.set(12, 4, 12);
  stage.scene.add(sun, fill);

  const ground = plastic("#4a4a4c", 0.5);
  const plate = new Mesh(
    new RoundedBoxGeometry(PLATE.w, 0.3, PLATE.d, 4, 0.12),
    ground,
  );
  plate.position.y = -0.15;
  plate.receiveShadow = true;
  const studs = new InstancedMesh(stud(), ground, PLATE.w * PLATE.d);
  const place = new Matrix4();
  for (let i = 0; i < PLATE.w * PLATE.d; i++) {
    const x = (i % PLATE.w) - PLATE.w / 2 + 0.5;
    const z = Math.floor(i / PLATE.w) - PLATE.d / 2 + 0.5;
    studs.setMatrixAt(i, place.makeTranslation(x, 0, z));
  }
  studs.receiveShadow = studs.castShadow = true;
  stage.scene.add(plate, studs);

  const all = bricks.map(({ w, d, colour, x, z, level }) => {
    const mesh = new Mesh(brickOf(w, d), plastic(colour));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set(
      x + w / 2 - PLATE.w / 2,
      level * TALL,
      z + d / 2 - PLATE.d / 2,
    );
    stage.scene.add(mesh);
    return {
      mesh,
      w,
      d,
      x,
      z,
      level,
      turns: 0,
      turn: new Spring(0, 0.22, 0.9),
    };
  });
  type Brick = (typeof all)[number];

  /** A brick on the move, with whatever is on it. */
  interface Move {
    bricks: Brick[];
    x: Spring;
    y: Spring;
    z: Spring;
    falling: boolean;
    speed: number;
    from: { x: number; z: number; turns: number };
  }
  const moves: Move[] = [];
  let held: Move | undefined;

  const over = (a: Brick, b: Brick) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d;

  /** A brick with everything that stands on it. */
  function withAbove(brick: Brick, found = [brick]) {
    for (const one of all)
      if (
        one.level === brick.level + 1 &&
        over(one, brick) &&
        !found.includes(one)
      ) {
        found.push(one);
        withAbove(one, found);
      }
    return found;
  }

  /** The level they come to rest at, from straight above. */
  function rest({ bricks: group }: Move) {
    const [base] = group;
    let level = 0;
    for (const one of group)
      for (const other of all)
        if (!group.includes(other) && over(one, other))
          level = Math.max(level, other.level + 1 - (one.level - base.level));
    return level;
  }

  const centre = ({ x, z, w, d }: Brick) => ({
    x: x + w / 2 - PLATE.w / 2,
    z: z + d / 2 - PLATE.d / 2,
  });
  const side = (brick: Brick) => centre(brick).x / (PLATE.w / 2);
  // A bigger one is a little deeper.
  const pitch = ({ w, d }: Brick) => (4 - w * d) * 0.6;

  function lift(brick: Brick) {
    const group = withAbove(brick);
    const { x, z } = centre(brick);
    held = {
      bricks: group,
      x: new Spring(x, 0.14, 1),
      y: new Spring(brick.mesh.position.y, 0.2, 0.85),
      z: new Spring(z, 0.14, 1),
      falling: false,
      speed: 0,
      from: { x: brick.x, z: brick.z, turns: brick.turns },
    };
    held.y.target = brick.level * TALL + 0.8;
    moves.push(held);
    sound("bricks", "pick", { up: pitch(brick), at: side(brick) });
    wake();
  }

  /** Moves what's up to a corner of the plate, as far as it fits. */
  function moveTo(x: number, z: number, quiet = false) {
    if (!held) return;
    const [base] = held.bricks;
    let [left, right, back, front] = [-Infinity, Infinity, -Infinity, Infinity];
    for (const one of held.bricks) {
      left = Math.max(left, base.x - one.x);
      right = Math.min(right, PLATE.w - one.w - (one.x - base.x));
      back = Math.max(back, base.z - one.z);
      front = Math.min(front, PLATE.d - one.d - (one.z - base.z));
    }
    const dx = Math.min(Math.max(x, left), right) - base.x;
    const dz = Math.min(Math.max(z, back), front) - base.z;
    if (dx || dz) {
      for (const one of held.bricks) {
        one.x += dx;
        one.z += dz;
      }
      if (!quiet) sound("bricks", "move", { at: side(base) });
    }
    const to = centre(base);
    held.x.target = to.x;
    held.z.target = to.z;
    held.y.target = rest(held) * TALL + 0.8;
    wake();
  }

  function turn() {
    // With others on it, it would have to turn around all of them.
    if (!held || held.bricks.length > 1) return;
    const [brick] = held.bricks;
    const middle = { x: brick.x + brick.w / 2, z: brick.z + brick.d / 2 };
    [brick.w, brick.d] = [brick.d, brick.w];
    brick.turns++;
    brick.turn.target = brick.turns * (Math.PI / 2);
    moveTo(
      Math.round(middle.x - brick.w / 2),
      Math.round(middle.z - brick.d / 2),
      true,
    );
  }

  function letGo() {
    if (!held) return;
    const level = rest(held);
    const [base] = held.bricks;
    const up = level - base.level;
    for (const one of held.bricks) one.level += up;
    held.falling = true;
    held.speed = 0;
    held = undefined;
    wake();
  }

  function cancel() {
    if (!held) return;
    const [base] = held.bricks;
    const { x, z, turns } = held.from;
    if ((base.turns - turns) % 2) turn();
    moveTo(x, z, true);
    letGo();
  }

  const buttons = box.getElementsByTagName("button");
  function step(seconds: number) {
    let moving = false;
    const still = isStill();
    for (const move of [...moves]) {
      const [base] = move.bricks;
      const { x, y, z } = move;
      for (const spring of [x, z]) {
        if (still) spring.jump(spring.target);
        if (spring.step(seconds, 0.002)) moving = true;
      }
      if (move.falling) {
        moving = true;
        const floor = base.level * TALL;
        // It goes down once it's over its place.
        const off = Math.hypot(x.target - x.value, z.target - z.value);
        if (off < 0.12) {
          move.speed += G * seconds;
          y.value = Math.max(floor, y.value - move.speed * seconds);
        }
        if (y.value === floor) {
          x.jump(x.target);
          z.jump(z.target);
          moves.splice(moves.indexOf(move), 1);
          sound("bricks", "snap", { up: pitch(base), at: side(base) });
        }
      } else if (y.step(seconds, 0.002)) moving = true;
      for (const one of move.bricks) {
        const by = centre(one);
        one.mesh.position.set(
          x.value + by.x - x.target,
          y.value + (one.level - base.level) * TALL,
          z.value + by.z - z.target,
        );
      }
    }
    all.forEach((one, i) => {
      if (still) one.turn.jump(one.turn.target);
      if (one.turn.step(seconds, 0.001)) moving = true;
      one.mesh.rotation.y = one.turn.value;
      const at = stage.place(one.mesh);
      if (buttons[i]) buttons[i].style.translate = `${at.x}px ${at.y - 12}px`;
    });
    stage.draw();
    return moving;
  }

  const meshes = all.map(({ mesh }) => mesh);
  const hit = (e: { clientX: number; clientY: number }) => {
    const [found] = stage.aim(e).intersectObjects(meshes, false);
    return (
      found && {
        point: found.point,
        brick: all[meshes.indexOf(found.object as Brick["mesh"])],
      }
    );
  };

  let press:
    | {
        pointer: number;
        x: number;
        y: number;
        moved: boolean;
        plane: Plane;
        // From its corner to where it was taken.
        dx: number;
        dz: number;
      }
    | undefined;
  const onDown = (e: PointerEvent) => {
    if (press || e.button) return;
    const found = hit(e);
    if (!found) return;
    if (held) letGo();
    const { brick, point } = found;
    canvas.setPointerCapture(e.pointerId);
    press = {
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      plane: new Plane(new Vector3(0, 1, 0), -point.y),
      dx: point.x + PLATE.w / 2 - brick.x,
      dz: point.z + PLATE.d / 2 - brick.z,
    };
    canvas.style.cursor = "grabbing";
    lift(brick);
  };
  const onMove = (e: PointerEvent) => {
    if (!press) {
      if (e.pointerType === "mouse") canvas.style.cursor = hit(e) ? "grab" : "";
      return;
    }
    if (e.pointerId !== press.pointer) return;
    // Let go of where the page couldn't see it.
    if (!e.buttons) return onUp(e);
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 4)
      press.moved = true;
    if (!press.moved) return;
    const at = stage.aim(e).ray.intersectPlane(press.plane, new Vector3());
    if (!at) return;
    const x = Math.round(at.x + PLATE.w / 2 - press.dx);
    const z = Math.round(at.z + PLATE.d / 2 - press.dz);
    const [base] = held?.bricks ?? [];
    if (base && (base.x !== x || base.z !== z)) moveTo(x, z);
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== press?.pointer) return;
    if (!press.moved && e.type === "pointerup") turn();
    press = undefined;
    canvas.style.cursor = "";
    letGo();
  };
  const onTouch = (e: TouchEvent) => {
    if (hit(e.touches[0])) e.preventDefault();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("touchstart", onTouch, { passive: false });

  return {
    step,
    resize: stage.resize,
    dispose: stage.dispose,
    take: (i) => (held ? letGo() : lift(all[i])),
    nudge: (x, z) => {
      const [base] = held?.bricks ?? [];
      if (base) moveTo(base.x + x, base.z + z);
    },
    isUp: () => !!held,
    turn,
    cancel,
    leave: () => {
      if (!press) cancel();
    },
  };
}
