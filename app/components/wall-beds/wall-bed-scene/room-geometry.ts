import * as THREE from "three";

// Put more vertices near junctions so the contact falloff stays narrow even
// in wide rooms. This lighting is fixed in the room, independent of the camera.
export function createRoomPlane(width: number, height: number, wall: boolean) {
  const segments = 24;
  const geometry = new THREE.PlaneGeometry(width, height, segments, segments);
  const { position, normal, uv } = geometry.attributes;
  const radius = wall ? 0.009 : 0;
  const bevelSteps = wall ? 2 : 0;
  const colors = new Float32Array(position.count * 3);
  const ease = (t: number) => (1 - Math.cos(t * Math.PI)) / 2;
  // A broad reduction in bounced light at an inside corner. Do not stack
  // separate dark bands where two planes meet.
  const contact = (distance: number) =>
    1 - (wall ? 0.105 : 0.18) * Math.exp(-distance / 0.35);

  for (let i = 0; i < position.count; i++) {
    // Each wall contributes half the round at an inside corner. Both halves
    // meet at 45 degrees with the same position and normal in room space.
    const column = i % (segments + 1);
    const edgeSteps = Math.min(column, segments - column);
    const side = column < segments / 2 ? -1 : 1;
    let x: number;
    if (edgeSteps < bevelSteps) {
      const angle = (1 - edgeSteps / bevelSteps) * Math.PI / 4;
      x = side * (width / 2 - radius + radius * Math.sin(angle));
      position.setZ(i, radius * (1 - Math.cos(angle)));
      normal.setXYZ(i, -side * Math.sin(angle), 0, Math.cos(angle));
    } else {
      const t = (column - bevelSteps) / (segments - 2 * bevelSteps);
      x = (ease(t) - 0.5) * (width - 2 * radius);
    }
    const u = x / width + 0.5;
    const v = ease(uv.getY(i));
    const xEdge = Math.min(u, 1 - u) * width;
    const yEdge = Math.min(v, 1 - v) * height;
    const bounce = wall ? Math.exp((-v * height) / 0.42) : 0;
    const light = contact(Math.min(xEdge, yEdge)) * (wall ? 0.82 + 0.18 * v : 1);
    colors.set([light * (1 + 0.16 * bounce), light, light * (1 - 0.14 * bounce)], i * 3);
    position.setXY(i, x, (v - 0.5) * height);
    uv.setXY(i, u, v);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// Shared cove profile, mirrored at the ceiling. Each point gives a fraction
// of the trim depth and height, followed by its shading multiplier.
const profile = [
  [0.96, 0, 0.86],
  [1, 0.025, 0.98],
  [1, 0.17, 1],
  [0.96, 0.2, 0.97],
  [0.78, 0.23, 0.84],
  [0.63, 0.28, 0.83],
  [0.51, 0.36, 0.89],
  [0.43, 0.46, 0.93],
  [0.39, 0.58, 0.99],
  [0.38, 0.71, 1],
  [0.47, 0.75, 1],
  [0.51, 0.8, 1],
  [0.5, 0.88, 0.97],
  [0.43, 0.94, 0.96],
  [0.25, 0.99, 0.91],
  [0, 1, 0.85],
];

export function createTrim(
  width: number,
  depth: number,
  height: number,
  inset: number,
) {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  for (let side = 0; side < 4; side++) {
    const from = corners[side];
    const to = corners[(side + 1) % 4];
    const inwardX = -(from[0] + to[0]) / 2;
    const inwardZ = -(from[1] + to[1]) / 2;
    for (let j = 0; j < profile.length; j++) {
      const [d, y, shade] = profile[j];
      const start = positions.length / 3;
      // Match normals at both ends of the run. Averaging skinny triangles
      // otherwise creates a diagonal light streak down each long moulding.
      const prev = profile[Math.max(0, j - 1)];
      const next = profile[Math.min(profile.length - 1, j + 1)];
      const rise = (next[1] - prev[1]) * height;
      const slope = (next[0] - prev[0]) * inset;
      const magnitude = Math.hypot(rise, slope);
      for (const [x, z] of [from, to]) {
        positions.push(
          x * (width / 2 - d * inset),
          y * height,
          z * (depth / 2 - d * inset),
        );
        normals.push(
          (inwardX * rise) / magnitude,
          -slope / magnitude,
          (inwardZ * rise) / magnitude,
        );
        colors.push(shade, shade, shade);
      }
      if (j > 0) indices.push(start - 2, start - 1, start, start, start - 1, start + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}
