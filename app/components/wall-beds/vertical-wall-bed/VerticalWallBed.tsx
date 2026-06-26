"use client";

import { useLoader } from "@react-three/fiber";
import { Fragment, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { VerticalWallBedAddOn } from "./add-ons";
import type { VerticalWallBedDimensions } from "./constants";
import {
  VERTICAL_WALL_BED_ASSETS,
  VERTICAL_WALL_BED_COLORS,
  VERTICAL_WALL_BED_DIMENSIONS,
} from "./constants";
import { BeveledBoxGeometry } from "../geometry";
import { useVerticalWallBedOpenAnimation } from "./use-open-animation";

type VerticalWallBedProps = {
  isOpen: boolean;
  dimensions?: VerticalWallBedDimensions;
  addOns?: VerticalWallBedAddOn[];
  showMeasurements?: boolean;
};

type VerticalWallBedDimensionsProps = {
  dimensions: VerticalWallBedDimensions;
};

const MEASUREMENT_COLORS = {
  width: "#dc2626",
  height: "#16a34a",
  depth: "#2563eb",
  projection: "#7c3aed",
} as const;
const MEASUREMENT_LINE_THICKNESS = 0.012;

type MeasurementAxis = "x" | "y" | "z";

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

function useMeasurementLabelTexture(text: string, color: string) {
  const texture = useMemo(() => {
    if (typeof document === "undefined") {
      return null;
    }

    const canvas = document.createElement("canvas");
    const width = 420;
    const height = 132;
    const context = canvas.getContext("2d");

    if (!context) {
      return null;
    }

    canvas.width = width;
    canvas.height = height;
    context.clearRect(0, 0, width, height);
    drawRoundRect(context, 16, 22, width - 32, height - 44, 32);
    context.fillStyle = "rgba(253, 252, 248, 0.92)";
    context.fill();
    context.lineWidth = 5;
    context.strokeStyle = color;
    context.stroke();
    context.fillStyle = "#22352b";
    context.font = "700 38px Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, width / 2, height / 2 + 1);

    const nextTexture = new THREE.CanvasTexture(canvas);

    nextTexture.colorSpace = THREE.SRGBColorSpace;
    nextTexture.anisotropy = 4;
    nextTexture.needsUpdate = true;

    return nextTexture;
  }, [color, text]);

  useEffect(
    () => () => {
      texture?.dispose();
    },
    [texture],
  );

  return texture;
}

type MeasurementLabelProps = {
  color: string;
  position: readonly [number, number, number];
  scale?: readonly [number, number, number];
  text: string;
};

function MeasurementLabel({
  color,
  position,
  scale = [0.64, 0.2, 1],
  text,
}: MeasurementLabelProps) {
  const texture = useMeasurementLabelTexture(text, color);

  if (!texture) {
    return null;
  }

  return (
    <sprite position={position} scale={scale} renderOrder={30}>
      <spriteMaterial
        map={texture}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </sprite>
  );
}

function WhiteWoodMaterial({ roughness }: { roughness: number }) {
  const loadedTexture = useLoader(
    THREE.TextureLoader,
    VERTICAL_WALL_BED_ASSETS.whiteWoodTextureUrl,
  );

  const whiteWoodTexture = useMemo(() => {
    const texture = loadedTexture.clone();

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...VERTICAL_WALL_BED_ASSETS.whiteWoodTextureRepeat);
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    return texture;
  }, [loadedTexture]);

  useEffect(() => () => whiteWoodTexture.dispose(), [whiteWoodTexture]);

  return (
    <meshStandardMaterial
      map={whiteWoodTexture}
      roughness={roughness}
    />
  );
}

