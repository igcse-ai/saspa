"use client";

import { WoodPanel } from "../WoodPanel";
import { ContactShade } from "../../wall-bed-scene/ContactShade";
import {
  FLOOR_RAIL_DEPTH,
  MOBILE_NAME_LABEL_SCALE_MULTIPLIER,
} from "../../wall-bed-scene/scene-config";
import {
  CabinetMeasurementGuide,
  MeasurementLabel,
} from "../VerticalWallBed";
import type { VerticalWallBedDimensions } from "../constants";
import {
  CabinetDoorHandle,
  type CabinetDoorHinge,
  CabinetDoorPivot,
} from "./CabinetDoorHandle";
import {
  CabinetHangingRail,
  HANGING_RAIL_DROP_FROM_CABINET_CEILING,
} from "./CabinetOne";

export const VERTICAL_TOP_CABINET_HEIGHT = 0.5;
export const CABINET_TOP_LEVEL = 2.14;
const TOP_CABINET_LABEL_HEIGHT = 0.18;
const BRIDGE_SHELF_ROW_HEIGHT = 0.2;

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
  const splitRightSectionCenterX = width / 4 - panelThickness / 4;
  const splitHangerY =
    height - panelThickness - HANGING_RAIL_DROP_FROM_CABINET_CEILING;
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

  return (
    <group position={[positionX, baseY, 0]}>
      <ContactShade
        width={width}
        height={height}
        position={[0, height / 2, -cabinet.depth / 2 - FLOOR_RAIL_DEPTH]}
      />
      <ContactShade
        hollow
        width={interiorWidth}
        height={interiorHeight}
        position={[0, height / 2, -cabinet.depth / 2 + backThickness]}
        strength={0.19}
      />
      <WoodPanel
        recessed
        args={[interiorWidth, interiorHeight, backThickness]}
        position={[
          0,
          height / 2,
          -cabinet.depth / 2 + backThickness / 2,
        ]}
        textureUrl={woodTextureUrl}
      />

      {[-1, 1].map((side) => (
        <WoodPanel
          key={`top-cabinet-side-${side}`}
          args={[panelThickness, height, cabinet.depth]}
          position={[
            side * (width / 2 - panelThickness / 2),
            height / 2,
            0,
          ]}
          textureUrl={woodTextureUrl}
        />
      ))}

      {[-1, 1].map((edge) => (
        <WoodPanel
          key={`top-cabinet-horizontal-${edge}`}
          args={[width, panelThickness, cabinet.depth]}
          position={[
            0,
            edge < 0 ? panelThickness / 2 : height - panelThickness / 2,
            0,
          ]}
          textureUrl={woodTextureUrl}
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
            <WoodPanel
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
              textureUrl={woodTextureUrl}
            />
          );
        }

        return (
          <WoodPanel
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
            textureUrl={woodTextureUrl}
          />
        );
          })
        : null}

      {layout === "standard"
        ? Array.from({ length: horizontalSeparatorCount }, (_, index) => (
        <WoodPanel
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
          textureUrl={woodTextureUrl}
        />
          ))
        : null}

      {layout === "split" ? (
        <>
          <WoodPanel
            args={[
              panelThickness,
              interiorHeight,
              cabinet.depth - backThickness,
            ]}
            position={[0, height / 2, backThickness / 2]}
            textureUrl={woodTextureUrl}
          />
          {Array.from(
            { length: splitCompartmentCount - 1 },
            (_, index) => (
              <WoodPanel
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
                textureUrl={woodTextureUrl}
              />
            ),
          )}
          <CabinetHangingRail
            hangerXs={[
              -splitSectionInteriorWidth * 0.23,
              splitSectionInteriorWidth * 0.23,
            ]}
            cabinetDepth={cabinet.depth - backThickness}
            position={[
              splitRightSectionCenterX,
              splitHangerY,
              -cabinet.depth / 2 + backThickness,
            ]}
          />
        </>
      ) : null}

      {layout === "bridge" ? (
        <>
          <WoodPanel
            args={[
              interiorWidth,
              panelThickness,
              cabinet.depth - backThickness,
            ]}
            position={[0, BRIDGE_SHELF_ROW_HEIGHT, backThickness / 2]}
            textureUrl={woodTextureUrl}
          />
          {[-1, 1].map((side) => (
            <WoodPanel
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
              textureUrl={woodTextureUrl}
            />
          ))}
          <WoodPanel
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
            textureUrl={woodTextureUrl}
          />
          <WoodPanel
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
            textureUrl={woodTextureUrl}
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
                  <WoodPanel
                    args={[
                      bridgeDoorWidth,
                      bridgeDoorHeight,
                      doorThickness,
                    ]}
                    position={[doorCenterFromHinge, doorCenterY, 0]}
                    textureUrl={woodTextureUrl}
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
                <WoodPanel
                  args={[doorWidth, doorHeight, doorThickness]}
                  position={[doorCenterFromHinge, height / 2, 0]}
                  textureUrl={woodTextureUrl}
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
          mobileScaleMultiplier={MOBILE_NAME_LABEL_SCALE_MULTIPLIER}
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
