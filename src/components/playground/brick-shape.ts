import {
  Color,
  LatheGeometry,
  MeshPhysicalMaterial,
  Vector2,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** What bricks click together with: one, standing on zero. */
export function stud() {
  const points = [
    [0, 0.21],
    [0.27, 0.21],
    [0.295, 0.198],
    [0.305, 0.17],
    [0.305, 0],
  ].map(([x, y]) => new Vector2(x, y));
  return new LatheGeometry(points.reverse(), 28);
}

/** A brick of so many studs, standing on zero. */
export function brickOf(
  w: number,
  d: number,
  tall: number,
  round = 0.05,
): BufferGeometry {
  const body = new RoundedBoxGeometry(
    w - 0.03,
    tall - 0.015,
    d - 0.03,
    3,
    round,
  );
  body.translate(0, tall / 2, 0);
  const parts: BufferGeometry[] = [body.index ? body.toNonIndexed() : body];
  for (let x = 0; x < w; x++)
    for (let z = 0; z < d; z++) {
      const one = stud().toNonIndexed();
      one.translate(x - w / 2 + 0.5, tall - 0.01, z - d / 2 + 0.5);
      parts.push(one);
    }
  return mergeGeometries(parts);
}

export const plastic = (colour: string, rough = 0.32) =>
  new MeshPhysicalMaterial({
    color: new Color(colour),
    roughness: rough,
    clearcoat: 0.25,
    clearcoatRoughness: 0.2,
  });
