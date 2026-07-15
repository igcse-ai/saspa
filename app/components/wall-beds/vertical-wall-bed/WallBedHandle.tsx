"use client";

import { VERTICAL_WALL_BED_COLORS } from "./constants";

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
  const postCenterZ = surfaceZ + dimensions.depth / 2 + surfaceClearance;
  const barZ =
    surfaceZ + dimensions.depth + dimensions.barRadius + surfaceClearance;
  const postOffsets = [
    -dimensions.width / 2 + dimensions.postInset,
    dimensions.width / 2 - dimensions.postInset,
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
            dimensions.barRadius,
            dimensions.barRadius,
            dimensions.width,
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
          key={`wall-bed-handle-post-${postOffset}`}
          castShadow
          receiveShadow
          position={[
            orientation === "horizontal" ? positionX + postOffset : positionX,
            orientation === "vertical" ? positionY + postOffset : positionY,
            postCenterZ,
          ]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry
            args={[
              dimensions.postRadius,
              dimensions.postRadius,
              dimensions.depth,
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
