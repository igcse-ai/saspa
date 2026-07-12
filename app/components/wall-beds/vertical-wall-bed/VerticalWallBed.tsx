"use client";

import { useLoader } from "@react-three/fiber";
import { Fragment, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { VerticalWallBedAddOn } from "./add-ons/types";
import type {
  VerticalWallBedDimensions,
  VerticalWallBedSize,
} from "./constants";
import {
  DEFAULT_VERTICAL_WALL_BED_SIZE,
  VERTICAL_WALL_BED_ASSETS,
  VERTICAL_WALL_BED_COLORS,
  VERTICAL_WALL_BED_DIMENSIONS,
} from "./constants";
import { BeveledBoxGeometry } from "../geometry";
import { useVerticalWallBedOpenAnimation } from "./use-open-animation";

type VerticalWallBedProps = {
  isOpen: boolean;
  positionFromWallStart?: number;
  positionGuideLevel?: number;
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
  position: "#111111",
} as const;
const MEASUREMENT_LINE_THICKNESS = 0.012;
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
  canvasHeight: 132,
  canvasWidth: 420,
  fontSize: 46,
  lineWidth: 5,
  radius: 32,
  rectInsetX: 16,
  rectInsetY: 22,
} as const satisfies LabelTextureStyle;
const PROJECTION_LABEL_TEXTURE_STYLE = {
  ...MEASUREMENT_LABEL_TEXTURE_STYLE,
  fontSize: 38,
} as const satisfies LabelTextureStyle;
const POSITION_LABEL_TEXTURE_STYLE = {
  ...MEASUREMENT_LABEL_TEXTURE_STYLE,
  fontSize: 41,
} as const satisfies LabelTextureStyle;
const BED_LABEL_TEXTURE_STYLE = {
  canvasHeight: 104,
  canvasWidth: 300,
  fontSize: 46,
  lineWidth: 5,
  radius: 28,
  rectInsetX: 26,
  rectInsetY: 18,
} as const satisfies LabelTextureStyle;

type MeasurementAxis = "x" | "y" | "z";
type MeasurementMode = "full" | "height-position" | "width-position";

function formatMeasurementCentimeters(value: number) {
  return `${Number((value * 100).toFixed(1))} cm`;
}

