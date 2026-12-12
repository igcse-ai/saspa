"use client";

/* eslint-disable react-hooks/immutability -- R3F animations mutate Three.js scene graph refs each frame. */

import type { RefObject } from "react";
import { useOpenProgress } from "./use-open-progress";
import * as THREE from "three";

type VerticalWallBedAnimationRefs = {
  isOpen: boolean;
  bedPivot: RefObject<THREE.Group | null>;
  floorShadow: RefObject<THREE.Group | null>;
  leftLeg: RefObject<THREE.Group | null>;
  rightLeg: RefObject<THREE.Group | null>;
};

function smoothstep(edge0: number, edge1: number, value: number) {
  const x = THREE.MathUtils.clamp((value - edge0) / (edge1 - edge0), 0, 1);

  return x * x * (3 - 2 * x);
}

export function useVerticalWallBedOpenAnimation({
  isOpen,
  bedPivot,
  floorShadow,
  leftLeg,
  rightLeg,
}: VerticalWallBedAnimationRefs) {
  useOpenProgress(isOpen, 3.8, (eased) => {
    const legProgress = smoothstep(0.16, 0.88, eased);
    const legFoldAngle = (1 - legProgress) * (Math.PI / 2);

    if (bedPivot.current) {
      bedPivot.current.rotation.x = eased * (Math.PI / 2);
    }

    if (floorShadow.current) {
      floorShadow.current.visible = eased > 0.001;
      floorShadow.current.scale.z = Math.sin(eased * Math.PI / 2);
    }

    if (leftLeg.current) {
      leftLeg.current.rotation.x = legFoldAngle;
    }

    if (rightLeg.current) {
      rightLeg.current.rotation.x = legFoldAngle;
    }
  });
}