function Cabinet({ dimensions }: VerticalWallBedDimensionsProps) {
  const { cabinet } = dimensions;

  return (
    <group>
      <mesh
        castShadow
        receiveShadow
        position={[
          0,
          cabinet.backPlankY,
          -cabinet.depth / 2 + cabinet.backPlankDepth / 2,
        ]}
      >
        <BeveledBoxGeometry
          args={[
            cabinet.width - cabinet.rail * 2,
            cabinet.backPlankHeight,
            cabinet.backPlankDepth,
          ]}
        />
        <WhiteWoodMaterial roughness={0.82} />
      </mesh>

      {[-1, 1].map((side) => (
        <mesh
          key={`cabinet-side-${side}`}
          castShadow
          receiveShadow
          position={[
            side * (cabinet.width / 2 - cabinet.rail / 2),
            cabinet.height / 2,
            0,
          ]}
        >
          <BeveledBoxGeometry
            args={[cabinet.rail, cabinet.height, cabinet.depth]}
          />
          <WhiteWoodMaterial roughness={0.78} />
        </mesh>
      ))}

      <mesh
        castShadow
        receiveShadow
        position={[0, cabinet.height - cabinet.rail / 2, 0]}
      >
        <BeveledBoxGeometry args={[cabinet.width, cabinet.rail, cabinet.depth]} />
        <WhiteWoodMaterial roughness={0.78} />
      </mesh>

      <mesh castShadow receiveShadow position={[0, cabinet.baseHeight / 2, 0]}>
        <BeveledBoxGeometry
          args={[cabinet.width, cabinet.baseHeight, cabinet.depth]}
        />
        <WhiteWoodMaterial roughness={0.78} />
      </mesh>
    </group>
  );
}

function BedFrame({ dimensions }: VerticalWallBedDimensionsProps) {
  const { bed } = dimensions;
  const bedCenterY = bed.length / 2 - bed.pivotOffsetY;

  return (
    <mesh castShadow receiveShadow position={[0, bedCenterY, 0]}>
      <BeveledBoxGeometry
        args={[bed.width, bed.length, bed.panelThickness]}
      />
      <WhiteWoodMaterial roughness={0.72} />
    </mesh>
  );
}

function MattressMaterial() {
  const loadedTexture = useLoader(
    THREE.TextureLoader,
    VERTICAL_WALL_BED_ASSETS.mattressTextureUrl,
  );

  const mattressTexture = useMemo(() => {
    const texture = loadedTexture.clone();

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...VERTICAL_WALL_BED_ASSETS.mattressTextureRepeat);
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    return texture;
  }, [loadedTexture]);

  useEffect(() => () => mattressTexture.dispose(), [mattressTexture]);

  return (
    <meshStandardMaterial
      color={VERTICAL_WALL_BED_COLORS.mattressBase}
      map={mattressTexture}
      roughness={0.9}
    />
  );
}

function Mattress({ dimensions }: VerticalWallBedDimensionsProps) {
  const { bed } = dimensions;
  const mattressWidth =
    bed.width - bed.sideRailWidth * 2 - bed.mattressGap * 2;
  const mattressLength =
    bed.length - bed.footRailHeight * 2 - bed.mattressGap * 2;
  const mattressY =
    -bed.pivotOffsetY +
    bed.footRailHeight +
    bed.mattressGap +
    mattressLength / 2;
  const mattressZ =
    -bed.panelThickness / 2 - bed.mattressThickness / 2 + bed.mattressDrop;

  return (
    <mesh castShadow receiveShadow position={[0, mattressY, mattressZ]}>
      <BeveledBoxGeometry
        args={[mattressWidth, mattressLength, bed.mattressThickness]}
        radius={0.045}
      />
      <MattressMaterial />
    </mesh>
  );
}

