import {
  CanvasTexture,
  Color,
  LatheGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Plane,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  Vector4,
  type Material,
} from "three";
import type { Start, World } from "@/components/playground/in-3d";
import { isStill } from "@/components/playground/loop";
import { studio } from "@/components/playground/studio";
import { traced } from "@/components/playground/traced";
import { sound } from "@/lib/playground";

export const balls = ["wood", "glass", "steel"] as const;
export type Ball = (typeof balls)[number];

const G = 14;
const TRAY = 2.55;
const SUBSTEP = 1 / 240;
// The hardest a ball lands here, for how loud that is.
const HARD = 7.5;
// More at once is only noise.
const MOST = 6;

const SIZE: Record<Ball, number> = { wood: 0.62, glass: 0.54, steel: 0.44 };
// How much of its speed it keeps, and how heavy it is.
const BOUNCE: Record<Ball, number> = { wood: 0.52, glass: 0.7, steel: 0.6 };
const MASS: Record<Ball, number> = { wood: 0.7, glass: 1.3, steel: 2.4 };
const HOME: Record<Ball, [number, number]> = {
  wood: [-1.25, 0],
  glass: [0.14, 0.5],
  steel: [1.3, -0.1],
};

const hash = (x: number, y: number, z: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
function noise(x: number, y: number, z: number) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  const row = (dy: number, dz: number) =>
    mix(hash(i, j + dy, k + dz), hash(i + 1, j + dy, k + dz), u);
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
}

