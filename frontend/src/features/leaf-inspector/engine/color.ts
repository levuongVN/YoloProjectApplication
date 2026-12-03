import type { LeafState, Vec3 } from "../types";
import { clamp, lerpRGB } from "./math";

export function evaluateLeafSurfaceColor(u: number, v: number, leafletIdx: number, state: LeafState, isUnderside: boolean): Vec3 {
  // Base healthy colors
  let rgb: Vec3 = isUnderside ? [121, 152, 102] : [37, 113, 49];

  // Subtle natural variation across leaflets
  const shadeShift = (leafletIdx % 2 === 0 ? 4 : -4);
  const grain = Math.sin(u * 198 + v * 137) * Math.sin(u * 121 - v * 235);
  const pigment = shadeShift + Math.sin(u * 33 + v * 22) * 3 + grain * 4;
  rgb = [rgb[0] + pigment, rgb[1] + pigment, rgb[2] + pigment * 0.65];

  // Midrib & lateral veins
  const distMidrib = Math.abs(v - 0.5);
  const veinMaskMid = clamp(1 - distMidrib / (0.028 - 0.013 * u), 0, 1);
  const veinPhase = (u * 7.5 - distMidrib * 4.2 - distMidrib * distMidrib * 3) * Math.PI;
  const veinMaskLat = clamp(1 - Math.abs(Math.sin(veinPhase)) / 0.18, 0, 1) * (1 - distMidrib);
  const branches = clamp(1 - Math.abs(Math.sin(veinPhase * 2 + v * 12)) / 0.12, 0, 1) * distMidrib;
  const veinStrength = Math.max(veinMaskMid * 0.86, (veinMaskLat * 0.56 + branches * 0.32) * Math.sin(u * Math.PI));

  const veinColor: Vec3 = isUnderside ? [162, 202, 138] : [86, 174, 98];
  rgb = lerpRGB(rgb, veinColor, veinStrength);

  if (state === 'early-blight') {
    // Concentric target-ring spots with chlorotic yellow halos
    const spots =
      leafletIdx === 0
        ? [
            { cu: 0.44, cv: 0.58, r: 0.17 },
            { cu: 0.76, cv: 0.36, r: 0.12 }
          ]
        : leafletIdx === 1 || leafletIdx === 2
        ? [
            { cu: 0.52, cv: 0.44, r: 0.16 },
            { cu: 0.28, cv: 0.62, r: 0.11 }
          ]
        : [{ cu: 0.55, cv: 0.5, r: 0.14 }];

    for (const s of spots) {
      const edge = 1 + Math.sin(u * 43 - v * 35) * 0.07 + Math.cos(u * 65 + v * 50) * 0.045;
      const d = Math.hypot((u - s.cu) * 1.35, v - s.cv) * edge;
      if (d < s.r * 1.55) {
        if (d < s.r * 0.85) {
          // Concentric brown rings
          const ringBand = Math.sin((d / s.r) * Math.PI * 5);
          const darkBrown: Vec3 = isUnderside ? [108, 68, 40] : [76, 38, 18];
          const midBrown: Vec3 = isUnderside ? [132, 86, 48] : [124, 66, 26];
          rgb = lerpRGB(lerpRGB(darkBrown, midBrown, 0.5 + ringBand * 0.45), [150, 104, 47], clamp((d / s.r - 0.69) * 5, 0, 0.55));
        } else {
          // Yellow chlorotic halo
          const t = clamp(1 - (d - s.r * 0.85) / (s.r * 0.7), 0, 1);
          rgb = lerpRGB(rgb, [218, 188, 44], t * 0.85);
        }
      }
    }

    // Necrotic dried margin near tip
    if (u > 0.78 && Math.abs(v - 0.5) > 0.12) {
      const edgeT = clamp((u - 0.78) / 0.22, 0, 1);
      rgb = lerpRGB(rgb, [104, 58, 24], edgeT * 0.8);
    }
  } else if (state === 'late-blight') {
    // Large dark water-soaked blotches; fuzzy white spore ring on underside
    const patches =
      leafletIdx === 0
        ? [{ cu: 0.62, cv: 0.46, ru: 0.28, rv: 0.26 }]
        : leafletIdx === 2
        ? [{ cu: 0.54, cv: 0.52, ru: 0.3, rv: 0.28 }]
        : leafletIdx === 1
        ? [{ cu: 0.45, cv: 0.45, ru: 0.24, rv: 0.22 }]
        : [{ cu: 0.6, cv: 0.5, ru: 0.2, rv: 0.2 }];

    for (const p of patches) {
      const edge = 1 + Math.sin(u * 34 + v * 22) * 0.13 + Math.cos(v * 54 - u * 46) * 0.09;
      const d = Math.hypot((u - p.cu) / p.ru, (v - p.cv) / p.rv) * edge;
      if (d < 1.28) {
        if (d < 0.88) {
          // Dark water-soaked blighted tissue
          rgb = lerpRGB(isUnderside ? [64, 44, 30] : [44, 28, 18], rgb, clamp((d - 0.62) * 2 + grain * 0.09, 0, 0.52));
        } else if (isUnderside) {
          // Distinct white/silver-white downy fungal sporulation ring on underside
          const sporeT = clamp(1 - Math.abs(d - 1.02) / 0.22, 0, 1);
          rgb = lerpRGB(rgb, [242, 246, 244], sporeT * 0.94);
        } else {
          // Pale olive water-soaked transition edge on top
          const edgeT = clamp(1 - (d - 0.88) / 0.4, 0, 1);
          rgb = lerpRGB(rgb, [122, 146, 84], edgeT * 0.75);
        }
      }
    }
  }

  return rgb;
}
