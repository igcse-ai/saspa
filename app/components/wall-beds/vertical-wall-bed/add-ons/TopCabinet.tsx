"use client";

import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { BeveledBoxGeometry } from "../../geometry";
import {
  CabinetMeasurementGuide,
  MeasurementLabel,
} from "../VerticalWallBed";
import {
  VERTICAL_WALL_BED_ASSETS,
  WALL_BED_CABINET_EDGE_RADIUS,
  type VerticalWallBedDimensions,
} from "../constants";
import {
  CabinetDoorHandle,
  type CabinetDoorHinge,
  CabinetDoorPivot,
} from "./CabinetDoorHandle";
import { CabinetClothesHanger } from "./CabinetOne";

export const VERTICAL_TOP_CABINET_HEIGHT = 0.5;
export const CABINET_TOP_LEVEL = 2.14;
const TOP_CABINET_LABEL_HEIGHT = 0.18;
const BRIDGE_SHELF_ROW_HEIGHT = 0.2;
const SPLIT_OVERBED_HANGER_DROP = 0.15;
const SPLIT_OVERBED_HANGER_RADIUS = 0.01;
const SPLIT_OVERBED_CLOTHES_HANGER_DROP = 0.035;

type TopCabinetOuterSeparatorMode = "horizontal" | "none";
type TopCabinetLayout = "bridge" | "split" | "standard";

type TopCabinetProps = {
  baseY: number;
  dimensions: VerticalWallBedDimensions;
  doorCount?: number;
  hasDoor: boolean;
  height: number;
  horizontalSeparatorCount?: number;
  isOpen: boolean;
  label?: string;
  layout?: TopCabinetLayout;
  outerSeparatorMode?: TopCabinetOuterSeparatorMode;
  positionX: number;
  preferredDoorHinge?: CabinetDoorHinge;
  separatorCount?: number;
  showHeightMeasurement: boolean;
  showMeasurements: boolean;
  splitCompartmentCount?: 2 | 3;
  width: number;
  woodTextureUrl: string;
};

type TopCabinetPanelProps = {
  args: readonly [number, number, number];
  position: readonly [number, number, number];
  texture: THREE.Texture;
};

function TopCabinetPanel({ args, position, texture }: TopCabinetPanelProps) {
  return (
    <mesh castShadow receiveShadow position={position}>
      <BeveledBoxGeometry
        args={args}
        radius={WALL_BED_CABINET_EDGE_RADIUS}
      />
      <meshStandardMaterial map={texture} roughness={0.78} />
    </mesh>
  );
}

