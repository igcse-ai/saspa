"use client";

import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { LongEdgeBeveledBoxGeometry } from "../../geometry";
import {
  VERTICAL_WALL_BED_ASSETS,
  VERTICAL_WALL_BED_COLORS,
  type SimpleHorizontalOverbedShelfType,
  type VerticalWallBedDimensions,
} from "../constants";
import { ClothesHanger } from "./CabinetOne";

export const SIMPLE_OVERBED_SHELF_DESIGN = {
  shelfClearanceAboveBed: 0.3,
  shelfClearGap: 0.3,
  shelfCount: 3,
  shelfDepth: 0.3,
  shelfThickness: 0.02,
  supportPoleBevelRadius: 0.004,
  supportPoleHeight: 0.025,
  supportPoleThickness: 0.012,
  supportPoleWidthRatioOfHalfBed: 0.8,
  hangerPoleHeight: 0.014,
  hangerPoleLength: 0.288,
  hangerPoleStopRadius: 0.0065,
} as const;

export function getSimpleOverbedShelfTopY(bedTopY: number) {
  const {
    shelfClearanceAboveBed,
    shelfClearGap,
    shelfCount,
    shelfThickness,
  } = SIMPLE_OVERBED_SHELF_DESIGN;

  return (
    bedTopY +
    shelfClearanceAboveBed +
    shelfCount * shelfThickness +
    (shelfCount - 1) * shelfClearGap
  );
}

type OverbedShelfProps = {
  dimensions: VerticalWallBedDimensions;
  variant: SimpleHorizontalOverbedShelfType;
  woodTextureUrl: string;
};

export function OverbedShelf({
  dimensions,
  variant,
  woodTextureUrl,
}: OverbedShelfProps) {
  const loadedTexture = useLoader(THREE.TextureLoader, woodTextureUrl);
  const shelfTexture = useMemo(() => {
    const texture = loadedTexture.clone();

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...VERTICAL_WALL_BED_ASSETS.whiteWoodTextureRepeat);
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    return texture;
  }, [loadedTexture]);

  useEffect(() => () => shelfTexture.dispose(), [shelfTexture]);

  const {
    hangerPoleHeight,
    hangerPoleLength,
    hangerPoleStopRadius,
    shelfClearanceAboveBed,
    shelfClearGap,
    shelfCount,
    shelfDepth,
    shelfThickness,
    supportPoleBevelRadius,
    supportPoleHeight,
    supportPoleThickness,
    supportPoleWidthRatioOfHalfBed,
  } = SIMPLE_OVERBED_SHELF_DESIGN;
  const bedWidth = dimensions.cabinet.width;
  const isSplit = variant === "split-wall-shelf";
  const shelfWidth = isSplit ? bedWidth / 2 : bedWidth;
  const shelfCenterX = isSplit ? -bedWidth / 4 : 0;
  const wallSurfaceZ = -(dimensions.cabinet.wallOffset ?? 0);
  const shelfCenterZ = wallSurfaceZ + shelfDepth / 2;
  const shelfYs = Array.from(
    { length: shelfCount },
    (_, index) =>
      dimensions.cabinet.height +
      shelfClearanceAboveBed +
      shelfThickness / 2 +
      index * (shelfThickness + shelfClearGap),
  );
  const supportPoleWidth =
    (bedWidth / 2) * supportPoleWidthRatioOfHalfBed;
  const supportPoleX = bedWidth / 2 - supportPoleWidth / 2;
  const supportPoleY = shelfYs[shelfYs.length - 1];
  const supportPoleZ = wallSurfaceZ + supportPoleThickness / 2;
  const hangerPoleBackZ = wallSurfaceZ + supportPoleThickness;
  const hangerPoleCenterZ = hangerPoleBackZ + hangerPoleLength / 2;
  const hangerPoleTipZ = hangerPoleBackZ + hangerPoleLength;
  const hangerPoleStopY =
    supportPoleY + hangerPoleHeight / 2 + hangerPoleStopRadius * 0.55;
  const hangerPoleStopZ = hangerPoleTipZ - hangerPoleStopRadius * 1.35;

  return (
    <group>
      {shelfYs.map((shelfY, index) => (
        <mesh
          key={`simple-overbed-shelf-${index}`}
          castShadow
          receiveShadow
          position={[shelfCenterX, shelfY, shelfCenterZ]}
        >
          <boxGeometry args={[shelfWidth, shelfThickness, shelfDepth]} />
          <meshStandardMaterial map={shelfTexture} roughness={0.76} />
        </mesh>
      ))}

      {isSplit ? (
        <group>
          <mesh
            castShadow
            receiveShadow
            position={[supportPoleX, supportPoleY, supportPoleZ]}
          >
            <LongEdgeBeveledBoxGeometry
              args={[
                supportPoleWidth,
                supportPoleHeight,
                supportPoleThickness,
              ]}
              radius={supportPoleBevelRadius}
            />
            <meshStandardMaterial
              color={VERTICAL_WALL_BED_COLORS.handle}
              metalness={0.78}
              roughness={0.25}
            />
          </mesh>

          <mesh
            castShadow
            receiveShadow
            position={[supportPoleX, supportPoleY, hangerPoleCenterZ]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <LongEdgeBeveledBoxGeometry
              args={[
                hangerPoleLength,
                hangerPoleHeight,
                supportPoleThickness,
              ]}
              radius={supportPoleBevelRadius}
            />
            <meshStandardMaterial
              color={VERTICAL_WALL_BED_COLORS.handle}
              metalness={0.78}
              roughness={0.25}
            />
          </mesh>

          <mesh
            castShadow
            receiveShadow
            position={[supportPoleX, hangerPoleStopY, hangerPoleStopZ]}
          >
            <sphereGeometry args={[hangerPoleStopRadius, 24, 16]} />
            <meshStandardMaterial
              color={VERTICAL_WALL_BED_COLORS.handle}
              metalness={0.78}
              roughness={0.25}
            />
          </mesh>

          <ClothesHanger
            position={[
              supportPoleX,
              supportPoleY + hangerPoleHeight / 2 - 0.04,
              hangerPoleBackZ + hangerPoleLength * 0.74,
            ]}
            rotationY={0}
          />
        </group>
      ) : null}
    </group>
  );
}
