"use client";

import { Fragment, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Mattress } from "./Mattress";
import type { VerticalWallBedAddOn } from "./add-ons/types";
import type {
  VerticalWallBedDimensions,
  VerticalWallBedSize,
} from "./constants";
import {
  DEFAULT_VERTICAL_WALL_BED_SIZE,
  VERTICAL_WALL_BED_ASSETS,
  VERTICAL_WALL_BED_DIMENSIONS,
} from "./constants";
import { BeveledBoxGeometry } from "../geometry";
import { WoodFrame, WoodPanel } from "./WoodPanel";
import { ContactShade } from "../wall-bed-scene/ContactShade";
import { useIsMobileCameraViewport } from "../wall-bed-scene/CameraControls";
import {
  FLOOR_RAIL_DEPTH,
  MOBILE_NAME_LABEL_SCALE_MULTIPLIER,
} from "../wall-bed-scene/scene-config";
import { useVerticalWallBedOpenAnimation } from "./use-open-animation";
import { WallBedHandle } from "./WallBedHandle";

type VerticalWallBedProps = {
  isOpen: boolean;
  dimensions?: VerticalWallBedDimensions;
  addOns?: VerticalWallBedAddOn[];
  label?: string;
  measurementMode?: MeasurementMode;
  showExtendedMeasurements?: boolean;
  showMeasurements?: boolean;
  size?: VerticalWallBedSize;
  woodTextureUrl?: string;
};

type VerticalWallBedDimensionsProps = {
  dimensions: VerticalWallBedDimensions;
};
type VerticalWallBedWoodProps = {
  woodTextureUrl: string;
};

const MEASUREMENT_COLORS = {
  width: "#dc2626",
  height: "#16a34a",
  depth: "#2563eb",
  projection: "#7c3aed",
} as const;
const MEASUREMENT_LINE_THICKNESS = 0.012;
const FITTED_LABEL_INNER_PADDING_X = 13;
export type LabelTextureStyle = {
  canvasHeight: number;
  canvasWidth: number;
  fontSize: number;
  lineWidth: number;
  radius: number;
  rectInsetX: number;
  rectInsetY: number;
};
const MEASUREMENT_LABEL_TEXTURE_STYLE = {
  canvasHeight: 120,
  canvasWidth: 360,
  fontSize: 48,
  lineWidth: 5,
  radius: 28,
  rectInsetX: 19,
  rectInsetY: 21,
} as const satisfies LabelTextureStyle;
const BED_LABEL_TEXTURE_STYLE = {
  canvasHeight: 120,
  canvasWidth: 360,
  fontSize: 48,
  lineWidth: 5,
  radius: 28,
  rectInsetX: 19,
  rectInsetY: 21,
} as const satisfies LabelTextureStyle;

type MeasurementAxis = "x" | "y" | "z";
type MeasurementMode = "full" | "height" | "width";

function formatMeasurementCentimeters(value: number) {
  return `${Number((value * 100).toFixed(1))} cm`;
}

function getLineGeometryArgs(
  axis: MeasurementAxis,
  length: number,
): [number, number, number] {
  if (axis === "x") {
    return [length, MEASUREMENT_LINE_THICKNESS, MEASUREMENT_LINE_THICKNESS];
  }

  if (axis === "y") {
    return [MEASUREMENT_LINE_THICKNESS, length, MEASUREMENT_LINE_THICKNESS];
  }

  return [MEASUREMENT_LINE_THICKNESS, MEASUREMENT_LINE_THICKNESS, length];
}

type MeasurementLineProps = {
  axis: MeasurementAxis;
  color: string;
  length: number;
  position: readonly [number, number, number];
};

function MeasurementLine({
  axis,
  color,
  length,
  position,
}: MeasurementLineProps) {
  const lineArgs = getLineGeometryArgs(axis, length);

  return (
    <mesh position={position} renderOrder={20}>
      <boxGeometry args={lineArgs} />
      <meshBasicMaterial
        color={color}
        toneMapped={false}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}

function drawRoundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(
    x + width,
    y + height,
    x + width - radius,
    y + height,
  );
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}

