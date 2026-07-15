"use client";

/* eslint-disable react-hooks/immutability -- R3F animations mutate Three.js scene graph refs each frame. */

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useRef } from "react";
import * as THREE from "three";
import { VERTICAL_WALL_BED_DIMENSIONS } from "../constants";
import {
  WALL_BED_HANDLE_SURFACE_CLEARANCE,
  WallBedHandle,
  type WallBedHandleDimensions,
} from "../WallBedHandle";

const CABINET_DOOR_HANDLE_WIDTH = 0.13;
const CABINET_DOOR_HANDLE_SCALE =
  CABINET_DOOR_HANDLE_WIDTH / VERTICAL_WALL_BED_DIMENSIONS.handle.width;
const CABINET_DOOR_HANDLE_DIMENSIONS = {
  barRadius:
    VERTICAL_WALL_BED_DIMENSIONS.handle.barRadius * CABINET_DOOR_HANDLE_SCALE,
  depth: VERTICAL_WALL_BED_DIMENSIONS.handle.depth * CABINET_DOOR_HANDLE_SCALE,
  postInset:
    VERTICAL_WALL_BED_DIMENSIONS.handle.postInsetX * CABINET_DOOR_HANDLE_SCALE,
  postRadius:
    VERTICAL_WALL_BED_DIMENSIONS.handle.postRadius * CABINET_DOOR_HANDLE_SCALE,
  width: CABINET_DOOR_HANDLE_WIDTH,
} satisfies WallBedHandleDimensions;
const CABINET_DOOR_HANDLE_SURFACE_CLEARANCE =
  WALL_BED_HANDLE_SURFACE_CLEARANCE * CABINET_DOOR_HANDLE_SCALE;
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
  return (
    <WallBedHandle
      dimensions={CABINET_DOOR_HANDLE_DIMENSIONS}
      orientation={orientation}
      positionX={positionX}
      positionY={positionY}
      surfaceClearance={CABINET_DOOR_HANDLE_SURFACE_CLEARANCE}
      surfaceZ={surfaceZ}
    />
  );
}
