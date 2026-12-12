"use client";

import { WoodPanel } from "../WoodPanel";
import {
  LongEdgeBeveledBoxGeometry,
  TopLongEdgeBeveledBoxGeometry,
} from "../../geometry";
import {
  VERTICAL_WALL_BED_COLORS,
  type SimpleVerticalSideAccessoryType,
  type VerticalWallBedDimensions,
  type WallBedCabinetPlacement,
} from "../constants";
import { CabinetMeasurementGuide } from "../VerticalWallBed";
import { ClothesHanger } from "./CabinetOne";
import { SIMPLE_OVERBED_SHELF_DESIGN } from "./OverbedShelf";

type SideShelfPlacement = Exclude<WallBedCabinetPlacement, "top">;

export const SIMPLE_VERTICAL_SIDE_SHELF_WIDTH_RATIO = 1;
export const SIMPLE_VERTICAL_SIDE_SHELF_BED_GAP = 0.1;
export const SIMPLE_VERTICAL_WALL_HANGER_BED_GAP = 0.15;
export const SIMPLE_VERTICAL_WALL_HANGER_WIDTH = 0.4;
const SIMPLE_VERTICAL_WALL_HANGER_HEIGHT = 2;
const SIMPLE_VERTICAL_HANGER_SHELF_CLEARANCE = 1.35;
const SIMPLE_VERTICAL_HANGER_SHELF_SPACING = 0.35;
const SIMPLE_VERTICAL_HANGER_POLE_WIDTH = 0.022;
const SIMPLE_VERTICAL_HANGER_POLE_HEIGHT = 0.009;
const SIMPLE_VERTICAL_HANGER_STOP_SIZE = SIMPLE_VERTICAL_HANGER_POLE_WIDTH;
const SIMPLE_VERTICAL_HANGER_STOP_THICKNESS = 0.002;

type SideShelfProps = {
  dimensions: VerticalWallBedDimensions;
  placement: SideShelfPlacement;
  showMeasurements: boolean;
  variant: SimpleVerticalSideAccessoryType;
  woodTextureUrl: string;
};

