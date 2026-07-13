"use client";

/* eslint-disable react-hooks/immutability -- R3F animations mutate Three.js scene graph refs each frame. */

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useRef } from "react";
import * as THREE from "three";
import { VERTICAL_WALL_BED_COLORS } from "../constants";

const CABINET_DOOR_HANDLE_WIDTH = 0.13;
const CABINET_DOOR_HANDLE_DEPTH = 0.01;
const CABINET_DOOR_HANDLE_BAR_RADIUS = 0.0045;
const CABINET_DOOR_HANDLE_POST_RADIUS = 0.003;
const CABINET_DOOR_HANDLE_POST_INSET = 0.004;
const CABINET_DOOR_OPEN_ANGLE = (85 * Math.PI) / 180;

export type CabinetDoorHinge = "left" | "right";

type CabinetDoorPivotProps = {
  children: ReactNode;
  hinge: CabinetDoorHinge;
  isOpen: boolean;
  positionX: number;
  positionZ: number;
};

function getOpenDoorAngle(hinge: CabinetDoorHinge) {
  return hinge === "left"
    ? -CABINET_DOOR_OPEN_ANGLE
    : CABINET_DOOR_OPEN_ANGLE;
}

function easeInOutCubic(value: number) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

export function CabinetDoorPivot({
  children,
  hinge,
  isOpen,
  positionX,
  positionZ,
}: CabinetDoorPivotProps) {
  const pivot = useRef<THREE.Group>(null);
  const progress = useRef(0);

  useFrame((_, delta) => {
    progress.current = THREE.MathUtils.damp(
      progress.current,
      isOpen ? 1 : 0,
      4.8,
      delta,
    );

    if (!pivot.current) {
      return;
    }

    pivot.current.rotation.y =
      getOpenDoorAngle(hinge) * easeInOutCubic(progress.current);
  });

  return (
    <group ref={pivot} position={[positionX, 0, positionZ]}>
      {children}
    </group>
  );
}

type CabinetDoorHandleProps = {
  orientation?: "horizontal" | "vertical";
  positionX: number;
  positionY: number;
  surfaceZ: number;
};

export function CabinetDoorHandle({
  orientation = "vertical",
  positionX,
  positionY,
  surfaceZ,
}: CabinetDoorHandleProps) {
  const postCenterZ = surfaceZ + CABINET_DOOR_HANDLE_DEPTH / 2 + 0.004;
  const barZ =
    surfaceZ +
    CABINET_DOOR_HANDLE_DEPTH +
    CABINET_DOOR_HANDLE_BAR_RADIUS +
    0.004;
  const postOffsets = [
    -CABINET_DOOR_HANDLE_WIDTH / 2 + CABINET_DOOR_HANDLE_POST_INSET,
    CABINET_DOOR_HANDLE_WIDTH / 2 - CABINET_DOOR_HANDLE_POST_INSET,
  ];

  return (
    <group>
      <mesh
        castShadow
        receiveShadow
        position={[positionX, positionY, barZ]}
        rotation={
          orientation === "horizontal" ? [0, 0, Math.PI / 2] : undefined
        }
      >
        <cylinderGeometry
          args={[
            CABINET_DOOR_HANDLE_BAR_RADIUS,
            CABINET_DOOR_HANDLE_BAR_RADIUS,
            CABINET_DOOR_HANDLE_WIDTH,
            32,
          ]}
        />
        <meshStandardMaterial
          color={VERTICAL_WALL_BED_COLORS.handle}
          metalness={0.72}
          roughness={0.24}
        />
      </mesh>

      {postOffsets.map((postOffset) => (
        <mesh
          key={`cabinet-door-handle-post-${postOffset}`}
          castShadow
          receiveShadow
          position={[
            orientation === "horizontal"
              ? positionX + postOffset
              : positionX,
            orientation === "vertical"
              ? positionY + postOffset
              : positionY,
            postCenterZ,
          ]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry
            args={[
              CABINET_DOOR_HANDLE_POST_RADIUS,
              CABINET_DOOR_HANDLE_POST_RADIUS,
              CABINET_DOOR_HANDLE_DEPTH,
              24,
            ]}
          />
          <meshStandardMaterial
            color={VERTICAL_WALL_BED_COLORS.handle}
            metalness={0.68}
            roughness={0.28}
          />
        </mesh>
      ))}
    </group>
  );
}
