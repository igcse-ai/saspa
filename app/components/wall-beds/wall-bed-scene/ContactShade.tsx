import { createContext, useContext, useMemo } from "react";
import { Vector2, Vector3 } from "three";
import {
  SCENE_CONTENT_Y_OFFSET,
  WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
  WALL_SURFACE_Z,
} from "./scene-config";

export const RoomSizeContext = createContext(WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS);

const vertexShader = `
  varying vec2 local;
  varying vec3 world;
  void main() {
    local = position.xy;
    vec4 point = modelMatrix * vec4(position, 1.);
    world = point.xyz;
    gl_Position = projectionMatrix * viewMatrix * point;
  }
`;

const fragmentShader = `
  varying vec2 local;
  varying vec3 world;
  uniform vec3 roomCenter;
  uniform vec3 roomRadius;
  uniform vec2 extent;
  uniform float spread;
  uniform float strength;
  uniform bool hollow;

  void main() {
    // A cutaway view can see past the floor and the ends of a wall.
    if (any(greaterThan(abs(world - roomCenter), roomRadius))) discard;
    vec2 d = abs(local) - extent;
    float distance = length(max(d, 0.));
    if (hollow) distance += max(-max(d.x, d.y), 0.);
    float t = distance / spread;
    // Smooth at the centre to avoid an ink-like line along the join.
    float shade = exp(-t * t * 14.);
    gl_FragColor = vec4(0.075, 0.047, 0.028, shade * strength);
  }
`;

// A short-range ambient shadow at a known contact plane avoids another
// shadow camera or a full-screen ambient occlusion pass.
export function ContactShade({
  width,
  height,
  position,
  floor = false,
  hollow = false,
  spread = 0.27,
  strength = floor ? 0.34 : 0.15,
}: {
  width: number;
  height: number;
  position: [number, number, number];
  floor?: boolean;
  hollow?: boolean;
  spread?: number;
  strength?: number;
}) {
  const room = useContext(RoomSizeContext);
  const uniforms = useMemo(
    () => ({
      roomCenter: {
        value: new Vector3(
          0,
          SCENE_CONTENT_Y_OFFSET + room.height / 2,
          WALL_SURFACE_Z + room.depth / 2,
        ),
      },
      roomRadius: {
        value: new Vector3(room.width, room.height, room.depth)
          .multiplyScalar(0.5)
          .addScalar(0.0001),
      },
      extent: { value: new Vector2(width / 2, height / 2) },
      spread: { value: spread },
      strength: { value: strength },
      hollow: { value: hollow },
    }),
    [room.width, room.height, room.depth, width, height, spread, strength, hollow],
  );

  return (
    <mesh position={position} rotation-x={floor ? -Math.PI / 2 : 0}>
      <planeGeometry args={[width + 2 * spread, height + 2 * spread]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
        polygonOffsetUnits={-1}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
}
