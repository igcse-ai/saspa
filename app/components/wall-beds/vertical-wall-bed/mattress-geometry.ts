import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const { cos, sin, PI } = Math;
const MATTRESS_RADIUS = 0.034;
const QUILT_REPEATS_PER_METRE = 1.12;
export const PIPING_INSET = 0.018;
const TAPE_REPEAT = 0.016;
const HALF_TAPE_MM = 7;
const STITCH_MM = 4.7;

export function createMattress(width: number, length: number, thickness: number) {
  const geometry = new RoundedBoxGeometry(width, length, thickness, 3, MATTRESS_RADIUS);
  const { uv, position } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  const ticking = new THREE.Color("#c7bfb2");
  const cotton = new THREE.Color("#fffcf6");

  // Keep the quilt pattern the same size on every face, in a single draw.
  for (const { start, count, materialIndex = 0 } of geometry.groups) {
    const w = materialIndex < 2 ? thickness : width;
    const h = materialIndex === 2 || materialIndex === 3 ? thickness : length;
    for (let i = start; i < start + count; i++) {
      uv.setXY(i,
        uv.getX(i) * w * QUILT_REPEATS_PER_METRE,
        uv.getY(i) * h * QUILT_REPEATS_PER_METRE,
      );
      const top = THREE.MathUtils.smoothstep(
        -position.getZ(i),
        thickness / 2 - 0.032,
        thickness / 2,
      );
      const edge = thickness / 2 - Math.abs(position.getZ(i));
      const seam = 1 - 0.24 * Math.exp(-(((edge - PIPING_INSET) / 0.01) ** 2));
      color
        .copy(ticking)
        .lerp(cotton, top)
        .multiplyScalar(seam)
        .toArray(colors, 3 * i);
    }
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// A small repeat of cotton twill with two inset rows of lockstitch. The
// same linear values give the yarn its colour variation and bump relief.
export function createTapeTexture() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const across = Math.abs((2 * (y + 0.5) / size - 1) * HALF_TAPE_MM);
    const groove = Math.exp(-(((across - STITCH_MM) / 0.58) ** 2));
    const edge = THREE.MathUtils.smoothstep(across, 6.1, HALF_TAPE_MM);
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const twill = cos(2 * PI * (16 * u + across * 0.85));
      const yarn = cos(2 * PI * (32 * u - across * 2));
      const stitch = Math.hypot(
        (((4 * u) % 1) - 0.5) / 0.41,
        (across - STITCH_MM) / 0.31,
      );
      const thread = 1 - THREE.MathUtils.smoothstep(stitch, 0.65, 1);
      const value =
        211 + 23 * twill + 10 * yarn - 80 * groove + 90 * thread - 55 * edge;
      const i = 4 * (y * size + x);
      data[i] = data[i + 1] = data[i + 2] = Math.min(255, value);
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

// Half profile of the folded tape, from the crown through the stitching
// to the turned-under hem. Offsets and relief in mm, normal tilt in degrees.
const halfProfile = [
  [0, 2.7, 0],
  [3, 2.35, 13],
  [STITCH_MM, 1.8, 0],
  [5.8, 2.05, 0],
  [6.5, 1.7, 38],
  [6.9, 0.8, 67],
  [HALF_TAPE_MM, -1.2, 80],
];
const profile = [
  ...halfProfile.slice(1).reverse().map(([s, h, tilt]) => [-s, h, -tilt]),
  ...halfProfile,
];

export function createPiping(width: number, length: number) {
  const seamHeight = MATTRESS_RADIUS - PIPING_INSET;
  const seamAngle = Math.asin(seamHeight / MATTRESS_RADIUS);
  const radius = MATTRESS_RADIUS * cos(seamAngle);
  const x = width / 2 - MATTRESS_RADIUS;
  const y = length / 2 - MATTRESS_RADIUS;
  const corners = [
    [x, y],
    [-x, y],
    [-x, -y],
    [x, -y],
  ];
  const turnSteps = 12;
  const arcStep = radius * PI / (2 * turnSteps);
  const perimeter = 4 * (x + y) + 2 * PI * radius;
  const repeats = Math.round(perimeter / TAPE_REPEAT);
  const ringCount = corners.length * (turnSteps + 1);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let travel = 0;

  // Repeat the first ring at the very end so the weave closes on a whole
  // stitch without stretching the last straight section across the UV seam.
  for (let ring = 0; ring <= ringCount; ring++) {
    const corner = Math.floor((ring % ringCount) / (turnSteps + 1));
    const step = ring % (turnSteps + 1);
    const angle = (corner + step / turnSteps) * PI / 2;
    const [cx, cy] = corners[corner];
    const nx = cos(angle);
    const ny = sin(angle);
    for (const [offset, height, tilt] of profile) {
      const phi = seamAngle + offset / (1000 * MATTRESS_RADIUS);
      const r = MATTRESS_RADIUS + height / 1000;
      const distance = r * cos(phi);
      const normal = phi + THREE.MathUtils.degToRad(tilt);
      positions.push(cx + nx * distance, cy + ny * distance, r * sin(phi) - seamHeight);
      normals.push(nx * cos(normal), ny * cos(normal), sin(normal));
      uvs.push(repeats * travel / perimeter, 0.5 + offset / (2 * HALF_TAPE_MM));
    }
    if (ring === ringCount) break;
    for (let i = 0; i < profile.length - 1; i++) {
      const a = ring * profile.length + i;
      const b = a + profile.length;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    travel += step < turnSteps ? arcStep : 2 * (corner % 2 === 0 ? x : y);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}
