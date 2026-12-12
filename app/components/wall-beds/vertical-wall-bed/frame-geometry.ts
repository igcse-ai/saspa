import * as THREE from "three";
import { WALL_BED_CABINET_EDGE_RADIUS } from "./constants";

const radius = WALL_BED_CABINET_EDGE_RADIUS;
const roundover = radius * 0.72;
const cornerSteps = [0, Math.PI / 4, Math.PI / 2];
const cornerSize = cornerSteps.length;
export type TrayFace = "plain" | "divided";

// Follow the outside counterclockwise and the opening clockwise. The
// outward normals then point into the opening at the inside corners.
function roundedContour(points: THREE.Vector2[]) {
  return points.flatMap((point, i) => {
    const prev = points[(i + points.length - 1) % points.length];
    const next = points[(i + 1) % points.length];
    const incoming = point.clone().sub(prev).normalize();
    const outgoing = next.clone().sub(point).normalize();
    const turn = Math.sign(incoming.cross(outgoing));
    const center = point.clone()
      .addScaledVector(incoming, -radius)
      .addScaledVector(outgoing, radius);
    return cornerSteps.map((angle) => {
      const tangent = angle === Math.PI / 2 ? outgoing : incoming.clone()
        .multiplyScalar(Math.cos(angle)).addScaledVector(outgoing, Math.sin(angle));
      const normal = new THREE.Vector2(tangent.y, -tangent.x);
      return { point: center.clone().addScaledVector(normal, turn * radius), normal };
    });
  });
}

// Sample the contact shadows on the wood itself. Only edges and shelf
// heights need closely spaced samples, even on a tall wardrobe.
function shadeSamples(low: number, high: number, levels: readonly number[] = []) {
  const margin = Math.min(0.015, (high - low) / 4);
  const samples = [low + margin, high - margin];
  for (const level of [low, ...levels, high]) {
    for (const distance of [-0.15, -0.09, -0.05, 0, 0.05, 0.09, 0.15]) {
      const value = level + distance;
      if (value > low + margin && value < high - margin) samples.push(value);
    }
  }
  return samples.sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 0.001);
}