function Handle({ dimensions }: VerticalWallBedDimensionsProps) {
  const { bed, handle } = dimensions;
  const handleY = bed.length - bed.pivotOffsetY - handle.yFromBedEnd;
  const frameBackZ = bed.panelThickness / 2;
  const postCenterZ = frameBackZ + handle.depth / 2 + 0.004;
  const barZ = frameBackZ + handle.depth + handle.barRadius + 0.004;
  const postXs = [
    -handle.width / 2 + handle.postInsetX,
    handle.width / 2 - handle.postInsetX,
  ];

  return (
    <group>
      <mesh
        castShadow
        receiveShadow
        position={[0, handleY, barZ]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <cylinderGeometry
          args={[handle.barRadius, handle.barRadius, handle.width, 32]}
        />
        <meshStandardMaterial
          color={VERTICAL_WALL_BED_COLORS.handle}
          metalness={0.72}
          roughness={0.24}
        />
      </mesh>

      {postXs.map((postX) => (
        <mesh
          key={`handle-post-${postX}`}
          castShadow
          receiveShadow
          position={[postX, handleY, postCenterZ]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry
            args={[handle.postRadius, handle.postRadius, handle.depth, 24]}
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

function MeasurementGuides({ dimensions }: VerticalWallBedDimensionsProps) {
  const { bed, cabinet, hinge } = dimensions;
  const frontZ = cabinet.depth / 2 + 0.026;
  const cabinetBackZ = -cabinet.depth / 2;
  const rightSideX = cabinet.width / 2 + 0.042;
  const leftSideX = -cabinet.width / 2 - 0.042;
  const widthLineY = cabinet.height + 0.055;
  const depthLineY = cabinet.height / 2;
  const projectionEndZ = hinge.z + bed.length - bed.pivotOffsetY;
  const projectionLength = projectionEndZ - cabinetBackZ;
  const projectionLineX = rightSideX + 0.055;
  const projectionLineY = 0.04;
  const projectionLineZ = cabinetBackZ + projectionLength / 2;

  return (
    <group>
      <MeasurementLine
        axis="x"
        color={MEASUREMENT_COLORS.width}
        length={cabinet.width}
        position={[0, widthLineY, frontZ]}
      />
      <MeasurementLabel
        color={MEASUREMENT_COLORS.width}
        position={[0, widthLineY - 0.11, frontZ + 0.026]}
        text={`Width ${formatMeasurementCentimeters(cabinet.width)}`}
      />

      <MeasurementLine
        axis="y"
        color={MEASUREMENT_COLORS.height}
        length={cabinet.height}
        position={[leftSideX, cabinet.height / 2, frontZ]}
      />
      <MeasurementLabel
        color={MEASUREMENT_COLORS.height}
        position={[leftSideX - 0.15, cabinet.height / 2, frontZ + 0.026]}
        text={`Height ${formatMeasurementCentimeters(cabinet.height)}`}
      />

      <MeasurementLine
        axis="z"
        color={MEASUREMENT_COLORS.depth}
        length={cabinet.depth}
        position={[rightSideX, depthLineY, 0]}
      />
      <MeasurementLabel
        color={MEASUREMENT_COLORS.depth}
        position={[rightSideX + 0.18, depthLineY + 0.1, 0]}
        text={`Depth ${formatMeasurementCentimeters(cabinet.depth)}`}
      />

      <MeasurementLine
        axis="z"
        color={MEASUREMENT_COLORS.projection}
        length={projectionLength}
        position={[projectionLineX, projectionLineY, projectionLineZ]}
      />
      <MeasurementLabel
        color={MEASUREMENT_COLORS.projection}
        position={[
          projectionLineX + 0.24,
          projectionLineY + 0.12,
          projectionLineZ,
        ]}
        scale={[0.78, 0.2, 1]}
        text={`Projection ${formatMeasurementCentimeters(projectionLength)}`}
      />
    </group>
  );
}

export function VerticalWallBed({
  isOpen,
  dimensions = VERTICAL_WALL_BED_DIMENSIONS,
  addOns = [],
  showMeasurements = true,
}: VerticalWallBedProps) {
  const { bed, hinge, leg } = dimensions;
  const bedPivot = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);

  useVerticalWallBedOpenAnimation({
    isOpen,
    bedPivot,
    leftLeg,
    rightLeg,
  });

  const addOnContext = {
    isOpen,
    dimensions,
  };

  return (
    <group>
      <Cabinet dimensions={dimensions} />
      {showMeasurements ? <MeasurementGuides dimensions={dimensions} /> : null}

      <group ref={bedPivot} position={[0, hinge.y, hinge.z]}>
        <BedFrame dimensions={dimensions} />
        <Mattress dimensions={dimensions} />
        <Handle dimensions={dimensions} />

        {[-1, 1].map((side) => (
          <group
            key={`leg-${side}`}
            ref={side === -1 ? leftLeg : rightLeg}
            position={[
              side * (bed.width / 2 + leg.width / 2),
              bed.length - bed.pivotOffsetY - leg.yFromBedEnd,
              leg.mountOffsetZ,
            ]}
          >
            <mesh castShadow receiveShadow position={[0, 0, leg.length / 2]}>
              <BeveledBoxGeometry args={[leg.width, leg.depth, leg.length]} />
              <WhiteWoodMaterial roughness={0.66} />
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
