import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
  type WebGLRenderTarget,
  type Object3D,
} from "three";

/** What a photographer would light these with, for them to reflect. */
function lights() {
  const room = new Scene();
  const box = new BoxGeometry();
  const add = (
    light: number,
    [w, h, d]: number[],
    [x, y, z]: number[],
    side = false,
  ) => {
    const material = new MeshBasicMaterial();
    material.color.setScalar(light);
    if (side) material.side = BackSide;
    const mesh = new Mesh(box, material);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    room.add(mesh);
  };
  add(0.09, [20, 14, 20], [0, 3, 0], true);
  // Light comes back up from what they stand on.
  add(0.4, [16, 0.1, 16], [0, -3.8, 0]);
  // A wide one above, a tall one on the left, and a thin one behind.
  add(9, [7, 0.1, 5], [-1, 8, 1]);
  add(6, [0.1, 5, 4], [-8, 3, 2]);
  add(3.2, [0.1, 6, 0.8], [8, 3, -2]);
  add(2.4, [6, 0.7, 0.1], [2, 5, -8]);
  return room;
}

/** A canvas can read any colour the page can write. */
function colourOf(css: string) {
  const ctx = new OffscreenCanvas(1, 1).getContext("2d")!;
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
}

/** A canvas with a camera, lit the same for everything on the page. */
export function studio(
  canvas: HTMLCanvasElement,
  {
    fov,
    from,
    to,
    behind = "--card",
    wide = 16 / 9,
  }: {
    fov: number;
    from: number[];
    to: number[];
    /** The token of the colour behind it all. */
    behind?: string;
    /** In a box narrower than this, it's no less wide. */
    wide?: number;
  },
) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new Scene();
  scene.background = colourOf(
    getComputedStyle(canvas.parentElement!).getPropertyValue(behind),
  );
  let room: WebGLRenderTarget | undefined;
  const light = () => {
    room?.dispose();
    const maker = new PMREMGenerator(renderer);
    room = maker.fromScene(lights(), 0.03);
    scene.environment = room.texture;
    maker.dispose();
  };
  light();
  // Phones can take the graphics away in the background. The library brings
  // back everything but what it drew for itself.
  canvas.addEventListener("webglcontextrestored", light);

  const camera = new PerspectiveCamera(fov, 16 / 9, 0.1, 100);
  camera.position.set(from[0], from[1], from[2]);
  camera.lookAt(to[0], to[1], to[2]);

  const ray = new Raycaster();
  const at = new Vector2();
  /** Points a ray at where the pointer is. */
  const aim = (e: { clientX: number; clientY: number }) => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    at.set(
      ((e.clientX - left) / width) * 2 - 1,
      1 - ((e.clientY - top) / height) * 2,
    );
    ray.setFromCamera(at, camera);
    return ray;
  };

  return {
    scene,
    camera,
    aim,
    draw: () => renderer.render(scene, camera),
    renderer,
    resize() {
      const { clientWidth, clientHeight } = canvas.parentElement!;
      renderer.setSize(clientWidth, clientHeight, false);
      camera.aspect = clientWidth / clientHeight;
      // On a narrower box it's as wide as ever, with more above and below.
      const half = Math.tan((fov * Math.PI) / 360);
      const taller = Math.max(1, wide / camera.aspect);
      camera.fov = (Math.atan(half * taller) * 360) / Math.PI;
      camera.updateProjectionMatrix();
    },
    /** Where something is in the box, in pixels, for what's laid over it. */
    place(object: Object3D) {
      const { clientWidth, clientHeight } = canvas.parentElement!;
      const p = object.position.clone().project(camera);
      return {
        x: ((p.x + 1) / 2) * clientWidth,
        y: ((1 - p.y) / 2) * clientHeight,
      };
    },
    dispose() {
      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat()) material.dispose();
      });
      canvas.removeEventListener("webglcontextrestored", light);
      room?.dispose();
      renderer.dispose();
    },
  };
}

export type Studio = ReturnType<typeof studio>;