function formatPositionMeasurementCentimeters(value: number) {
  return `${Math.round(value * 100)} cm`;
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

function useMeasurementLabelTexture(
  text: string,
  color: string,
  style: LabelTextureStyle,
) {
  const texture = useMemo(() => {
    if (typeof document === "undefined") {
      return null;
    }

    const canvas = document.createElement("canvas");
    const width = style.canvasWidth;
    const height = style.canvasHeight;
    const context = canvas.getContext("2d");

    if (!context) {
      return null;
    }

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
    context.font = `700 ${style.fontSize}px Arial, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, width / 2, height / 2 + 1);

    const nextTexture = new THREE.CanvasTexture(canvas);

    nextTexture.colorSpace = THREE.SRGBColorSpace;
    nextTexture.anisotropy = 4;
    nextTexture.needsUpdate = true;

    return nextTexture;
  }, [
    color,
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
      texture?.dispose();
    },
    [texture],
  );

  return texture;
}

type MeasurementLabelProps = {
  color: string;
  position: readonly [number, number, number];
  renderOrder?: number;
  scale?: readonly [number, number, number];
  style?: LabelTextureStyle;
  text: string;
};

export function MeasurementLabel({
  color,
  position,
  renderOrder = 30,
  scale = [0.64, 0.2, 1],
  style = MEASUREMENT_LABEL_TEXTURE_STYLE,
  text,
}: MeasurementLabelProps) {
  const texture = useMeasurementLabelTexture(text, color, style);

  if (!texture) {
    return null;
  }

  return (
    <sprite position={position} scale={scale} renderOrder={renderOrder}>
      <spriteMaterial
        map={texture}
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
      position={[0, labelY, labelZ]}
      renderOrder={35}
      scale={[0.56, 0.165, 1]}
      style={BED_LABEL_TEXTURE_STYLE}
      text={label}
    />
  );
}

function WhiteWoodMaterial({
  roughness,
  textureUrl,
}: {
  roughness: number;
  textureUrl: string;
}) {
  const loadedTexture = useLoader(THREE.TextureLoader, textureUrl);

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
      <mesh
        castShadow
        receiveShadow
        position={[
          0,
          isBackPlankVertical ? cabinet.height / 2 : cabinet.backPlankY,
          -cabinet.depth / 2 + cabinet.backPlankDepth / 2,
        ]}
      >
        <BeveledBoxGeometry args={backPlankArgs} />
        <WhiteWoodMaterial roughness={0.82} textureUrl={woodTextureUrl} />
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
          <WhiteWoodMaterial roughness={0.78} textureUrl={woodTextureUrl} />
        </mesh>
      ))}

      <mesh
        castShadow
        receiveShadow
        position={[0, cabinet.height - cabinet.rail / 2, 0]}
      >
        <BeveledBoxGeometry args={[cabinet.width, cabinet.rail, cabinet.depth]} />
        <WhiteWoodMaterial roughness={0.78} textureUrl={woodTextureUrl} />
      </mesh>

      <mesh castShadow receiveShadow position={[0, cabinet.baseHeight / 2, 0]}>
        <BeveledBoxGeometry
          args={[cabinet.width, cabinet.baseHeight, cabinet.depth]}
        />
        <WhiteWoodMaterial roughness={0.78} textureUrl={woodTextureUrl} />
      </mesh>
    </group>
  );
}

function BedFrame({
  dimensions,
  size,
  woodTextureUrl,
}: VerticalWallBedDimensionsProps &
  VerticalWallBedWoodProps & {
    size: VerticalWallBedSize;
  }) {
  const { bed } = dimensions;
  const bedCenterY = bed.length / 2 - bed.pivotOffsetY;
  const hasCenterSeam = size === "twin" || size === "queen";

  return (
    <group>
      <mesh
        castShadow
        receiveShadow
        position={[0, bedCenterY, bed.panelCenterZ]}
      >
        <BeveledBoxGeometry
          args={[bed.width, bed.length, bed.panelThickness]}
        />
        <WhiteWoodMaterial roughness={0.72} textureUrl={woodTextureUrl} />
      </mesh>

      {hasCenterSeam ? (
        <mesh
          position={[
            0,
            bedCenterY,
            bed.panelCenterZ + bed.panelThickness / 2 + 0.0005,
          ]}
        >
          <planeGeometry args={[0.006, bed.length]} />
          <meshStandardMaterial color="#d3cfc7" roughness={0.9} />
        </mesh>
      ) : null}
    </group>
  );
}

type MattressMaterialProps = {
  attach: string;
  repeat: readonly [number, number];
};

function MattressMaterial({ attach, repeat }: MattressMaterialProps) {
  const loadedTexture = useLoader(
    THREE.TextureLoader,
    VERTICAL_WALL_BED_ASSETS.mattressTextureUrl,
  );
  const [repeatX, repeatY] = repeat;

  const mattressTexture = useMemo(() => {
    const texture = loadedTexture.clone();

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    return texture;
  }, [loadedTexture, repeatX, repeatY]);

  useEffect(() => () => mattressTexture.dispose(), [mattressTexture]);

  return (
    <meshStandardMaterial
      attach={attach}
      color={VERTICAL_WALL_BED_COLORS.mattressBase}
      map={mattressTexture}
      roughness={0.9}
    />
  );
}

function createMattressTextureSeamPath(
  geometry: THREE.BufferGeometry,
  materialIndex: number,
) {
  const group = geometry.groups.find(
    (candidate) => candidate.materialIndex === materialIndex,
  );
  const path = new THREE.CurvePath<THREE.Vector3>();

  if (!group || geometry.index) {
    return path;
  }

  const positions = geometry.getAttribute("position");
  const vertices = new Map<string, THREE.Vector3>();
  const edgeCounts = new Map<string, number>();
  const edgeVertices = new Map<string, readonly [string, string]>();
  const positionKey = (vertexIndex: number) =>
    [
      positions.getX(vertexIndex),
      positions.getY(vertexIndex),
      positions.getZ(vertexIndex),
    ]
      .map((value) => value.toFixed(6))
      .join(",");
  const addEdge = (firstIndex: number, secondIndex: number) => {
    const firstKey = positionKey(firstIndex);
    const secondKey = positionKey(secondIndex);
    const edgeKey =
      firstKey < secondKey
        ? `${firstKey}|${secondKey}`
        : `${secondKey}|${firstKey}`;

    vertices.set(
      firstKey,
      new THREE.Vector3(
        positions.getX(firstIndex),
        positions.getY(firstIndex),
        positions.getZ(firstIndex),
      ),
    );
    vertices.set(
      secondKey,
      new THREE.Vector3(
        positions.getX(secondIndex),
        positions.getY(secondIndex),
        positions.getZ(secondIndex),
      ),
    );
    edgeCounts.set(edgeKey, (edgeCounts.get(edgeKey) ?? 0) + 1);
    edgeVertices.set(edgeKey, [firstKey, secondKey]);
  };

  for (
    let vertexIndex = group.start;
    vertexIndex < group.start + group.count;
    vertexIndex += 3
  ) {
    addEdge(vertexIndex, vertexIndex + 1);
    addEdge(vertexIndex + 1, vertexIndex + 2);
    addEdge(vertexIndex + 2, vertexIndex);
  }

  const adjacency = new Map<string, string[]>();

  edgeCounts.forEach((count, edgeKey) => {
    if (count !== 1) {
      return;
    }

    const [firstKey, secondKey] = edgeVertices.get(edgeKey)!;

    adjacency.set(firstKey, [
      ...(adjacency.get(firstKey) ?? []),
      secondKey,
    ]);
    adjacency.set(secondKey, [
      ...(adjacency.get(secondKey) ?? []),
      firstKey,
    ]);
  });

  const startKey = adjacency.keys().next().value as string | undefined;

  if (!startKey) {
    return path;
  }

  const orderedKeys: string[] = [];
  let previousKey: string | undefined;
  let currentKey = startKey;

  do {
    orderedKeys.push(currentKey);
    const neighbors = adjacency.get(currentKey) ?? [];
    const nextKey = neighbors.find((candidate) => candidate !== previousKey);

    if (!nextKey) {
      return new THREE.CurvePath<THREE.Vector3>();
    }

    previousKey = currentKey;
    currentKey = nextKey;
  } while (currentKey !== startKey && orderedKeys.length <= adjacency.size);

  orderedKeys.forEach((vertexKey, index) => {
    const nextKey = orderedKeys[(index + 1) % orderedKeys.length];

    path.add(
      new THREE.LineCurve3(
        vertices.get(vertexKey)!.clone(),
        vertices.get(nextKey)!.clone(),
      ),
    );
  });

  return path;
}

function Mattress({ dimensions }: VerticalWallBedDimensionsProps) {
  const { bed } = dimensions;
  const bevelRadius = 0.04;
  const textureRepeatsPerMeter = 0.8;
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
    bed.panelCenterZ -
    bed.panelThickness / 2 -
    bed.mattressThickness / 2 +
    bed.mattressDrop;
  const widthTextureRepeat = mattressWidth * textureRepeatsPerMeter;
  const lengthTextureRepeat = mattressLength * textureRepeatsPerMeter;
  const heightTextureRepeat =
    bed.mattressThickness * textureRepeatsPerMeter;
  const tapeRadius = 0.008;
  const mattressGeometry = useMemo(
    () =>
      new RoundedBoxGeometry(
        mattressWidth,
        mattressLength,
        bed.mattressThickness,
        2,
        bevelRadius,
      ),
    [bed.mattressThickness, bevelRadius, mattressLength, mattressWidth],
  );

  useEffect(() => () => mattressGeometry.dispose(), [mattressGeometry]);

  const tapePaths = useMemo(
    () => [
      createMattressTextureSeamPath(mattressGeometry, 5),
      createMattressTextureSeamPath(mattressGeometry, 4),
    ],
    [mattressGeometry],
  );
  const faceTextureRepeats = [
    [heightTextureRepeat, lengthTextureRepeat],
    [heightTextureRepeat, lengthTextureRepeat],
    [widthTextureRepeat, heightTextureRepeat],
    [widthTextureRepeat, heightTextureRepeat],
    [widthTextureRepeat, lengthTextureRepeat],
    [widthTextureRepeat, lengthTextureRepeat],
  ] as const;

  return (
    <mesh
      castShadow
      receiveShadow
      position={[0, mattressY, mattressZ]}
    >
      <primitive attach="geometry" object={mattressGeometry} />
      {faceTextureRepeats.map((repeat, materialIndex) => (
        <MattressMaterial
          key={`mattress-material-${materialIndex}`}
          attach={`material-${materialIndex}`}
          repeat={repeat}
        />
      ))}
      {tapePaths.map((path, seamIndex) => (
        <mesh
          key={`mattress-tape-${seamIndex}`}
          castShadow
          receiveShadow
        >
          <tubeGeometry args={[path, 160, tapeRadius, 8, true]} />
          <meshStandardMaterial
            color={VERTICAL_WALL_BED_COLORS.mattressTape}
            roughness={0.78}
          />
        </mesh>
      ))}
    </mesh>
  );
}

function Handle({ dimensions }: VerticalWallBedDimensionsProps) {
  const { bed, handle } = dimensions;
  const handleY = bed.length - bed.pivotOffsetY - handle.yFromBedEnd;
  const frameBackZ = bed.panelCenterZ + bed.panelThickness / 2;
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

type MeasurementGuidesProps = VerticalWallBedDimensionsProps & {
  measurementMode: MeasurementMode;
  positionFromWallStart?: number;
  positionGuideLevel?: number;
};

function MeasurementGuides({
  dimensions,
  measurementMode,
  positionFromWallStart,
  positionGuideLevel = 0,
}: MeasurementGuidesProps) {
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
  const positionLineY = cabinet.height + 0.22 + positionGuideLevel * 0.2;
  const positionLineZ = cabinetBackZ - 0.035;
  const positionGuideLength = positionFromWallStart ?? 0;
  const hasPositionGuide = positionGuideLength > 0.005;
  const showDepthMeasurement = measurementMode === "full";
  const showHeightMeasurement =
    measurementMode === "full" || measurementMode === "height-position";
  const showProjectionMeasurement = measurementMode === "full";
  const showWidthMeasurement =
    measurementMode === "full" || measurementMode === "width-position";

  return (
    <group>
      {hasPositionGuide ? (
        <>
          <MeasurementLine
            axis="x"
            color={MEASUREMENT_COLORS.position}
            length={positionGuideLength}
            position={[
              -cabinet.width / 2 - positionGuideLength / 2,
              positionLineY,
              positionLineZ,
            ]}
          />
          <MeasurementLabel
            color={MEASUREMENT_COLORS.position}
            position={[
              -cabinet.width / 2 - positionGuideLength / 2,
              positionLineY + 0.13,
              positionLineZ + 0.026,
            ]}
            scale={[0.78, 0.22, 1]}
            style={POSITION_LABEL_TEXTURE_STYLE}
            text={`Position ${formatPositionMeasurementCentimeters(positionGuideLength)}`}
          />
        </>
      ) : null}

      {showWidthMeasurement ? (
        <>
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
        </>
      ) : null}

      {showHeightMeasurement ? (
        <>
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
        </>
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
            position={[rightSideX + 0.18, depthLineY + 0.1, 0]}
            text={`Depth ${formatMeasurementCentimeters(cabinet.depth)}`}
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
              projectionLineX + 0.24,
              projectionLineY + 0.12,
              projectionLineZ,
            ]}
            scale={[0.86, 0.22, 1]}
            style={PROJECTION_LABEL_TEXTURE_STYLE}
            text={`Projection ${formatMeasurementCentimeters(projectionLength)}`}
          />
        </>
      ) : null}
    </group>
  );
}

export function VerticalWallBed({
  isOpen,
  positionFromWallStart,
  positionGuideLevel = 0,
  dimensions = VERTICAL_WALL_BED_DIMENSIONS,
  addOns = [],
  label,
  measurementMode,
  showExtendedMeasurements,
  showMeasurements = true,
  size = DEFAULT_VERTICAL_WALL_BED_SIZE,
  woodTextureUrl = VERTICAL_WALL_BED_ASSETS.whiteWoodTextureUrl,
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
  const resolvedMeasurementMode =
    measurementMode ??
    (showExtendedMeasurements === false ? "width-position" : "full");

  return (
    <group>
      <Cabinet dimensions={dimensions} woodTextureUrl={woodTextureUrl} />
      {showMeasurements ? (
        <MeasurementGuides
          dimensions={dimensions}
          measurementMode={resolvedMeasurementMode}
          positionFromWallStart={positionFromWallStart}
          positionGuideLevel={positionGuideLevel}
        />
      ) : null}

      <group ref={bedPivot} position={[0, hinge.y, hinge.z]}>
        <BedFrame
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
              side * (bed.width / 2 + leg.width / 2),
              bed.length - bed.pivotOffsetY - leg.yFromBedEnd,
              leg.mountOffsetZ,
            ]}
          >
            <mesh castShadow receiveShadow position={[0, 0, leg.length / 2]}>
              <BeveledBoxGeometry args={[leg.width, leg.depth, leg.length]} />
              <WhiteWoodMaterial
                roughness={0.66}
                textureUrl={woodTextureUrl}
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