function useMeasurementLabelTexture(
  text: string,
  color: string,
  style: LabelTextureStyle,
  fitText: boolean,
) {
  const labelTexture = useMemo(() => {
    if (typeof document === "undefined") {
      return null;
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) {
      return null;
    }

    const font = `700 ${style.fontSize}px Arial, sans-serif`;

    context.font = font;

    const width = fitText
      ? Math.ceil(
          context.measureText(text).width +
            (style.rectInsetX + FITTED_LABEL_INNER_PADDING_X) * 2,
        )
      : style.canvasWidth;
    const height = style.canvasHeight;

    canvas.width = width;
    canvas.height = height;
    context.clearRect(0, 0, width, height);
    drawRoundRect(
      context,
      style.rectInsetX,
      style.rectInsetY,
      width - style.rectInsetX * 2,
      height - style.rectInsetY * 2,
      style.radius,
    );
    context.fillStyle = "rgba(253, 252, 248, 0.92)";
    context.fill();
    context.lineWidth = style.lineWidth;
    context.strokeStyle = color;
    context.stroke();
    context.fillStyle = "#22352b";
    context.font = font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, width / 2, height / 2 + 1);

    const nextTexture = new THREE.CanvasTexture(canvas);

    nextTexture.colorSpace = THREE.SRGBColorSpace;
    nextTexture.anisotropy = 4;
    nextTexture.needsUpdate = true;

    return { texture: nextTexture, width };
  }, [
    color,
    fitText,
    style.canvasHeight,
    style.canvasWidth,
    style.fontSize,
    style.lineWidth,
    style.radius,
    style.rectInsetX,
    style.rectInsetY,
    text,
  ]);

  useEffect(
    () => () => {
      labelTexture?.texture.dispose();
    },
    [labelTexture],
  );

  return labelTexture;
}

type MeasurementLabelProps = {
  color: string;
  fitText?: boolean;
  mobileScaleMultiplier?: number;
  position: readonly [number, number, number];
  renderOrder?: number;
  scale?: readonly [number, number, number];
  style?: LabelTextureStyle;
  text: string;
};

export function MeasurementLabel({
  color,
  fitText = true,
  mobileScaleMultiplier = 1,
  position,
  renderOrder = 30,
  scale = [0.54, 0.18, 1],
  style = MEASUREMENT_LABEL_TEXTURE_STYLE,
  text,
}: MeasurementLabelProps) {
  const isMobileViewport = useIsMobileCameraViewport();
  const labelTexture = useMeasurementLabelTexture(text, color, style, fitText);
  const responsiveScaleMultiplier = isMobileViewport
    ? mobileScaleMultiplier
    : 1;

  if (!labelTexture) {
    return null;
  }

  const resolvedScale = fitText
    ? ([
        ((scale[1] * labelTexture.width) / style.canvasHeight) *
          responsiveScaleMultiplier,
        scale[1] * responsiveScaleMultiplier,
        scale[2],
      ] as const)
    : ([
        scale[0] * responsiveScaleMultiplier,
        scale[1] * responsiveScaleMultiplier,
        scale[2],
      ] as const);

  return (
    <sprite position={position} scale={resolvedScale} renderOrder={renderOrder}>
      <spriteMaterial
        toneMapped={false}
        map={labelTexture.texture}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </sprite>
  );
}

type BedNameLabelProps = {
  dimensions: VerticalWallBedDimensions;
  label: string;
};

function BedNameLabel({ dimensions, label }: BedNameLabelProps) {
  const { bed } = dimensions;
  const labelY = bed.length / 2 - bed.pivotOffsetY;
  const labelZ = bed.panelCenterZ + bed.panelThickness / 2 + 0.08;

  return (
    <MeasurementLabel
      color="#8ca084"
      fitText
      mobileScaleMultiplier={MOBILE_NAME_LABEL_SCALE_MULTIPLIER}
      position={[0, labelY, labelZ]}
      renderOrder={35}
      scale={[0.54, 0.18, 1]}
      style={BED_LABEL_TEXTURE_STYLE}
      text={label}
    />
  );
}

function Cabinet({
  dimensions,
  woodTextureUrl,
}: VerticalWallBedDimensionsProps & VerticalWallBedWoodProps) {
  const { cabinet } = dimensions;
  const isBackPlankVertical = cabinet.backPlankOrientation === "vertical";
  const backPlankArgs: [number, number, number] = isBackPlankVertical
    ? [
        cabinet.backPlankHeight,
        cabinet.height - cabinet.rail * 2,
        cabinet.backPlankDepth,
      ]
    : [
        cabinet.width - cabinet.rail * 2,
        cabinet.backPlankHeight,
        cabinet.backPlankDepth,
      ];

  return (
    <group>
      <ContactShade
        floor
        width={cabinet.width}
        height={cabinet.depth}
        position={[0, 0, 0]}
      />
      <ContactShade
        hollow
        width={cabinet.width - cabinet.rail}
        height={cabinet.height - cabinet.rail}
        position={[0, cabinet.height / 2, -cabinet.depth / 2 - FLOOR_RAIL_DEPTH]}
        spread={0.34}
        strength={0.15}
      />
      <WoodPanel
        args={backPlankArgs}
        position={[
          0,
          isBackPlankVertical ? cabinet.height / 2 : cabinet.backPlankY,
          -cabinet.depth / 2 + cabinet.backPlankDepth / 2,
        ]}
        textureUrl={woodTextureUrl}
      />
      <WoodFrame
        args={[cabinet.width, cabinet.height, cabinet.depth]}
        rail={cabinet.rail}
        bottom={cabinet.baseHeight}
        textureUrl={woodTextureUrl}
      />
    </group>
  );
}

