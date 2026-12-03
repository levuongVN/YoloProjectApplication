export type Vec3 = [number, number, number];
export type LeafState = "healthy" | "early-blight" | "late-blight";
export type Camera = { theta: number; phi: number; radius: number; target: Vec3 };
type TrianglePoints = { v0: Vec3; v1: Vec3; v2: Vec3 };
export type UV = [number, number];
export type Triangle = TrianglePoints & ({ kind: "stem" } | { kind: "leaf"; uv: [UV, UV, UV]; leafletIdx: number });
