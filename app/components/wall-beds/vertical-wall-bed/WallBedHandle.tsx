"use client";

import { useEffect, useMemo } from "react";
import { LatheGeometry, Vector2 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ContactShade } from "../wall-bed-scene/ContactShade";

export const WALL_BED_HANDLE_SURFACE_CLEARANCE = 0.004;

export type WallBedHandleDimensions = {
  barRadius: number;
  depth: number;
  postInset: number;
  postRadius: number;
  width: number;
};

type WallBedHandleProps = {
  dimensions: WallBedHandleDimensions;
  orientation?: "horizontal" | "vertical";
  positionX: number;
  positionY: number;
  surfaceClearance?: number;
  surfaceZ: number;
};

export function WallBedHandle({
  dimensions,
  orientation = "horizontal",
  positionX,
  positionY,
  surfaceClearance = WALL_BED_HANDLE_SURFACE_CLEARANCE,
  surfaceZ,
}: WallBedHandleProps) {
  const { barRadius, depth, postInset, postRadius, width } = dimensions;
  const reach = depth + surfaceClearance;
  const hardware = useMemo(() => {
    const end = width / 2;
    const bevel = barRadius * 0.19;
    const bar = new LatheGeometry(
      [
        new Vector2(0, -end),
        new Vector2(barRadius - bevel, -end),
        new Vector2(barRadius, bevel - end),
        new Vector2(barRadius, end - bevel),
        new Vector2(barRadius - bevel, end),
        new Vector2(0, end),
      ],
      20,
    );
    bar.rotateZ(Math.PI / 2);
    bar.translate(0, 0, reach + barRadius);

    // Flared escutcheons bridge the clearance all the way to the door.
    const feet = [-1, 1].map((side) => {
      const foot = new LatheGeometry(
        [
          new Vector2(1.84 * postRadius, 0),
          new Vector2(1.84 * postRadius, surfaceClearance * 0.7),
          new Vector2(1.54 * postRadius, surfaceClearance),
          new Vector2(postRadius, surfaceClearance),
          new Vector2(postRadius, reach + barRadius),
        ],
        12,
      );
      foot.rotateX(Math.PI / 2);
      foot.translate(side * (end - postInset), 0, 0);
      return foot;
    });
    return mergeGeometries([bar, ...feet]);
  }, [barRadius, postInset, postRadius, reach, surfaceClearance, width]);

  useEffect(() => () => hardware.dispose(), [hardware]);

  return (
    <group
      position={[positionX, positionY, surfaceZ]}
      rotation-z={orientation === "vertical" ? Math.PI / 2 : 0}
    >
      <mesh castShadow receiveShadow geometry={hardware}>
        <meshStandardMaterial color="#a39a8e" metalness={0.88} roughness={0.28} />
      </mesh>
      <ContactShade
        position={[0, -barRadius, 0]}
        width={width - barRadius * 2}
        height={barRadius * 0.9}
        strength={0.21}
        spread={reach * 1.8}
      />
    </group>
  );
}
