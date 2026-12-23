import { Color, ShaderMaterial, type Texture, type Vector4 } from "three";
import type { Matrix3 } from "three";

// Glass and steel show what's around them, and here that's only a tray, two
// other balls and a few lights. So each pixel follows its light exactly:
// through the ball and out again, or off it.

const vertex = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vNormalW;
  void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;

const around = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vNormalW;
  uniform vec4 uBalls[3];
  uniform mat3 uWoodTurn;
  uniform sampler2D uWood;
  uniform vec3 uBehind;
  uniform vec3 uTray;
  uniform float uEdge;

  // A soft light, as wide and as high as it says.
  float pane(vec2 p, vec2 size, float soft) {
    vec2 d = smoothstep(size + soft, size - soft, abs(p));
    return d.x * d.y;
  }

  // The same lights the rest is lit with, in studio.ts.
  vec3 room(vec3 from, vec3 way) {
    vec3 light = mix(uBehind * 1.6 + 0.02, uBehind * 6.0 + 0.05, smoothstep(-0.3, 0.75, way.y));
    if (way.y > 0.0) {
      vec3 p = from + way * (8.0 - from.y) / way.y;
      light += 5.5 * pane(p.xz - vec2(-1.0, 1.0), vec2(3.5, 2.5), 0.35);
    }
    if (way.x < 0.0) {
      vec3 p = from + way * (-8.0 - from.x) / way.x;
      light += 3.6 * pane(p.yz - vec2(3.6, 2.0), vec2(2.4, 2.0), 0.35);
    }
    if (way.x > 0.0) {
      vec3 p = from + way * (8.0 - from.x) / way.x;
      light += 2.4 * pane(p.yz - vec2(3.4, -2.0), vec2(2.8, 0.45), 0.2);
    }
    if (way.z < 0.0) {
      vec3 p = from + way * (-8.0 - from.z) / way.z;
      light += 1.6 * pane(p.xy - vec2(2.0, 5.0), vec2(3.0, 0.4), 0.2);
    }
    return light;
  }

  float meet(vec3 from, vec3 way, vec4 ball) {
    vec3 to = from - ball.xyz;
    float b = dot(to, way);
    float inside = b * b - dot(to, to) + ball.w * ball.w;
    if (inside < 0.0) return -1.0;
    return -b - sqrt(inside);
  }

  // How much of the light above a point the balls take.
  float under(vec3 at) {
    float light = 1.0;
    for (int i = 0; i < 3; i++) {
      vec4 ball = uBalls[i];
      float high = ball.y - ball.w;
      float far = length(at.xz - ball.xz) / (ball.w * (1.0 + high * 0.7));
      light *= 1.0 - 0.75 * exp(-far * far * 1.6) / (1.0 + high * 1.5);
    }
    return light;
  }

  /** What's seen from a point that way, leaving one ball out. */
  vec3 look(vec3 from, vec3 way, int without) {
    float near = 1e5;
    vec3 seen = room(from, way);
    if (way.y < 0.0) {
      float t = -from.y / way.y;
      vec3 at = from + way * t;
      float far = length(at.xz);
      if (t > 0.0 && far < uEdge + 0.2) {
        near = t;
        float lip = smoothstep(uEdge - 0.06, uEdge + 0.04, far);
        seen = uTray * under(at) * (1.0 + lip * 0.5);
      }
    }
    for (int i = 0; i < 3; i++) {
      if (i == without) continue;
      float t = meet(from, way, uBalls[i]);
      if (t < 0.0 || t > near) continue;
      near = t;
      vec3 n = normalize(from + way * t - uBalls[i].xyz);
      float lit = 0.42 + 0.58 * clamp(dot(n, normalize(vec3(-0.5, 0.85, 0.35))), 0.0, 1.0);
      vec3 off = reflect(way, n);
      if (i == 0) {
        vec3 p = uWoodTurn * n;
        vec2 uv = vec2(atan(p.z, -p.x) / 6.2831853 + (p.z < 0.0 ? 1.0 : 0.0), 1.0 - acos(p.y) / 3.1415927);
        seen = texture2D(uWood, uv, -2.0).rgb * lit * 1.1 + room(from, off) * 0.035;
      } else if (i == 1) {
        seen = mix(room(from, way) * vec3(0.8, 0.95, 0.92), room(from, off), 0.12);
      } else {
        seen = room(from, off) * 0.85;
        if (off.y < 0.0) seen = uTray * 0.8;
      }
    }
    return seen;
  }
`;

const glass = /* glsl */ `
  ${around}
  void main() {
    vec4 ball = uBalls[1];
    vec3 way = normalize(vAt - cameraPosition);
    vec3 n = normalize(vNormalW);
    float facing = clamp(-dot(way, n), 0.0, 1.0);
    float mirror = 0.04 + 0.96 * pow(1.0 - facing, 5.0);

    vec3 through = refract(way, n, 1.0 / 1.5);
    float path = 2.0 * ball.w * -dot(through, n);
    vec3 end = vAt + through * path;
    vec3 out_ = normalize(end - ball.xyz);
    vec3 seen;
    // The colours part a little on the way out, as in any solid glass.
    for (int c = 0; c < 3; c++) {
      vec3 leaving = refract(through, -out_, 1.488 + float(c) * 0.012);
      seen[c] = look(end + leaving * 0.001, leaving, 1)[c];
    }
    seen *= exp(-vec3(0.42, 0.13, 0.19) * path);
    vec3 off = look(vAt, reflect(way, n), 1);
    gl_FragColor = vec4(mix(seen, off, mirror), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const steel = /* glsl */ `
  ${around}
  void main() {
    vec3 way = normalize(vAt - cameraPosition);
    vec3 n = normalize(vNormalW);
    float edge = pow(1.0 - clamp(-dot(way, n), 0.0, 1.0), 5.0);
    vec3 off = look(vAt, reflect(way, n), 2);
    vec3 metal = mix(vec3(0.78, 0.8, 0.83), vec3(1.0), edge);
    gl_FragColor = vec4(off * metal, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface Around {
  balls: Vector4[];
  woodTurn: Matrix3;
  wood: Texture;
  behind: Color;
  tray: Color;
  edge: number;
}

/** A ball that shows its surroundings. They share what they know of them. */
export function traced(
  kind: "glass" | "steel",
  { balls, woodTurn, wood, behind, tray, edge }: Around,
) {
  return new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: kind === "glass" ? glass : steel,
    uniforms: {
      uBalls: { value: balls },
      uWoodTurn: { value: woodTurn },
      uWood: { value: wood },
      uBehind: { value: behind },
      uTray: { value: tray },
      uEdge: { value: edge },
    },
  });
}