// Keep the nominal footprint unchanged. The moving leaf needs
// space for a leg on either side and for its lower edge to swing past the sill.
function getMovingPanel(
  { bed, cabinet, hinge, leg }: VerticalWallBedDimensions,
  size: VerticalWallBedSize,
) {
  if (size === "simple") {
    return { width: bed.width, length: bed.length, pivotOffsetY: bed.pivotOffsetY };
  }
  const sideGap = 0.01;
  const topGap = 0.014;
  const bottomGap = 0.022;
  const bottom = cabinet.baseHeight + bottomGap;
  const top = cabinet.height - cabinet.rail - topGap;
  return {
    width: cabinet.width - 2 * (cabinet.rail + leg.width + sideGap),
    length: top - bottom,
    pivotOffsetY: hinge.y - bottom,
  };
}

function BedFrame({
  panel,
  dimensions,
  size,
  woodTextureUrl,
}: VerticalWallBedDimensionsProps &
  VerticalWallBedWoodProps & {
    panel: ReturnType<typeof getMovingPanel>;
    size: VerticalWallBedSize;
  }) {
  const { bed } = dimensions;
  const bedCenterY = panel.length / 2 - panel.pivotOffsetY;
  const split = size === "twin" || size === "queen";
  const joint = 0.003;
  const width = split ? (panel.width - joint) / 2 : panel.width;

  return (
    <group position={[0, bedCenterY, bed.panelCenterZ]}>
      {(split ? [-1, 1] : [0]).map((side) => (
        <WoodPanel
          key={side}
          args={[width, panel.length, bed.panelThickness]}
          position={[side * (width + joint) / 2, 0, 0]}
          textureUrl={woodTextureUrl}
        />
      ))}
      {split ? (
        <mesh position-z={bed.panelThickness / 2 - 0.004}>
          <boxGeometry args={[joint, panel.length - 0.002, 0.002]} />
          <meshStandardMaterial color="#5f5851" roughness={0.86} />
        </mesh>
      ) : null}
    </group>
  );
}

type CabinetMeasurementGuideProps = {
  axis: MeasurementAxis;
  length: number;
  linePosition: readonly [number, number, number];
  labelPosition: readonly [number, number, number];
};

export function CabinetMeasurementGuide({
  axis,
  length,
  linePosition,
  labelPosition,
}: CabinetMeasurementGuideProps) {
  const color =
    axis === "x"
      ? MEASUREMENT_COLORS.width
      : axis === "y"
        ? MEASUREMENT_COLORS.height
        : MEASUREMENT_COLORS.depth;

  return (
    <>
      <MeasurementLine
        axis={axis}
        color={color}
        length={length}
        position={linePosition}
      />
      <MeasurementLabel
        color={color}
        position={labelPosition}
        text={formatMeasurementCentimeters(length)}
      />
    </>
  );
}

function Handle({ dimensions }: VerticalWallBedDimensionsProps) {
  const { bed, handle } = dimensions;
  const handleY = bed.length - bed.pivotOffsetY - handle.yFromBedEnd;
  const frameBackZ = bed.panelCenterZ + bed.panelThickness / 2;

  return (
    <WallBedHandle
      dimensions={{
        barRadius: handle.barRadius,
        depth: handle.depth,
        postInset: handle.postInsetX,
        postRadius: handle.postRadius,
        width: handle.width,
      }}
      positionX={0}
      positionY={handleY}
      surfaceZ={frameBackZ}
    />
  );
}

type MeasurementGuidesProps = VerticalWallBedDimensionsProps & {
  measurementMode: MeasurementMode;
};

