"use client";

/* eslint-disable react-hooks/immutability -- R3F animations mutate Three.js scene graph refs each frame. */

import { useFrame } from "@react-three/fiber";
import { RefObject, useRef } from "react";
import * as THREE from "three";

type VerticalWallBedAnimationRefs = {
  isOpen: boolean;
  bedPivot: RefObject<THREE.Group | null>;
  leftLeg: RefObject<THREE.Group | null>;
  rightLeg: RefObject<THREE.Group | null>;
};

function easeInOutCubic(value: number) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const x = THREE.MathUtils.clamp((value - edge0) / (edge1 - edge0), 0, 1);

  return x * x * (3 - 2 * x);
}

export function useVerticalWallBedOpenAnimation({
  isOpen,
  bedPivot,
  leftLeg,
  rightLeg,
}: VerticalWallBedAnimationRefs) {
  const progress = useRef(isOpen ? 1 : 0);

  useFrame((_, delta) => {
    progress.current = THREE.MathUtils.damp(
      progress.current,
      isOpen ? 1 : 0,
      3.8,
      delta,
    );

    const eased = easeInOutCubic(progress.current);
    const legProgress = smoothstep(0.16, 0.88, eased);
    const legFoldAngle = (1 - legProgress) * (Math.PI / 2);

    if (bedPivot.current) {
      bedPivot.current.rotation.x = eased * (Math.PI / 2);
    }

    if (leftLeg.current) {
      leftLeg.current.rotation.x = legFoldAngle;
    }

    if (rightLeg.current) {
      rightLeg.current.rotation.x = legFoldAngle;
    }
  });
}
