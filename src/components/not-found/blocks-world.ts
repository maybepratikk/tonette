import {
  CanvasTexture,
  DirectionalLight,
  Euler,
  Mesh,
  MeshPhysicalMaterial,
  Plane,
  PlaneGeometry,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  cubeAt,
  HALF,
  tumble,
  type Cube,
  type Hit,
  type Room,
} from "@/components/not-found/tumble";
import { brickOf, plastic } from "@/components/playground/brick-shape";
import { paint } from "@/components/playground/colours";
import type { Start, World } from "@/components/playground/in-3d";
import { isStill } from "@/components/playground/loop";
import { studio } from "@/components/playground/studio";
import type { Sound } from "@/lib/engine";
import { originals } from "@/lib/sounds";
import { play } from "../../../toolbar/sounds";

const blocks = [
  { digit: "4", colour: paint.clay, ink: paint.paper, x: -2.25, yaw: 0.11 },
  { digit: "0", colour: paint.paper, ink: paint.ink, x: 0, yaw: -0.07 },
  { digit: "4", colour: paint.sea, ink: paint.paper, x: 2.25, yaw: 0.05 },
];

// No two pieces of plastic sound quite the same, in semitones.
const OWN = [0, -1.6, 1.3];

const near: Partial<Sound> = { room: 0.14, roomSize: 0.3 };
/** A big hollow block, on what it lands on. */
const FLOOR: Sound = {
  ...originals.tick,
  volume: 0.8,
  material: "plastic",
  strike: 0.7,
  tone: 0.75,
  pitch: 290,
  click: 0.9,
  clickTone: 1900,
  clickLength: 9,
  decay: 95,
  vary: 40,
  ...near,
};
/** Two of them: both ring, and higher, as nothing soft is in between. */
const BLOCK: Sound = {
  ...FLOOR,
  strike: 0.9,
  pitch: 440,
  clickTone: 3300,
  clickLength: 6,
  decay: 70,
};
/** Fingers taking hold of one. */
const TAKE: Sound = {
  ...FLOOR,
  volume: 0.4,
  strike: 0.35,
  tone: 0.35,
  pitch: 520,
  click: 0.7,
  clickTone: 2600,
  clickLength: 5,
  decay: 28,
};

// The hardest one lands here, for how loud that is.
const HARD = 15;
// More at once is only noise.
const MOST = 6;

/** A digit as it's printed on a block, in the site's typeface. */
function print(digit: string, ink: string, family: string) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = ink;
  ctx.font = `600 ${size * 1.12}px ${family}`;
  const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } =
    ctx.measureText(digit);
  ctx.textAlign = "center";
  ctx.fillText(digit, size / 2, size / 2 + (up - down) / 2);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The four sides, and the one it stands on, a hair in front of the plastic. */
function sides() {
  const side = () =>
    new PlaneGeometry(1.5 * HALF, 1.5 * HALF).translate(0, 0, HALF - 0.003);
  return mergeGeometries([
    ...[0, 1, 2, 3].map((i) => side().rotateY((i * Math.PI) / 2)),
    side().rotateX(Math.PI / 2),
  ]);
}

export interface BlocksWorld extends World {
  /** Throws one up, to tumble and land again. */
  toss: (i: number) => void;
  /** Pushes one to the left (-1) or the right (1). */
  shove: (i: number, way: number) => void;
}