function MeasurementGuides({
  dimensions,
  measurementMode,
}: MeasurementGuidesProps) {
  const { bed, cabinet, hinge } = dimensions;
  const frontZ = cabinet.depth / 2;
  const cabinetBackZ = -cabinet.depth / 2;
  const rightSideX = cabinet.width / 2;
  const leftSideX = -cabinet.width / 2;
  const widthLineY = cabinet.height;
  const depthLineY = cabinet.height / 2;
  const projectionEndZ = hinge.z + bed.length - bed.pivotOffsetY;
  const projectionLength = projectionEndZ - cabinetBackZ;
  const projectionLineX = rightSideX;
  const projectionLineY = 0;
  const projectionLineZ = cabinetBackZ + projectionLength / 2;
  const showDepthMeasurement = measurementMode === "full";
  const showHeightMeasurement =
    measurementMode === "full" || measurementMode === "height";
  const showProjectionMeasurement = measurementMode === "full";
  const showWidthMeasurement =
    measurementMode === "full" || measurementMode === "width";

  return (
    <group>
      {showWidthMeasurement ? (
        <CabinetMeasurementGuide
          axis="x"
          length={cabinet.width}
          linePosition={[0, widthLineY, frontZ]}
          labelPosition={[0, widthLineY - 0.11, frontZ + 0.026]}
        />
      ) : null}

      {showHeightMeasurement ? (
        <CabinetMeasurementGuide
          axis="y"
          length={cabinet.height}
          linePosition={[leftSideX, cabinet.height / 2, frontZ]}
          labelPosition={[
            leftSideX + 0.15,
            cabinet.height / 2,
            frontZ + 0.026,
          ]}
        />
      ) : null}

      {showDepthMeasurement ? (
        <>
          <MeasurementLine
            axis="z"
            color={MEASUREMENT_COLORS.depth}
            length={cabinet.depth}
            position={[rightSideX, depthLineY, 0]}
          />
          <MeasurementLabel
            color={MEASUREMENT_COLORS.depth}
            position={[rightSideX - 0.18, depthLineY + 0.1, 0]}
            text={formatMeasurementCentimeters(cabinet.depth)}
          />
        </>
      ) : null}

      {showProjectionMeasurement ? (
        <>
          <MeasurementLine
            axis="z"
            color={MEASUREMENT_COLORS.projection}
            length={projectionLength}
            position={[projectionLineX, projectionLineY, projectionLineZ]}
          />
          <MeasurementLabel
            color={MEASUREMENT_COLORS.projection}
            position={[
              projectionLineX - 0.24,
              projectionLineY + 0.12,
              projectionLineZ,
            ]}
            text={formatMeasurementCentimeters(projectionLength)}
          />
        </>
      ) : null}
    </group>
  );
}

function SimpleMeasurementGuides({
  dimensions,
  measurementMode,
}: MeasurementGuidesProps) {
  const { bed, cabinet, hinge } = dimensions;
  const wallOffset = cabinet.wallOffset ?? 0;
  const wallZ = -wallOffset;
  const bedExtensionFromPivot = bed.length - bed.pivotOffsetY;
  const totalProjection = wallOffset + hinge.z + bedExtensionFromPivot;
  const guideZ = cabinet.depth / 2 + 0.012;
  const showHeightMeasurement =
    measurementMode === "full" || measurementMode === "height";
  const showProjectionMeasurement = measurementMode === "full";
  const showWidthMeasurement =
    measurementMode === "full" || measurementMode === "width";

  return (
    <group>
      {showWidthMeasurement ? (
        <CabinetMeasurementGuide
          axis="x"
          length={cabinet.width}
          linePosition={[0, cabinet.height, guideZ]}
          labelPosition={[0, cabinet.height - 0.11, guideZ + 0.026]}
        />
      ) : null}

      {showHeightMeasurement ? (
        <CabinetMeasurementGuide
          axis="y"
          length={cabinet.height}
          linePosition={[-cabinet.width / 2, cabinet.height / 2, guideZ]}
          labelPosition={[
            -cabinet.width / 2 + 0.15,
            cabinet.height / 2,
            guideZ + 0.026,
          ]}
        />
      ) : null}

      {showProjectionMeasurement ? (
        <>
          <MeasurementLine
            axis="z"
            color={MEASUREMENT_COLORS.projection}
            length={totalProjection}
            position={[
              cabinet.width / 2,
              0.012,
              wallZ + totalProjection / 2,
            ]}
          />
          <MeasurementLabel
            color={MEASUREMENT_COLORS.projection}
            position={[
              cabinet.width / 2 - 0.24,
              0.13,
              wallZ + totalProjection / 2,
            ]}
            text={formatMeasurementCentimeters(totalProjection)}
          />
        </>
      ) : null}
    </group>
  );
}

