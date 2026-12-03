import type { Camera, LeafState, Vec3 } from "../types";
import { evaluateLeafSurfaceColor } from "./color";
import { clamp, vecCross, vecDot, vecNorm, vecSub } from "./math";
import { buildCompoundTomatoLeafMesh } from "./mesh";

export const width = 640;
export const height = 390;
export const initialCamera: Camera = { theta: 0.52, phi: 0.94, radius: 4.1, target: [0.26, 0.04, 0] };
type ProjectedPoint = { x: number; y: number; depth: number };

export function projection(camera: Camera) {
  const sinPhi = Math.sin(camera.phi);
  const origin: Vec3 = [
    camera.target[0] + camera.radius * sinPhi * Math.sin(camera.theta),
    camera.target[1] + camera.radius * Math.cos(camera.phi),
    camera.target[2] + camera.radius * sinPhi * Math.cos(camera.theta),
  ];
  const forward = vecNorm(vecSub(camera.target, origin));
  const right = vecNorm(vecCross(forward, [0, 1, 0]));
  const up = vecCross(right, forward);
  return {
    origin,
    project(point: Vec3): ProjectedPoint | null {
      const relative = vecSub(point, origin);
      const depth = vecDot(relative, forward);
      if (depth <= 0.12) return null;
      const scale = height * 1.32 / depth;
      return { x: width / 2 + vecDot(relative, right) * scale, y: height / 2 - vecDot(relative, up) * scale, depth };
    },
  };
}

const mesh = buildCompoundTomatoLeafMesh().map((triangle) => {
  const { v0, v1, v2 } = triangle;
  const center: Vec3 = [(v0[0] + v1[0] + v2[0]) / 3, (v0[1] + v1[1] + v2[1]) / 3, (v0[2] + v1[2] + v2[2]) / 3];
  return { triangle, center, normal: vecNorm(vecCross(vecSub(v1, v0), vecSub(v2, v0))) };
});
const keyLight = vecNorm([0.55, 0.8, 0.45]);
const fillLight = vecNorm([-0.6, 0.25, -0.45]);
const bottomLight = vecNorm([0.1, -0.92, 0.35]);

export function drawLeaf(ctx: CanvasRenderingContext2D, camera: Camera, state: LeafState) {
  const view = projection(camera);
  ctx.setTransform(ctx.canvas.width / width, 0, 0, ctx.canvas.height / height, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const shadow = view.project([0.22, -0.48, 0]);
  if (shadow && view.origin[1] > 0) {
    ctx.save();
    ctx.translate(shadow.x, shadow.y);
    ctx.scale(1.6, 0.48);
    const gradient = ctx.createRadialGradient(0, 0, 3, 0, 0, 116);
    gradient.addColorStop(0, "rgba(15,23,42,.15)");
    gradient.addColorStop(1, "rgba(15,23,42,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(-116, -116, 232, 232);
    ctx.restore();
  }

  const faces = mesh.flatMap(({ triangle, center, normal }) => {
    const a = view.project(triangle.v0), b = view.project(triangle.v1), c = view.project(triangle.v2);
    if (!a || !b || !c) return [];
    const facing = vecDot(normal, vecNorm(vecSub(view.origin, center)));
    if (triangle.kind === "stem" && facing < -0.15) return [];
    const below = facing < 0;
    const litNormal: Vec3 = below ? [-normal[0], -normal[1], -normal[2]] : normal;
    const light = clamp(0.4 + Math.max(0, vecDot(litNormal, keyLight)) * 0.65 +
      Math.max(0, vecDot(litNormal, fillLight)) * 0.22 + Math.max(0, vecDot(litNormal, bottomLight)) * 0.36, 0.3, 1.22);
    const rgb = triangle.kind === "stem" ? [46, 110, 48] :
      evaluateLeafSurfaceColor(triangle.u, triangle.v, triangle.leafletIdx, state, below);
    const color = `rgb(${rgb.map((channel) => Math.round(clamp(channel * light, 0, 255))).join(",")})`;
    return [{ a, b, c, color, depth: (a.depth + b.depth + c.depth) / 3 }];
  }).sort((a, b) => b.depth - a.depth);

  ctx.lineJoin = "round";
  ctx.lineWidth = 0.68;
  for (const { a, b, c, color } of faces) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.fill();
    ctx.stroke();
  }
}