export function TopCabinet({
  baseY,
  dimensions,
  doorCount,
  hasDoor,
  height,
  horizontalSeparatorCount = 0,
  isOpen,
  label,
  layout = "standard",
  outerSeparatorMode,
  positionX,
  preferredDoorHinge,
  separatorCount,
  showHeightMeasurement,
  showMeasurements,
  splitCompartmentCount = 3,
  width,
  woodTextureUrl,
}: TopCabinetProps) {
  const { cabinet } = dimensions;
  const loadedTexture = useLoader(THREE.TextureLoader, woodTextureUrl);
  const cabinetTexture = useMemo(() => {
    const texture = loadedTexture.clone();

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...VERTICAL_WALL_BED_ASSETS.whiteWoodTextureRepeat);
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    return texture;
  }, [loadedTexture]);
  const panelThickness = Math.min(cabinet.rail, width * 0.12, height * 0.12);
  const backThickness = Math.min(
    cabinet.backPlankDepth,
    cabinet.depth * 0.16,
  );
  const interiorWidth = Math.max(0.04, width - panelThickness * 2);
  const interiorHeight = Math.max(0.04, height - panelThickness * 2);
  const resolvedSeparatorCount = separatorCount ?? (width >= 1 ? 1 : 0);
  const compartmentColumnCount = resolvedSeparatorCount + 1;
  const horizontalSeparatorWidth = Math.max(
    0.04,
    (interiorWidth - panelThickness) / 2,
  );
  const horizontalSeparatorOffsetX =
    (horizontalSeparatorWidth + panelThickness) / 2;
  const resolvedDoorCount = doorCount ?? compartmentColumnCount;
  const splitSectionInteriorWidth = Math.max(
    0.04,
    width / 2 - panelThickness * 1.5,
  );
  const splitLeftSectionCenterX = -width / 4 + panelThickness / 4;
  const splitRightSectionLeft = panelThickness / 2;
  const splitHangerY =
    height - panelThickness - SPLIT_OVERBED_HANGER_DROP;
  const bridgeUpperHeight = height - BRIDGE_SHELF_ROW_HEIGHT;
  const bridgeUpperInteriorHeight = Math.max(
    0.04,
    bridgeUpperHeight - panelThickness * 1.5,
  );
  const bridgeLowerInteriorHeight = Math.max(
    0.04,
    BRIDGE_SHELF_ROW_HEIGHT - panelThickness * 1.5,
  );
  const doorGap = 0.004;
  const doorThickness = Math.min(0.012, panelThickness * 0.55);
  const doorSectionWidth = width / resolvedDoorCount;
  const doorWidth = Math.max(0.04, doorSectionWidth - doorGap * 2);
  const doorHeight = height - doorGap * 2;
  const doorZ = cabinet.depth / 2 + doorThickness / 2;

  useEffect(() => () => cabinetTexture.dispose(), [cabinetTexture]);

  return (
    <group position={[positionX, baseY, 0]}>
      <TopCabinetPanel
        args={[interiorWidth, interiorHeight, backThickness]}
        position={[
          0,
          height / 2,
          -cabinet.depth / 2 + backThickness / 2,
        ]}
        texture={cabinetTexture}
      />

      {[-1, 1].map((side) => (
        <TopCabinetPanel
          key={`top-cabinet-side-${side}`}
          args={[panelThickness, height, cabinet.depth]}
          position={[
            side * (width / 2 - panelThickness / 2),
            height / 2,
            0,
          ]}
          texture={cabinetTexture}
        />
      ))}

      {[-1, 1].map((edge) => (
        <TopCabinetPanel
          key={`top-cabinet-horizontal-${edge}`}
          args={[width, panelThickness, cabinet.depth]}
          position={[
            0,
            edge < 0 ? panelThickness / 2 : height - panelThickness / 2,
            0,
          ]}
          texture={cabinetTexture}
        />
      ))}

      {layout === "standard"
        ? Array.from({ length: resolvedSeparatorCount }, (_, index) => {
        const isOuterQuarterSeparator =
          resolvedSeparatorCount === 3 && (index === 0 || index === 2);

        if (isOuterQuarterSeparator && outerSeparatorMode === "none") {
          return null;
        }

        if (isOuterQuarterSeparator && outerSeparatorMode === "horizontal") {
          return (
            <TopCabinetPanel
              key={`top-cabinet-horizontal-separator-${index}`}
              args={[
                horizontalSeparatorWidth,
                panelThickness,
                cabinet.depth - backThickness,
              ]}
              position={[
                index === 0
                  ? -horizontalSeparatorOffsetX
                  : horizontalSeparatorOffsetX,
                height / 2,
                backThickness / 2,
              ]}
              texture={cabinetTexture}
            />
          );
        }

        return (
          <TopCabinetPanel
            key={`top-cabinet-separator-${index}`}
            args={[
              panelThickness,
              interiorHeight,
              cabinet.depth - backThickness,
            ]}
            position={[
              -width / 2 +
                (width * (index + 1)) / compartmentColumnCount,
              height / 2,
              backThickness / 2,
            ]}
            texture={cabinetTexture}
          />
        );
          })
        : null}

      {layout === "standard"
        ? Array.from({ length: horizontalSeparatorCount }, (_, index) => (
        <TopCabinetPanel
          key={`top-cabinet-full-horizontal-separator-${index}`}
          args={[
            interiorWidth,
            panelThickness,
            cabinet.depth - backThickness,
          ]}
          position={[
            0,
            panelThickness +
              (interiorHeight * (index + 1)) /
                (horizontalSeparatorCount + 1),
            backThickness / 2,
          ]}
          texture={cabinetTexture}
        />
          ))
        : null}

      {layout === "split" ? (
        <>
          <TopCabinetPanel
            args={[
              panelThickness,
              interiorHeight,
              cabinet.depth - backThickness,
            ]}
            position={[0, height / 2, backThickness / 2]}
            texture={cabinetTexture}
          />
          {Array.from(
            { length: splitCompartmentCount - 1 },
            (_, index) => (
              <TopCabinetPanel
                key={`split-overbed-shelf-${index}`}
                args={[
                  splitSectionInteriorWidth,
                  panelThickness,
                  cabinet.depth - backThickness,
                ]}
                position={[
                  splitLeftSectionCenterX,
                  panelThickness +
                    (interiorHeight * (index + 1)) /
                      splitCompartmentCount,
                  backThickness / 2,
                ]}
                texture={cabinetTexture}
              />
            ),
          )}
          {[0.3, 0.7].map((hangerPosition, hangerIndex) => {
            const hangerX =
              splitRightSectionLeft +
              splitSectionInteriorWidth * hangerPosition;
            const clothesHangerZ =
              cabinet.depth * (hangerIndex === 0 ? 0.02 : 0.24);

            return (
              <group key={`split-overbed-hanger-${hangerIndex}`}>
                <mesh
                  castShadow
                  receiveShadow
                  position={[hangerX, splitHangerY, backThickness / 2]}
                  rotation={[Math.PI / 2, 0, 0]}
                >
                  <cylinderGeometry
                    args={[
                      SPLIT_OVERBED_HANGER_RADIUS,
                      SPLIT_OVERBED_HANGER_RADIUS,
                      cabinet.depth - backThickness,
                      24,
                    ]}
                  />
                  <meshStandardMaterial
                    color="#9da3a2"
                    metalness={0.82}
                    roughness={0.24}
                  />
                </mesh>
                <CabinetClothesHanger
                  position={[
                    hangerX,
                    splitHangerY - SPLIT_OVERBED_CLOTHES_HANGER_DROP,
                    clothesHangerZ,
                  ]}
                />
              </group>
            );
          })}
        </>
      ) : null}

      {layout === "bridge" ? (
        <>
          <TopCabinetPanel
            args={[
              interiorWidth,
              panelThickness,
              cabinet.depth - backThickness,
            ]}
            position={[0, BRIDGE_SHELF_ROW_HEIGHT, backThickness / 2]}
            texture={cabinetTexture}
          />
          {[-1, 1].map((side) => (
            <TopCabinetPanel
              key={`bridge-lower-separator-${side}`}
              args={[
                panelThickness,
                bridgeLowerInteriorHeight,
                cabinet.depth - backThickness,
              ]}
              position={[
                side * (interiorWidth / 6),
                panelThickness + bridgeLowerInteriorHeight / 2,
                backThickness / 2,
              ]}
              texture={cabinetTexture}
            />
          ))}
          <TopCabinetPanel
            args={[
              panelThickness,
              bridgeUpperInteriorHeight,
              cabinet.depth - backThickness,
            ]}
            position={[
              0,
              BRIDGE_SHELF_ROW_HEIGHT +
                panelThickness / 2 +
                bridgeUpperInteriorHeight / 2,
              backThickness / 2,
            ]}
            texture={cabinetTexture}
          />
          <TopCabinetPanel
            args={[
              interiorWidth,
              panelThickness,
              cabinet.depth - backThickness,
            ]}
            position={[
              0,
              BRIDGE_SHELF_ROW_HEIGHT +
                panelThickness / 2 +
                bridgeUpperInteriorHeight / 2,
              backThickness / 2,
            ]}
            texture={cabinetTexture}
          />
        </>
      ) : null}

      {hasDoor
        ? layout === "bridge"
          ? Array.from({ length: 4 }, (_, index) => {
              const hinge: CabinetDoorHinge =
                index % 2 === 0 ? "left" : "right";
              const doorSectionWidth = width / 4;
              const bridgeDoorWidth = Math.max(
                0.04,
                doorSectionWidth - doorGap * 2,
              );
              const bridgeDoorHeight = Math.max(
                0.04,
                bridgeUpperHeight - doorGap * 2,
              );
              const sectionLeft = -width / 2 + doorSectionWidth * index;
              const sectionRight = sectionLeft + doorSectionWidth;
              const hingeX =
                hinge === "left"
                  ? sectionLeft + doorGap
                  : sectionRight - doorGap;
              const doorCenterFromHinge =
                hinge === "left"
                  ? bridgeDoorWidth / 2
                  : -bridgeDoorWidth / 2;
              const handleX =
                hinge === "left"
                  ? bridgeDoorWidth - 0.05
                  : -bridgeDoorWidth + 0.05;
              const doorCenterY =
                BRIDGE_SHELF_ROW_HEIGHT +
                bridgeUpperHeight / 2;

              return (
                <CabinetDoorPivot
                  key={`bridge-overbed-door-${index}`}
                  hinge={hinge}
                  isOpen={isOpen}
                  positionX={hingeX}
                  positionZ={doorZ}
                >
                  <TopCabinetPanel
                    args={[
                      bridgeDoorWidth,
                      bridgeDoorHeight,
                      doorThickness,
                    ]}
                    position={[doorCenterFromHinge, doorCenterY, 0]}
                    texture={cabinetTexture}
                  />
                  <CabinetDoorHandle
                    positionX={handleX}
                    positionY={doorCenterY}
                    surfaceZ={doorThickness / 2}
                  />
                </CabinetDoorPivot>
              );
            })
          : Array.from({ length: resolvedDoorCount }, (_, index) => {
            const hinge: CabinetDoorHinge =
              preferredDoorHinge ??
              (index % 2 === 0 ? "left" : "right");
            const sectionLeft = -width / 2 + doorSectionWidth * index;
            const sectionRight = sectionLeft + doorSectionWidth;
            const hingeX =
              hinge === "left"
                ? sectionLeft + doorGap
                : sectionRight - doorGap;
            const doorCenterFromHinge =
              hinge === "left" ? doorWidth / 2 : -doorWidth / 2;
            const handleX =
              hinge === "left" ? doorWidth - 0.05 : -doorWidth + 0.05;

            return (
              <CabinetDoorPivot
                key={`top-cabinet-door-${index}`}
                hinge={hinge}
                isOpen={isOpen}
                positionX={hingeX}
                positionZ={doorZ}
              >
                <TopCabinetPanel
                  args={[doorWidth, doorHeight, doorThickness]}
                  position={[doorCenterFromHinge, height / 2, 0]}
                  texture={cabinetTexture}
                />
                <CabinetDoorHandle
                  positionX={handleX}
                  positionY={height / 2}
                  surfaceZ={doorThickness / 2}
                />
              </CabinetDoorPivot>
            );
          })
        : null}

      {label ? (
        <MeasurementLabel
          color="#8ca084"
          position={[
            0,
            CABINET_TOP_LEVEL - baseY + TOP_CABINET_LABEL_HEIGHT / 2,
            cabinet.depth / 2 + 0.045,
          ]}
          renderOrder={34}
          text={label}
        />
      ) : null}

      {showMeasurements ? (
        showHeightMeasurement ? (
          <CabinetMeasurementGuide
            axis="y"
            length={height}
            linePosition={[-width / 2, height / 2, cabinet.depth / 2]}
            labelPosition={[
              -width / 2 + 0.15,
              height / 2,
              cabinet.depth / 2 + 0.026,
            ]}
          />
        ) : (
          <CabinetMeasurementGuide
            axis="x"
            length={width}
            linePosition={[0, height, cabinet.depth / 2]}
            labelPosition={[0, height - 0.11, cabinet.depth / 2 + 0.026]}
          />
        )
      ) : null}
    </group>
  );
}