// The outer and inner surfaces share the front rim. A bed frame continues
// through to a second rim. Cabinets and trays turn inward to form a solid base.
export function createFrameGeometry(
  width: number,
  height: number,
  depth: number,
  rail: number,
  bottom: number,
  backThickness?: number,
  shelfLevels: readonly number[] = [],
  trayFace?: TrayFace,
) {
  const x = width / 2;
  const inner = x - rail;
  const top = height - rail;
  // An omitted back leaves a through-opening. Zero is a flat sheet with
  // opposite-facing normals on the same plane, using back-face culling.
  const hasBack = backThickness !== undefined;
  const toe = bottom === 0 && hasBack;
  const opening = [
    new THREE.Vector2(-inner, bottom),
    new THREE.Vector2(-inner, top),
    new THREE.Vector2(inner, top),
    new THREE.Vector2(inner, bottom),
  ];
  const outer = roundedContour([
    new THREE.Vector2(-x, 0),
    ...(toe ? opening : []),
    new THREE.Vector2(x, 0),
    new THREE.Vector2(x, height),
    new THREE.Vector2(-x, height),
  ]);
  // The two lower inside corners point towards the floor on a U-shaped case.
  const inside = toe ? outer.splice(cornerSize, 4 * cornerSize) : roundedContour(opening);
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  function vertex(
    px: number, py: number, z: number,
    nx: number, ny: number, nz: number,
    brightness = trayFace ? 0.9 : 0.9 * (1 - 0.29 * (0.5 - z / depth)),
  ) {
    const id = positions.length / 3;
    positions.push(px, py, z);
    normals.push(nx, ny, nz);
    const flat = Math.abs(nz) === 1;
    const along = Math.abs(nx) > 0.5 ? py : px;
    uvs.push((flat ? px : z) / 0.68, (flat ? py : along) / 1.65);
    const shade = brightness * (0.92 + 0.16 * py / height);
    colors.push(shade, shade, shade);
    return id;
  }

  // Stitch corresponding vertices of two rings, omitting the opening at
  // the floor when the recessed toe space cuts through the bottom edge.
  function join(rear: number[], front: number[], skip = -1) {
    for (let i = 0; i < rear.length; i++) {
      if (i === skip) continue;
      const j = (i + 1) % rear.length;
      indices.push(rear[i], rear[j], front[i], rear[j], front[j], front[i]);
    }
  }

  function cap(outline: number[], hole: number[] = [], face: "front" | "rear" | "floor" = "front") {
    const axis = face === "floor" ? 2 : 1;
    const project = (id: number) =>
      new THREE.Vector2(positions[3 * id], positions[3 * id + axis]);
    const ids = [...outline, ...hole];
    const triangles = THREE.ShapeUtils.triangulateShape(
      outline.map(project), hole.length ? [hole.map(project)] : [],
    );
    for (const [a, b, c] of triangles) {
      if (face === "rear") indices.push(ids[c], ids[b], ids[a]);
      else indices.push(ids[a], ids[b], ids[c]);
    }
  }

  // Preserve the centre detail on wider beds using colour alone. All of
  // the vertices on the underside stay in the same plane.
  function dividedFace(outline: number[]) {
    function stripe(halfWidth: number, end: number, brightness: number) {
      const z = -depth / 2;
      return [
        vertex(-halfWidth, end, z, 0, 0, -1, brightness),
        vertex(-halfWidth, height - end, z, 0, 0, -1, brightness),
        vertex(halfWidth, height - end, z, 0, 0, -1, brightness),
        vertex(halfWidth, end, z, 0, 0, -1, brightness),
      ];
    }
    const edge = stripe(0.0025, roundover + 0.001, 0.9);
    const line = stripe(0.00125, roundover + 0.003, 0.15);
    cap(outline, edge, "rear");
    join(edge, line);
    cap(line, [], "rear");
  }

  function rim(side: -1 | 1) {
    const solid = side === -1 && hasBack;
    const openToe = toe && !solid;
    const contour = openToe
      ? [...outer.slice(0, cornerSize), ...inside, ...outer.slice(cornerSize)]
      : solid ? outer : [...outer, ...inside];
    const layers = cornerSteps.map((angle) => {
      const weight = angle === Math.PI / 2 ? 0 : Math.cos(angle);
      const inset = roundover * (1 - weight);
      const z = side * (depth / 2 - roundover + roundover * Math.sin(angle));
      return contour.map(({ point, normal }) => vertex(
        point.x - normal.x * inset, point.y - normal.y * inset, z,
        normal.x * weight, normal.y * weight, side * Math.sin(angle),
      ));
    });
    const split = openToe ? contour.length : outer.length;
    for (let i = 1; i < layers.length; i++) {
      const a = layers[side < 0 ? i : i - 1];
      const b = layers[side < 0 ? i - 1 : i];
      join(a.slice(0, split), b.slice(0, split));
      join(a.slice(split), b.slice(split));
    }
    const flat = layers[layers.length - 1];
    if (solid && trayFace === "divided") dividedFace(flat);
    else cap(flat.slice(0, split), flat.slice(split), side < 0 ? "rear" : "front");
    const outsideEdge = layers[0];
    const insideEdge = outsideEdge.splice(openToe ? cornerSize : outer.length, inside.length);
    return { outsideEdge, insideEdge };
  }

  const front = rim(1);
  const rear = rim(-1);
  join(rear.outsideEdge, front.outsideEdge, toe ? cornerSize - 1 : -1);
  // When looking at the underside of the bed, the entire pocket is hidden.
  let backStart = indices.length;
  const toeEdge = toe ? inside.length - 1 : -1;
  if (!hasBack) {
    join(rear.insideEdge, front.insideEdge, toeEdge);
  } else {
    const z = -depth / 2 + backThickness;
    const backShade = (px: number, py: number) => {
      let distance = Math.min(inner - Math.abs(px), top - py, py - bottom);
      for (const level of shelfLevels) distance = Math.min(distance, Math.abs(level - py));
      return 0.52 * (1 - 0.34 * Math.exp(-14 * (distance / 0.27) ** 2));
    };

    // Turn the inside walls into the back. At the two feet the bottom
    // roundover follows the same turn in the horizontal plane.
    const returns = cornerSteps.map((angle) => {
      const cos = angle === Math.PI / 2 ? 0 : Math.cos(angle);
      const sin = Math.sin(angle);
      return inside.map(({ point, normal }) => {
        const foot = toe && point.y < radius;
        const bend = roundover + (foot ? Math.abs(point.x) - inner : 0);
        const dx = foot ? -Math.sign(point.x) : normal.x;
        const px = point.x + dx * bend * (1 - cos);
        const py = point.y + (foot ? 0 : normal.y * bend * (1 - cos));
        const pz = z + roundover - bend * sin;
        const shade = THREE.MathUtils.lerp(0.65, backShade(px, py), sin);
        return vertex(px, py, pz, normal.x * cos, foot ? normal.y : normal.y * cos,
          foot ? Math.abs(normal.x) * sin : sin, shade);
      });
    });
    join(returns[0], front.insideEdge, toeEdge);
    for (let i = 1; i < returns.length; i++) join(returns[i], returns[i - 1], toeEdge);

    const back = returns[returns.length - 1];
    if (toe) {
      // Close the underside around the recessed plinth and carry the
      // curved lower edge across the width of the back.
      const left = cornerSize - 1;
      cap([
        rear.outsideEdge[left], rear.outsideEdge[left + 1],
        front.outsideEdge[left + 1], front.insideEdge[toeEdge],
        ...returns.map((ring) => ring[toeEdge]),
        ...returns.map((ring) => ring[0]).reverse(),
        front.insideEdge[0], front.outsideEdge[left],
      ], [], "floor");
      for (let i = 0; i < left; i++) {
        const j = toeEdge - i;
        indices.push(back[i], back[j], back[i + 1], back[j], back[j - 1], back[i + 1]);
      }
    }

    // The shaded centre and the curved perimeter share their boundary.
    if (!trayFace) backStart = indices.length;
    const xs = shadeSamples(-inner, inner);
    const ys = shadeSamples(bottom, top, shelfLevels);
    const rows = ys.map((y) => xs.map((x) => vertex(x, y, z, 0, 0, 1, backShade(x, y))));
    for (let i = 1; i < rows.length; i++) join(rows[i - 1], rows[i], xs.length - 1);
    const sides = rows.slice(1, -1);
    const border = [
      ...rows[0], ...sides.map((row) => row[xs.length - 1]),
      ...rows[rows.length - 1].slice().reverse(), ...sides.map((row) => row[0]).reverse(),
    ];
    cap(toe ? back.slice(cornerSize - 1, 1 - cornerSize) : back, border);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return { geometry, backStart };
}