export function makeBlocks({ canvas, box, wake }: Start): BlocksWorld {
  const stage = studio(canvas, {
    fov: 20.6,
    from: [0, 5.4, 21],
    to: [0, 0.95, 0],
    behind: "--background",
    wide: 1.05,
  });
  stage.scene.environmentIntensity = 0.8;
  stage.renderer.shadowMap.enabled = true;
  const sun = new DirectionalLight(0xfff4e6, 1.7);
  sun.position.set(-6, 14, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 9,
    bottom: -9,
    near: 1,
    far: 34,
  });
  sun.shadow.radius = 6;
  sun.shadow.normalBias = 0.03;
  // So the sides away from it keep their colour.
  const fill = new DirectionalLight(0xf0f3ff, 1.5);
  fill.position.set(10, 4, 14);
  // What they stand on is the page, so all there is of that is a shadow.
  const floor = new Mesh(
    new PlaneGeometry(80, 40),
    new ShadowMaterial({ opacity: 0.55 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  stage.scene.add(sun, fill, floor);

  const still = isStill();
  const family = getComputedStyle(document.body).fontFamily;
  const all = blocks.map(({ digit, colour, ink, x, yaw }, i) => {
    // They drop in one after another, a touch askew, as if put down by hand.
    const cube = cubeAt(x, still ? HALF : 6.4 + i * 1.6, 0);
    cube.turned.setFromEuler(
      new Euler(still ? 0 : 0.007, yaw, still ? 0 : 0.012 * (i - 1 || 0.6)),
    );
    const mesh = new Mesh(
      brickOf(2, 2, 2 * HALF, 0.08).translate(0, -HALF, 0),
      plastic(colour),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    const front = new Mesh(
      sides(),
      new MeshPhysicalMaterial({
        map: print(digit, ink, family),
        transparent: true,
        roughness: 0.4,
        clearcoat: 0.25,
        clearcoatRoughness: 0.2,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    front.receiveShadow = true;
    mesh.add(front);
    stage.scene.add(mesh);
    return { cube, mesh };
  });
  const cubes = all.map(({ cube }) => cube);
  const room: Room = { side: 6, back: -1.8, front: 0.6 };

  // What was knocked since the last frame. Four corners that land within one
  // are heard as one slap.
  let knocks: Hit[] = [];
  let ringing: number[] = [];
  const last = new Map<Cube, { at: number; force: number }>();
  const world = tumble(cubes, room, (hit) => {
    const same = knocks.find(
      ({ cube, on }) => cube === hit.cube && on === hit.on,
    );
    if (!same) knocks.push({ ...hit });
    else {
      same.force = Math.max(same.force, hit.force);
      same.places = Math.max(same.places, hit.places);
    }
  });
  const panOf = ({ at }: Cube) =>
    Math.max(-1, Math.min(1, at.x / Math.max(room.side, 4))) * 0.7;

  function knock({ cube, on, force: speed, places }: Hit) {
    const now = performance.now();
    const force = Math.min(speed / HARD, 1) ** 1.2;
    const before = last.get(cube);
    ringing = ringing.filter((end) => end > now);
    if (force < 0.012 || ringing.length >= MOST) return;
    // A rattle is fine, a buzz isn't, unless this one is what's really heard.
    if (before && now - before.at < 55 && force < before.force * 1.7) return;
    last.set(cube, { at: now, force });
    ringing.push(now + 110);
    const from = typeof on === "string" ? FLOOR : BLOCK;
    // A softer touch is duller as well as quieter, and no two land the same.
    const hard = (0.6 + 0.4 * force) * (1 - Math.random() * 0.08);
    const flat = places > 2;
    play(
      {
        ...from,
        // On a corner it's a sharp tick, and flat it's the whole block.
        tone: from.tone * (flat ? 1 : 0.7),
        decay: from.decay * (flat ? 1 : 0.65),
        clicks: flat ? 2 : 1,
        strike: from.strike * hard,
        clickTone: from.clickTone * hard * (flat ? 0.85 : 1.15),
        pan: panOf(cube),
      },
      { transpose: OWN[cubes.indexOf(cube)] + (flat ? 0 : 3), gain: force },
    );
  }

  const buttons = box.getElementsByTagName("button");
  function show() {
    all.forEach(({ cube, mesh }, i) => {
      mesh.position.copy(cube.at);
      mesh.quaternion.copy(cube.turned);
      const { x, y } = stage.place(mesh);
      if (buttons[i])
        buttons[i].style.translate = `calc(${x}px - 50%) calc(${y}px - 50%)`;
    });
    stage.draw();
  }
  function step(seconds: number) {
    const moving = world.step(seconds);
    knocks.sort((a, b) => b.force - a.force).forEach(knock);
    knocks = [];
    show();
    return moving;
  }

  const meshes = all.map(({ mesh }) => mesh);
  const hit = (e: { clientX: number; clientY: number }) => {
    const [found] = stage.aim(e).intersectObjects(meshes, false);
    return (
      found && {
        point: found.point,
        i: meshes.findIndex((mesh) => mesh === found.object),
      }
    );
  };

  let held:
    | {
        i: number;
        pointer: number;
        plane: Plane;
        x: number;
        y: number;
        moved: boolean;
      }
    | undefined;
  const onDown = (e: PointerEvent) => {
    if (held || e.button) return;
    const found = hit(e);
    if (!found) return;
    canvas.setPointerCapture(e.pointerId);
    held = {
      i: found.i,
      pointer: e.pointerId,
      // It moves in the plane it's in, the way you're looking at it.
      plane: new Plane().setFromNormalAndCoplanarPoint(
        new Vector3(0, 0, 1),
        found.point,
      ),
      x: e.clientX,
      y: e.clientY,
      moved: false,
    };
    const cube = cubes[found.i];
    world.hold(cube, found.point);
    play({ ...TAKE, pan: panOf(cube) }, { transpose: OWN[found.i] });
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
    if (Math.hypot(e.clientX - held.x, e.clientY - held.y) > 4)
      held.moved = true;
    if (!held.moved) return;
    const at = stage.aim(e).ray.intersectPlane(held.plane, new Vector3());
    if (!at) return;
    at.y = Math.max(at.y, 0.1);
    world.pull(at);
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== held?.pointer) return;
    const { i, moved } = held;
    held = undefined;
    canvas.style.cursor = "";
    world.letGo();
    if (!moved && e.type === "pointerup") toss(i);
    wake();
  };
  // A finger on a block moves it; anywhere else it scrolls the page.
  const onTouch = (e: TouchEvent) => {
    if (hit(e.touches[0])) e.preventDefault();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("touchstart", onTouch, { passive: false });

  const either = () => (Math.random() < 0.5 ? -1 : 1);
  function toss(i: number) {
    const cube = cubes[i];
    // With less motion, only what it sounds like as it lands.
    if (isStill()) return knock({ cube, on: "floor", force: 9, places: 4 });
    cube.speed.y = 11.5;
    // A little towards the middle, so it lands where there's room.
    cube.speed.x -= cube.at.x * 0.25;
    cube.speed.z -= cube.at.z * 0.5;
    cube.spin.set(
      either() * (2 + Math.random() * 3),
      either() * Math.random() * 1.5,
      either() * (1 + Math.random() * 3),
    );
    world.stir();
    wake();
  }

  return {
    step,
    toss,
    shove(i, way) {
      const cube = cubes[i];
      if (isStill()) {
        cube.at.x += way * 0.5;
      } else {
        cube.speed.x += way * 7;
        cube.speed.y += 1.5;
      }
      world.stir();
      wake();
    },
    resize() {
      stage.resize();
      // They stay in the window: as wide as it is where they're nearest.
      const { camera } = stage;
      const far = camera.position.z - room.front - HALF;
      room.side =
        Math.tan((camera.fov * Math.PI) / 360) * camera.aspect * far - 0.05;
      // What the keyboard is on is ringed all around, whichever way it lies.
      const ring = (canvas.clientWidth / (2 * room.side)) * 3.3 * HALF;
      for (const button of buttons)
        button.style.width = button.style.height = `${ring}px`;
      world.stir();
    },
    dispose: stage.dispose,
  };
}