export function VerticalWallBed({
  isOpen,
  dimensions = VERTICAL_WALL_BED_DIMENSIONS,
  addOns = [],
  label,
  measurementMode,
  showExtendedMeasurements,
  showMeasurements = true,
  size = DEFAULT_VERTICAL_WALL_BED_SIZE,
  woodTextureUrl = VERTICAL_WALL_BED_ASSETS.whiteWoodTextureUrl,
}: VerticalWallBedProps) {
  const { cabinet, hinge, leg } = dimensions;
  const floorShadow = useRef<THREE.Group>(null);
  const bedPivot = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);

  useVerticalWallBedOpenAnimation({
    isOpen,
    bedPivot,
    floorShadow,
    leftLeg,
    rightLeg,
  });

  const addOnContext = {
    isOpen,
    dimensions,
  };
  const resolvedMeasurementMode =
    measurementMode ??
    (showExtendedMeasurements === false ? "width" : "full");
  const panel = getMovingPanel(dimensions, size);
  const bedFrameEndY = panel.length - panel.pivotOffsetY;
  const legMountY = bedFrameEndY - leg.frameEdgeInset;
  const simpleLegMountYs = [legMountY, ...(leg.additionalMountYs ?? [])];

  const underBed = (
    <group ref={floorShadow} position-z={hinge.z}>
      <ContactShade
        floor
        width={panel.width * 0.89}
        height={bedFrameEndY * 0.91}
        position={[0, 0, bedFrameEndY * 0.455]}
        spread={0.68}
        strength={0.36}
      />
    </group>
  );

  if (size === "simple") {
    return (
      <group>
        {underBed}
        <ContactShade
          floor
          position={[0, 0, 0]}
          width={cabinet.width}
          height={cabinet.depth}
        />
        <WoodPanel
          position={[0, cabinet.baseHeight / 2, 0]}
          args={[cabinet.width, cabinet.baseHeight, cabinet.depth]}
          textureUrl={woodTextureUrl}
        />

        {showMeasurements ? (
          <SimpleMeasurementGuides
            dimensions={dimensions}
            measurementMode={resolvedMeasurementMode}
          />
        ) : null}

        <group ref={bedPivot} position={[0, hinge.y, hinge.z]}>
          <BedFrame
            panel={panel}
            dimensions={dimensions}
            size={size}
            woodTextureUrl={woodTextureUrl}
          />
          <Mattress dimensions={dimensions} />
          {label ? <BedNameLabel dimensions={dimensions} label={label} /> : null}

          {simpleLegMountYs.map((mountY) => (
            <WoodPanel
              key={mountY}
              position={[0, mountY, leg.length / 2]}
              args={[leg.width, leg.depth, leg.length]}
              textureUrl={woodTextureUrl}
            />
          ))}
        </group>

        {addOns.map((addOn) => (
          <Fragment key={addOn.id}>{addOn.render(addOnContext)}</Fragment>
        ))}
      </group>
    );
  }

  return (
    <group>
      {underBed}
      <Cabinet dimensions={dimensions} woodTextureUrl={woodTextureUrl} />
      {showMeasurements ? (
        <MeasurementGuides
          dimensions={dimensions}
          measurementMode={resolvedMeasurementMode}
        />
      ) : null}

      <group ref={bedPivot} position={[0, hinge.y, hinge.z]}>
        <BedFrame
          panel={panel}
          dimensions={dimensions}
          size={size}
          woodTextureUrl={woodTextureUrl}
        />
        <Mattress dimensions={dimensions} />
        {label ? <BedNameLabel dimensions={dimensions} label={label} /> : null}
        <Handle dimensions={dimensions} />
        {[-1, 1].map((side) => (
          <group
            key={`leg-${side}`}
            ref={side === -1 ? leftLeg : rightLeg}
            position={[
              side * (panel.width / 2 + leg.width / 2),
              legMountY + leg.depth / 2,
              leg.mountOffsetZ,
            ]}
          >
            {/* Pivot at the top corner so the full leg folds inward.
                The opposite offset keeps the deployed foot in place. */}
            <mesh castShadow receiveShadow position={[0, -leg.depth / 2, leg.length / 2]}>
              <BeveledBoxGeometry
                args={[leg.width, leg.depth, leg.length]}
                segments={1}
                radius={0.002}
              />
              <meshStandardMaterial
                color="#aaa6a0"
                metalness={0.74}
                roughness={0.35}
              />
            </mesh>
          </group>
        ))}
      </group>

      {addOns.map((addOn) => (
        <Fragment key={addOn.id}>{addOn.render(addOnContext)}</Fragment>
      ))}
    </group>
  );
}