/** Turned from a block: the rings run through it, not around it. */
function wood() {
  const [width, height] = [768, 384];
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width, height });
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(width, height);
  const light = [206, 158, 104];
  const dark = [132, 82, 44];
  for (let row = 0; row < height; row++)
    for (let column = 0; column < width; column++) {
      const down = (row / height) * Math.PI;
      const around = (column / width) * 2 * Math.PI;
      const x = -Math.cos(around) * Math.sin(down);
      const y = Math.cos(down);
      const z = Math.sin(around) * Math.sin(down);
      const bend = noise(x * 1.6 + 5, y * 0.5, z * 1.6) * 0.5;
      const ring = Math.hypot(x + 1.5, z * 0.9 - 0.4) * 6.5 + bend * 3;
      const part = ring - Math.floor(ring);
      // Slow growth is a thin dark line at the end of each year.
      const late = part ** 5 * (1 - Math.max(0, (part - 0.94) / 0.06));
      const fibre = noise(x * 46, y * 3, z * 46) * 0.22;
      const shade = Math.min(late * 0.7 + fibre + bend * 0.25, 1);
      const pixel = (row * width + column) * 4;
      for (let c = 0; c < 3; c++)
        image.data[pixel + c] = mix(light[c], dark[c], shade);
      image.data[pixel + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Soft and dark under a ball. Light gets through the glass one. */
function shade(clear: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  const stops = clear
    ? [0.1, 0.42, 0.5, 0.34, 0.12, 0]
    : [0.95, 0.86, 0.6, 0.32, 0.1, 0];
  stops.forEach((alpha, i) =>
    fade.addColorStop(i / (stops.length - 1), `rgb(0 0 0 / ${alpha})`),
  );
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

const dark = (map: CanvasTexture) =>
  new MeshBasicMaterial({ map, transparent: true, depthWrite: false });

/** A shallow stone tray, with a lip that keeps them in. */
function tray() {
  const edge = TRAY + 0.02;
  const points = [
    [0, 0],
    [edge - 0.14, 0],
    [edge - 0.1, 0.001],
    [edge - 0.03, 0.015],
    [edge + 0.02, 0.06],
    [edge + 0.05, 0.13],
    [edge + 0.09, 0.165],
    [edge + 0.15, 0.17],
    [edge + 0.2, 0.14],
    [edge + 0.21, 0.08],
    [edge + 0.16, -0.12],
    [edge + 0.08, -0.2],
    [0, -0.2],
  ].map(([x, y]) => new Vector2(x, y));
  return new Mesh(
    new LatheGeometry(points.reverse(), 128),
    new MeshStandardMaterial({ color: 0x55534f, roughness: 0.55 }),
  );
}

export interface BallsWorld extends World {
  /** Throws one up, to land again. */
  toss: (ball: Ball) => void;
}

export function makeBalls({ canvas, box, wake }: Start): BallsWorld {
  const stage = studio(canvas, {
    fov: 27,
    from: [0, 3.5, 9.4],
    to: [0, 0.72, 0],
  });
  stage.scene.add(tray());
  // The table it's on is the page, so all there is of that is a shadow.
  const table = new Mesh(new PlaneGeometry(8.4, 8.4), dark(shade(false)));
  table.rotation.x = -Math.PI / 2;
  table.position.set(0.15, -0.21, 0.1);
  table.material.opacity = 0.75;
  stage.scene.add(table);

  const grain = wood();
  const woodTurn = new Matrix3();
  const around = {
    balls: balls.map((name) => new Vector4(0, 0, 0, SIZE[name])),
    woodTurn,
    wood: grain,
    behind: stage.scene.background as Color,
    tray: new Color(0x5b5955),
    edge: TRAY,
  };
  const materials: Record<Ball, Material> = {
    wood: new MeshPhysicalMaterial({
      map: grain,
      roughness: 0.5,
      clearcoat: 0.35,
      clearcoatRoughness: 0.3,
    }),
    glass: traced("glass", around),
    steel: traced("steel", around),
  };

  const all = balls.map((name) => {
    const r = SIZE[name];
    const mesh = new Mesh(new SphereGeometry(r, 64, 48), materials[name]);
    mesh.position.set(HOME[name][0], r, HOME[name][1]);
    if (name === "wood") mesh.rotation.set(0.5, 1.9, 0.35);
    const under = new Mesh(
      new PlaneGeometry(1, 1),
      dark(shade(name === "glass")),
    );
    under.rotation.x = -Math.PI / 2;
    under.renderOrder = -1;
    stage.scene.add(mesh, under);
    return {
      name,
      r,
      mesh,
      under,
      at: mesh.position,
      velocity: new Vector3(),
      spin: new Vector3(),
      played: 0,
    };
  });
  type Body = (typeof all)[number];

  // What's ringing, so that a rattle never piles up.
  let ringing: number[] = [];
  const land = (body: Body, speed: number) => {
    const now = performance.now();
    const force = Math.min(speed / HARD, 1) ** 1.3;
    ringing = ringing.filter((end) => end > now);
    if (force < 0.012 || now - body.played < 45 || ringing.length >= MOST)
      return;
    body.played = now;
    ringing.push(now + 160);
    sound("balls", body.name, { force, at: body.at.x / TRAY });
  };

  let held:
    | {
        body: Body;
        pointer: number;
        plane: Plane;
        offset: Vector3;
        to: Vector3;
      }
    | undefined;
  const between = new Vector3();
  const turn = new Quaternion();
  const axis = new Vector3();
  const matrix = new Matrix4();

  function move(dt: number) {
    for (const body of all) {
      const { at, velocity, r } = body;
      if (held?.body === body) {
        // Pulled along rather than placed, so what it hits can hit back.
        velocity.copy(held.to).sub(at).multiplyScalar(28);
        velocity.clampLength(0, 16);
      } else velocity.y -= G * dt;
      at.addScaledVector(velocity, dt);

      if (at.y < r) {
        const speed = -velocity.y;
        at.y = r;
        if (speed > 0) {
          velocity.y = speed > 0.35 ? speed * BOUNCE[body.name] : 0;
          if (speed > 0.35) land(body, speed);
        }
      }
      // Kept in by the lip, and by nothing you can see above it.
      const far = Math.hypot(at.x, at.z);
      const most = TRAY - r * 0.94;
      if (far > most) {
        const [nx, nz] = [at.x / far, at.z / far];
        const out = velocity.x * nx + velocity.z * nz;
        at.x = nx * most;
        at.z = nz * most;
        if (out > 0) {
          const back = out * (1 + BOUNCE[body.name] * 0.7);
          velocity.x -= back * nx;
          velocity.z -= back * nz;
          if (at.y < r + 0.2 && out > 0.25) land(body, out);
        }
      }

      const grounded = at.y <= r + 0.001;
      if (grounded && held?.body !== body) {
        const slow = Math.exp(-0.55 * dt);
        velocity.x *= slow;
        velocity.z *= slow;
        // The last of a roll stops, as on any real surface.
        const speed = Math.hypot(velocity.x, velocity.z);
        const less = speed ? Math.max(0, speed - 0.12 * dt) / speed : 0;
        velocity.x *= less;
        velocity.z *= less;
        body.spin.set(velocity.z / r, 0, -velocity.x / r);
      }
      const speed = body.spin.length();
      if (speed > 0.001) {
        axis.copy(body.spin).divideScalar(speed);
        body.mesh.quaternion.premultiply(
          turn.setFromAxisAngle(axis, speed * dt),
        );
      }
    }

    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        const [a, b] = [all[i], all[j]];
        between.copy(b.at).sub(a.at);
        const far = between.length();
        const over = a.r + b.r - far;
        if (over <= 0) continue;
        between.divideScalar(far || 1);
        const [ma, mb] = [MASS[a.name], MASS[b.name]];
        // The one in the hand doesn't give way.
        const shareA =
          held?.body === a ? 0 : held?.body === b ? 1 : mb / (ma + mb);
        a.at.addScaledVector(between, -over * shareA);
        b.at.addScaledVector(between, over * (1 - shareA));
        const closing =
          (a.velocity.x - b.velocity.x) * between.x +
          (a.velocity.y - b.velocity.y) * between.y +
          (a.velocity.z - b.velocity.z) * between.z;
        if (closing <= 0) continue;
        const keep = 1 + Math.min(BOUNCE[a.name], BOUNCE[b.name]);
        a.velocity.addScaledVector(between, -closing * keep * shareA);
        b.velocity.addScaledVector(between, closing * keep * (1 - shareA));
        if (closing > 0.12) {
          land(a, closing * 1.6);
          land(b, closing * 1.6);
        }
      }
  }

  const buttons = box.getElementsByTagName("button");
  function step(seconds: number) {
    const count = Math.max(1, Math.round(seconds / SUBSTEP));
    for (let i = 0; i < count; i++) move(seconds / count);
    let moving = !!held;
    all.forEach(({ at, velocity, under, r, mesh }, i) => {
      if (velocity.lengthSq() > 0.0004 || at.y > r + 0.002) moving = true;
      // Wider and fainter the higher it is.
      const high = at.y - r;
      const size = r * (2.5 + high * 1.5);
      under.position.set(at.x + high * 0.16, 0.003 + i * 0.001, at.z);
      under.scale.set(size, size, 1);
      under.material.opacity = 0.9 / (1 + high * 1.5);
      const { x, y } = stage.place(mesh);
      if (buttons[i]) buttons[i].style.translate = `${x}px ${y}px`;
    });
    all.forEach(({ at }, i) => {
      around.balls[i].x = at.x;
      around.balls[i].y = at.y;
      around.balls[i].z = at.z;
    });
    woodTurn
      .setFromMatrix4(matrix.makeRotationFromQuaternion(all[0].mesh.quaternion))
      .transpose();
    stage.draw();
    return moving;
  }

  const meshes = all.map(({ mesh }) => mesh);
  const hit = (e: { clientX: number; clientY: number }) => {
    const [found] = stage.aim(e).intersectObjects(meshes, false);
    return (
      found && {
        ...found,
        body: all[
          meshes.indexOf(found.object as Mesh<SphereGeometry, Material>)
        ],
      }
    );
  };

  let pressed = { x: 0, y: 0, moved: false };
  const onDown = (e: PointerEvent) => {
    if (held || e.button) return;
    const found = hit(e);
    if (!found) return;
    canvas.setPointerCapture(e.pointerId);
    const { body, point } = found;
    // It moves in the plane it's in, the way you're looking at it.
    const plane = new Plane().setFromNormalAndCoplanarPoint(
      new Vector3(0, 0, 1),
      point,
    );
    held = {
      body,
      pointer: e.pointerId,
      plane,
      offset: body.at.clone().sub(point),
      to: body.at.clone(),
    };
    pressed = { x: e.clientX, y: e.clientY, moved: false };
    canvas.style.cursor = "grabbing";
    wake();
  };
  const onMove = (e: PointerEvent) => {
    if (!held) {
      if (e.pointerType === "mouse") canvas.style.cursor = hit(e) ? "grab" : "";
      return;
    }
    if (e.pointerId !== held.pointer) return;
    // Let go of where the page couldn't see it.
    if (!e.buttons) return onUp(e);
    if (Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 4)
      pressed.moved = true;
    if (!pressed.moved) return;
    const at = stage.aim(e).ray.intersectPlane(held.plane, new Vector3());
    if (!at) return;
    held.to.copy(at.add(held.offset));
    held.to.y = Math.min(Math.max(held.to.y, held.body.r), 2.7);
    held.to.x = Math.min(Math.max(held.to.x, -TRAY), TRAY);
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== held?.pointer) return;
    const { body } = held;
    held = undefined;
    canvas.style.cursor = "";
    // As fast as the hand was going, within what the tray can take.
    body.velocity.clampLength(0, 7);
    if (!pressed.moved && e.type === "pointerup") toss(body.name);
  };
  // A finger on a ball moves it; anywhere else it scrolls the page.
  const onTouch = (e: TouchEvent) => {
    if (hit(e.touches[0])) e.preventDefault();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  // On the box, as Chrome only asks a canvas the first time.
  box.addEventListener("touchstart", onTouch, { passive: false });

  function toss(name: Ball) {
    const body = all.find((one) => one.name === name)!;
    // With less motion, only what it sounds like as it lands.
    if (isStill()) return land(body, 4);
    body.velocity.y = 6.4;
    // A little towards the middle, so it lands where there's room.
    body.velocity.x -= body.at.x * 0.12;
    body.velocity.z -= body.at.z * 0.12;
    body.spin.set(3, 1, -2);
    wake();
  }

  return { step, resize: stage.resize, dispose: stage.dispose, toss };
}
