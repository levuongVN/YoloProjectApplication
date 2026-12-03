import type { Camera, LeafState, UV, Vec3 } from "../types";
import { evaluateLeafSurfaceColor } from "./color";
import { clamp, vecCross, vecDot, vecNorm, vecSub } from "./math";
import { buildCompoundTomatoLeafMesh } from "./mesh";

export const width = 640;
export const height = 390;
export const initialCamera: Camera = { theta: 0.52, phi: 0.64, radius: 3.55, target: [0.26, 0.04, 0] };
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
  const areaNormal = vecCross(vecSub(v1, v0), vecSub(v2, v0));
  return { triangle, vertices: [v0, v1, v2] as const, areaNormal, normal: vecNorm(areaNormal) };
});
const vertexNormals = new Map<Vec3, Vec3>();
for (const { vertices, areaNormal } of mesh) {
  for (const vertex of vertices) {
    const sum = vertexNormals.get(vertex) ?? [0, 0, 0];
    vertexNormals.set(vertex, [sum[0] + areaNormal[0], sum[1] + areaNormal[1], sum[2] + areaNormal[2]]);
  }
}
for (const [vertex, normal] of vertexNormals) vertexNormals.set(vertex, vecNorm(normal));

const keyLight = vecNorm([0.55, 0.8, 0.45]);
const fillLight = vecNorm([-0.6, 0.25, -0.45]);
const bottomLight = vecNorm([0.1, -0.92, 0.35]);

const textureWidth = 176;
const textureHeight = 128;
const textureCache = new Map<string, Uint8ClampedArray>();
function leafTexture(leaflet: number, state: LeafState, below: boolean) {
  const key = `${leaflet}:${state}:${below}`;
  const cached = textureCache.get(key);
  if (cached) return cached;
  const texture = new Uint8ClampedArray(textureWidth * textureHeight * 3);
  for (let y = 0; y < textureHeight; y++) {
    for (let x = 0; x < textureWidth; x++) {
      const color = evaluateLeafSurfaceColor(x / (textureWidth - 1), y / (textureHeight - 1), leaflet, state, below);
      texture.set(color, (y * textureWidth + x) * 3);
    }
  }
  textureCache.set(key, texture);
  return texture;
}

function brightness(vertex: Vec3, below: boolean) {
  const normal = vertexNormals.get(vertex)!;
  const sign = below ? -1 : 1;
  return clamp(0.52 + Math.max(0, vecDot(normal, keyLight) * sign) * 0.54 +
    Math.max(0, vecDot(normal, fillLight) * sign) * 0.24 +
    Math.max(0, vecDot(normal, bottomLight) * sign) * 0.39, 0.48, 1.26);
}

type RasterPoint = ProjectedPoint & { light: number; u: number; v: number };
type Frame = { image: ImageData; depth: Float32Array };
const frames = new WeakMap<CanvasRenderingContext2D, Frame>();
const stemColor = new Uint8ClampedArray([54, 114, 44]);
const stemUV: [UV, UV, UV] = [[0, 0], [0, 0], [0, 0]];

function rasterize(frame: Frame, a: RasterPoint, b: RasterPoint, c: RasterPoint, color: Uint8ClampedArray) {
  const { width: w, height: h, data } = frame.image;
  const determinant = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
  if (Math.abs(determinant) < 0.001) return;
  const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)));
  const maxX = Math.min(w - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
  const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)));
  const maxY = Math.min(h - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
  const aDx = (b.y - c.y) / determinant;
  const bDx = (c.y - a.y) / determinant;
  const aDy = (c.x - b.x) / determinant;
  const bDy = (a.x - c.x) / determinant;

  for (let y = minY; y <= maxY; y++) {
    const startA = aDx * (minX + 0.5 - c.x) + aDy * (y + 0.5 - c.y);
    const startB = bDx * (minX + 0.5 - c.x) + bDy * (y + 0.5 - c.y);
    for (let x = minX; x <= maxX; x++) {
      const wa = startA + aDx * (x - minX);
      const wb = startB + bDx * (x - minX);
      const wc = 1 - wa - wb;
      if (wa < -0.0001 || wb < -0.0001 || wc < -0.0001) continue;
      const index = y * w + x;
      const depth = wa * a.depth + wb * b.depth + wc * c.depth;
      if (depth >= frame.depth[index]) continue;
      frame.depth[index] = depth;

      const u = Math.round(wa * a.u + wb * b.u + wc * c.u);
      const v = Math.round(wa * a.v + wb * b.v + wc * c.v);
      const sample = (v * textureWidth + u) * 3;
      const light = wa * a.light + wb * b.light + wc * c.light;
      data[index * 4] = color[sample] * light;
      data[index * 4 + 1] = color[sample + 1] * light;
      data[index * 4 + 2] = color[sample + 2] * light;
      data[index * 4 + 3] = 255;
    }
  }
}

export function drawLeaf(ctx: CanvasRenderingContext2D, camera: Camera, state: LeafState) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  let frame = frames.get(ctx);
  if (!frame || frame.image.width !== w || frame.image.height !== h) {
    frame = { image: ctx.createImageData(w, h), depth: new Float32Array(w * h) };
    frames.set(ctx, frame);
  }
  frame.image.data.fill(0);
  frame.depth.fill(Infinity);
  const view = projection(camera);
  const projected = new Map<Vec3, ProjectedPoint | null>();
  for (const vertex of vertexNormals.keys()) projected.set(vertex, view.project(vertex));

  for (const { triangle, vertices, normal } of mesh) {
    const below = vecDot(normal, vecSub(view.origin, vertices[0])) < 0;
    if (triangle.kind === "stem" && below) continue;
    const uv = triangle.kind === "leaf" ? triangle.uv : stemUV;
    const [a, b, c] = vertices.map((vertex, index): RasterPoint | null => {
      const point = projected.get(vertex);
      if (!point) return null;
      return {
        x: point.x * w / width,
        y: point.y * h / height,
        depth: point.depth,
        light: brightness(vertex, below),
        u: uv[index][0] * (textureWidth - 1),
        v: uv[index][1] * (textureHeight - 1),
      };
    });
    if (!a || !b || !c) continue;
    const texture = triangle.kind === "leaf" ? leafTexture(triangle.leafletIdx, state, below) : stemColor;
    rasterize(frame, a, b, c, texture);
  }
  ctx.putImageData(frame.image, 0, 0);
}
