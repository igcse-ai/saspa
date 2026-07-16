"use client";

import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  LongEdgeBeveledBoxGeometry,
  TopLongEdgeBeveledBoxGeometry,
} from "../../geometry";
import {
  VERTICAL_WALL_BED_ASSETS,
  VERTICAL_WALL_BED_COLORS,
  type SimpleHorizontalOverbedShelfType,
  type VerticalWallBedDimensions,
} from "../constants";
import { CabinetMeasurementGuide } from "../VerticalWallBed";
import { ClothesHanger } from "./CabinetOne";

export const SIMPLE_OVERBED_SHELF_DESIGN = {
  shelfClearanceAboveBed: 0.3,
  shelfClearGap: 0.35,
  shelfCount: 3,
  shelfDepth: 0.35,
  shelfThickness: 0.02,
  shelfWidthReduction: 0.1,
  supportPoleBevelRadius: 0.004,
  supportPoleHeight: 0.025,
  supportPoleThickness: 0.012,
  supportPoleWidthRatioOfHalfBed: 0.8,
  hangerPoleWidth: 0.022,
  hangerPoleHeight: 0.009,
  hangerPoleLength: 0.338,
  hangerPoleStopSize: 0.022,
  hangerPoleStopThickness: 0.002,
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
  showMeasurements: boolean;
  variant: SimpleHorizontalOverbedShelfType;
  woodTextureUrl: string;
};

export function OverbedShelf({
  dimensions,
  showMeasurements,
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
    hangerPoleStopSize,
    hangerPoleStopThickness,
    hangerPoleWidth,
    shelfClearanceAboveBed,
    shelfClearGap,
    shelfCount,
    shelfDepth,
    shelfThickness,
    shelfWidthReduction,
    supportPoleBevelRadius,
    supportPoleHeight,
    supportPoleThickness,
    supportPoleWidthRatioOfHalfBed,
  } = SIMPLE_OVERBED_SHELF_DESIGN;
  const bedWidth = dimensions.cabinet.width;
  const isSplit = variant === "split-wall-shelf";
  const shelfWidth = isSplit
    ? bedWidth / 2
    : bedWidth - shelfWidthReduction;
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
    supportPoleY + hangerPoleHeight / 2 + hangerPoleStopSize / 2;
  const hangerPoleStopZ = hangerPoleTipZ - hangerPoleStopThickness / 2;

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
                hangerPoleWidth,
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
            <TopLongEdgeBeveledBoxGeometry
              args={[
                hangerPoleStopSize,
                hangerPoleStopSize,
                hangerPoleStopThickness,
              ]}
              radius={hangerPoleStopSize / 2}
            />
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

      {showMeasurements ? (
        <>
          <CabinetMeasurementGuide
            axis="x"
            length={shelfWidth}
            linePosition={[
              shelfCenterX,
              shelfYs[shelfYs.length - 1] + shelfThickness / 2,
              wallSurfaceZ + shelfDepth,
            ]}
            labelPosition={[
              shelfCenterX,
              shelfYs[shelfYs.length - 1] - 0.1,
              wallSurfaceZ + shelfDepth + 0.026,
            ]}
          />
          {isSplit ? (
            <CabinetMeasurementGuide
              axis="x"
              length={supportPoleWidth}
              linePosition={[
                supportPoleX,
                supportPoleY + supportPoleHeight / 2,
                wallSurfaceZ + supportPoleThickness,
              ]}
              labelPosition={[
                supportPoleX,
                supportPoleY - 0.1,
                wallSurfaceZ + supportPoleThickness + 0.026,
              ]}
            />
          ) : null}
        </>
      ) : null}
    </group>
  );
}