export function SideShelf({
  dimensions,
  placement,
  showMeasurements,
  variant,
  woodTextureUrl,
}: SideShelfProps) {
  const {
    hangerPoleLength,
    shelfClearGap,
    shelfDepth,
    shelfThickness,
    supportPoleBevelRadius,
    supportPoleHeight,
    supportPoleThickness,
  } = SIMPLE_OVERBED_SHELF_DESIGN;
  const side = placement === "left" ? -1 : 1;
  const bedWidth = dimensions.cabinet.width;
  const shelfWidth = bedWidth * SIMPLE_VERTICAL_SIDE_SHELF_WIDTH_RATIO;
  const shelfCenterX =
    side *
    (bedWidth / 2 +
      SIMPLE_VERTICAL_SIDE_SHELF_BED_GAP +
      shelfWidth / 2);
  const hangerCenterX =
    side *
    (bedWidth / 2 +
      SIMPLE_VERTICAL_WALL_HANGER_BED_GAP +
      SIMPLE_VERTICAL_WALL_HANGER_WIDTH / 2);
  const wallSurfaceZ = -(dimensions.cabinet.wallOffset ?? 0);
  const shelfCenterZ = wallSurfaceZ + shelfDepth / 2;
  const shelfInterval = shelfThickness + shelfClearGap;
  const shelfYs = Array.from(
    { length: 4 },
    (_, index) =>
      dimensions.cabinet.height -
      shelfInterval -
      shelfThickness / 2 -
      index * shelfInterval,
  );
  const supportPoleWidth = SIMPLE_VERTICAL_WALL_HANGER_WIDTH;
  const supportPoleY = SIMPLE_VERTICAL_WALL_HANGER_HEIGHT;
  const supportPoleZ = wallSurfaceZ + supportPoleThickness / 2;
  const hangerPoleBottomY =
    supportPoleY - SIMPLE_VERTICAL_HANGER_POLE_HEIGHT / 2;
  const hangerShelfTopY =
    hangerPoleBottomY - SIMPLE_VERTICAL_HANGER_SHELF_CLEARANCE;
  const hangerShelfYs = [
    hangerShelfTopY - shelfThickness / 2,
    hangerShelfTopY -
      SIMPLE_VERTICAL_HANGER_SHELF_SPACING -
      shelfThickness / 2,
  ];
  const hangerPoleBackZ = wallSurfaceZ + supportPoleThickness;
  const hangerPoleCenterZ = hangerPoleBackZ + hangerPoleLength / 2;
  const hangerPoleTipZ = hangerPoleBackZ + hangerPoleLength;
  const hangerPoleStopY =
    supportPoleY +
    SIMPLE_VERTICAL_HANGER_POLE_HEIGHT / 2 +
    SIMPLE_VERTICAL_HANGER_STOP_SIZE / 2;
  const hangerPoleStopZ =
    hangerPoleTipZ - SIMPLE_VERTICAL_HANGER_STOP_THICKNESS / 2;
  const measuredWidth =
    variant === "three-side-shelves" ? shelfWidth : supportPoleWidth;
  const measurementX =
    variant === "three-side-shelves" ? shelfCenterX : hangerCenterX;
  const measurementY =
    variant === "three-side-shelves"
      ? shelfYs[0] + shelfThickness / 2
      : supportPoleY + supportPoleHeight / 2;
  const measurementZ =
    variant === "three-side-shelves"
      ? wallSurfaceZ + shelfDepth
      : wallSurfaceZ + supportPoleThickness;

  return (
    <group>
      {variant === "three-side-shelves"
        ? shelfYs.map((shelfY, index) => (
            <WoodPanel
              key={`simple-vertical-side-shelf-${index}`}
              position={[shelfCenterX, shelfY, shelfCenterZ]}
              args={[shelfWidth, shelfThickness, shelfDepth]}
              textureUrl={woodTextureUrl}
            />
          ))
        : null}

      {variant === "single-side-hanger" ? (
        <group>
          {hangerShelfYs.map((shelfY, index) => (
            <WoodPanel
              key={`simple-vertical-hanger-shelf-${index}`}
              position={[hangerCenterX, shelfY, shelfCenterZ]}
              args={[supportPoleWidth, shelfThickness, shelfDepth]}
              textureUrl={woodTextureUrl}
            />
          ))}

          <mesh
            castShadow
            receiveShadow
            position={[hangerCenterX, supportPoleY, supportPoleZ]}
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
            position={[hangerCenterX, supportPoleY, hangerPoleCenterZ]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <LongEdgeBeveledBoxGeometry
              args={[
                hangerPoleLength,
                SIMPLE_VERTICAL_HANGER_POLE_HEIGHT,
                SIMPLE_VERTICAL_HANGER_POLE_WIDTH,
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
            position={[hangerCenterX, hangerPoleStopY, hangerPoleStopZ]}
          >
            <TopLongEdgeBeveledBoxGeometry
              args={[
                SIMPLE_VERTICAL_HANGER_STOP_SIZE,
                SIMPLE_VERTICAL_HANGER_STOP_SIZE,
                SIMPLE_VERTICAL_HANGER_STOP_THICKNESS,
              ]}
              radius={SIMPLE_VERTICAL_HANGER_STOP_SIZE / 2}
            />
            <meshStandardMaterial
              color={VERTICAL_WALL_BED_COLORS.handle}
              metalness={0.78}
              roughness={0.25}
            />
          </mesh>

          <ClothesHanger
            position={[
              hangerCenterX,
              supportPoleY + SIMPLE_VERTICAL_HANGER_POLE_HEIGHT / 2 - 0.04,
              hangerPoleBackZ + hangerPoleLength * 0.74,
            ]}
            rotationY={0}
          />
        </group>
      ) : null}

      {showMeasurements ? (
        <CabinetMeasurementGuide
          axis="x"
          length={measuredWidth}
          linePosition={[measurementX, measurementY, measurementZ]}
          labelPosition={[
            measurementX,
            measurementY - 0.11,
            measurementZ + 0.026,
          ]}
        />
      ) : null}
    </group>
  );
}
