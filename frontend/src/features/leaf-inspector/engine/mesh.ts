import type { Triangle, Vec3 } from "../types";
import { lerp, transformPoint } from "./math";

type LeafPoint = { pt: Vec3; u: number; v: number };

// Adapted from the reference's serrated compound leaf mesh.
export function buildCompoundTomatoLeafMesh(): Triangle[] {
  const triangles: Triangle[] = [];

  // 1. Curved central petiole stem (hexagonal tube segments)
  const stemPoints = [
    [-1.48, -0.18, 0],
    [-1.02, -0.04, 0],
    [-0.55, 0.06, 0],
    [0.18, 0.11, 0],
    [0.86, 0.08, 0]
  ];
  const radialSegs = 6;
  const stemRings = stemPoints.map((pt, idx) => {
    const r = lerp(0.05, 0.028, idx / (stemPoints.length - 1));
    const ring: Vec3[] = [];
    for (let k = 0; k < radialSegs; k++) {
      const ang = (k / radialSegs) * Math.PI * 2;
      ring.push([pt[0], pt[1] + Math.cos(ang) * r, pt[2] + Math.sin(ang) * r]);
    }
    return ring;
  });

  for (let i = 0; i < stemRings.length - 1; i++) {
    const rA = stemRings[i];
    const rB = stemRings[i + 1];
    for (let k = 0; k < radialSegs; k++) {
      const kn = (k + 1) % radialSegs;
      triangles.push({
        kind: 'stem',
        v0: rA[k],
        v1: rB[k],
        v2: rB[kn]
      });
      triangles.push({
        kind: 'stem',
        v0: rA[k],
        v1: rB[kn],
        v2: rA[kn]
      });
    }
  }

  // 2. Helper to build a single organic serrated 3D leaflet grid
  const addLeaflet = (leafletIdx: number, length: number, maxWidth: number, pos: Vec3, rot: Vec3) => {
    const segU = 14;
    const segV = 8;

    // Serrated half-width contour function along u in [0, 1]
    const halfWidthAt = (u: number) => {
      if (u <= 0.001 || u >= 0.999) return 0;
      const baseEnv = Math.sin(Math.pow(u, 0.78) * Math.PI);
      // 5 distinct tomato leaflet serrations
      const toothPhase = (u * 5.2) % 1;
      const serration = 0.84 + 0.22 * (toothPhase < 0.7 ? toothPhase / 0.7 : (1 - toothPhase) / 0.3);
      return maxWidth * 0.5 * baseEnv * serration;
    };

    const grid = [];
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const hw = halfWidthAt(u);
      const row = [];
      for (let iv = 0; iv <= segV; iv++) {
        const vNorm = (iv / segV) * 2 - 1; // -1..1
        const lx = u * length;
        const lz = vNorm * hw;
        // Organic 3D curvature: upward arch along length + V-fold from midrib + gentle tip droop
        const archY = Math.sin(u * Math.PI) * 0.14 - u * u * 0.09;
        const foldY = Math.abs(vNorm) * hw * 0.24;
        const rippleY = Math.sin(u * 14 + vNorm * 2.5) * 0.012;
        const ly = archY + foldY + rippleY;
        const worldPt = transformPoint([lx, ly, lz], pos, rot);
        row.push({ pt: worldPt, u, v: vNorm * 0.5 + 0.5 });
      }
      grid.push(row);
    }

    for (let iu = 0; iu < segU; iu++) {
      for (let iv = 0; iv < segV; iv++) {
        const a = grid[iu][iv];
        const b = grid[iu + 1][iv];
        const c = grid[iu + 1][iv + 1];
        const d = grid[iu][iv + 1];

        const pushTri = (p0: LeafPoint, p1: LeafPoint, p2: LeafPoint) => {
          const uAvg = (p0.u + p1.u + p2.u) / 3;
          const vAvg = (p0.v + p1.v + p2.v) / 3;
          triangles.push({
            kind: 'leaf',
            leafletIdx,
            u: uAvg,
            v: vAvg,
            v0: p0.pt,
            v1: p1.pt,
            v2: p2.pt
          });
        };

        pushTri(a, b, c);
        pushTri(a, c, d);
      }
    }
  };

  // Terminal leaflet (chóp lá)
  addLeaflet(0, 1.32, 0.72, [0.82, 0.08, 0], [0, 0, -0.06]);
  // Front pair of lateral leaflets
  addLeaflet(1, 1.08, 0.58, [0.16, 0.11, 0.05], [0.1, -1.04, -0.05]);
  addLeaflet(2, 1.08, 0.58, [0.16, 0.11, -0.05], [-0.1, 1.04, -0.05]);
  // Back pair of lateral leaflets
  addLeaflet(3, 0.94, 0.5, [-0.56, 0.05, 0.04], [0.14, -1.2, -0.03]);
  addLeaflet(4, 0.94, 0.5, [-0.56, 0.05, -0.04], [-0.14, 1.2, -0.03]);

  return triangles;
}
