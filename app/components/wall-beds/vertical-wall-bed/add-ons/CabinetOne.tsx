"use client";

import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { BeveledBoxGeometry } from "../../geometry";
import { MOBILE_NAME_LABEL_SCALE_MULTIPLIER } from "../../wall-bed-scene/scene-config";
import {
  CabinetMeasurementGuide,
  MeasurementLabel,
  type LabelTextureStyle,
} from "../VerticalWallBed";
import {
  VERTICAL_WALL_BED_ASSETS,
  WALL_BED_CABINET_EDGE_RADIUS,
  VERTICAL_WALL_BED_COLORS,
  type VerticalWallBedDimensions,
} from "../constants";
import {
  CabinetDoorHandle,
  type CabinetDoorHinge,
  CabinetDoorPivot,
} from "./CabinetDoorHandle";

const CABINET_LABEL_TEXTURE_STYLE = {
  canvasHeight: 120,
  canvasWidth: 360,
  fontSize: 48,
  lineWidth: 5,
  radius: 28,
  rectInsetX: 19,
  rectInsetY: 21,
} as const satisfies LabelTextureStyle;
const CABINET_LABEL_SCALE = [0.54, 0.18, 1] as const;

export const CABINET_ONE_HEIGHT = 2.14;

const DEFAULT_CABINET_COMPARTMENT_COUNT = 5;
export const HANGING_RAIL_DROP_FROM_CABINET_CEILING = 0.05;
const HANGING_RAIL_TUBE_RADIUS = 0.007;
const HANGING_RAIL_END_INSET = 0.045;
const HANGING_RAIL_SIDE_INSET = 0.025;
const HANGING_RAIL_BASE_RADIUS = 0.014;
const HANGING_RAIL_BASE_HEIGHT = 0.003;
const WIDE_HANGER_X_OFFSET_RATIO = 0.225;
const CLOTHES_HANGER_WIDTH_SCALE = 0.42 / 0.31;
const CLOTHES_HANGER_HEIGHT_SCALE = 0.19 / 0.17;
const CLOTHES_HANGER_TUBE_RADIUS = 0.003;
const CLOTHES_HANGER_DROP_BELOW_RAIL =
  0.0306 * CLOTHES_HANGER_HEIGHT_SCALE;
const CLOTHES_HANGER_BASE_ROTATION_Y = THREE.MathUtils.degToRad(180);
const CLOTHES_HANGER_ROTATION_VARIATION_DEGREES = 3;
const WARDROBE_HANGER_ROTATION_VARIATION_DEGREES = 14;
const getClothesHangerRotationY = (
  seed: number,
  variationDegrees = CLOTHES_HANGER_ROTATION_VARIATION_DEGREES,
) => {
  const randomValue = Math.sin(seed) * 43758.5453;
  const normalizedValue = randomValue - Math.floor(randomValue);
  const rotationVariation = THREE.MathUtils.lerp(
    -variationDegrees,
    variationDegrees,
    normalizedValue,
  );

  return (
    CLOTHES_HANGER_BASE_ROTATION_Y +
    THREE.MathUtils.degToRad(rotationVariation)
  );
};
const createClothesHangerPoint = (x: number, y: number) =>
  new THREE.Vector3(
    x * CLOTHES_HANGER_WIDTH_SCALE,
    y * CLOTHES_HANGER_HEIGHT_SCALE,
    0,
  );
const createClothesHangerHookPoint = (x: number, y: number) =>
  new THREE.Vector3(
    x * CLOTHES_HANGER_HEIGHT_SCALE,
    y * CLOTHES_HANGER_HEIGHT_SCALE,
    0,
  );
const CLOTHES_HANGER_FRAME_CURVE = (() => {
  const curve = new THREE.CurvePath<THREE.Vector3>();
  const neck = createClothesHangerPoint(0, -0.035);
  const leftShoulder = createClothesHangerPoint(-0.13, -0.075);
  const leftBottom = createClothesHangerPoint(-0.12, -0.13);
  const rightBottom = createClothesHangerPoint(0.12, -0.13);
  const rightShoulder = createClothesHangerPoint(0.13, -0.075);

  curve.add(new THREE.LineCurve3(neck, leftShoulder));
  curve.add(
    new THREE.CubicBezierCurve3(
      leftShoulder,
      createClothesHangerPoint(-0.155, -0.083),
      createClothesHangerPoint(-0.155, -0.124),
      leftBottom,
    ),
  );
  curve.add(new THREE.LineCurve3(leftBottom, rightBottom));
  curve.add(
    new THREE.CubicBezierCurve3(
      rightBottom,
      createClothesHangerPoint(0.155, -0.124),
      createClothesHangerPoint(0.155, -0.083),
      rightShoulder,
    ),
  );
  curve.add(new THREE.LineCurve3(rightShoulder, neck));

  return curve;
})();
const CLOTHES_HANGER_HOOK_CURVE = new THREE.CatmullRomCurve3(
  [
    createClothesHangerHookPoint(0, -0.035),
    createClothesHangerHookPoint(0, -0.02),
    createClothesHangerHookPoint(0.01, -0.01),
    createClothesHangerHookPoint(0.02, -0.002),
    createClothesHangerHookPoint(0.023, 0.012),
    createClothesHangerHookPoint(0.022, 0.025),
    createClothesHangerHookPoint(0.016, 0.034),
    createClothesHangerHookPoint(0.005, 0.039),
    createClothesHangerHookPoint(-0.008, 0.04),
    createClothesHangerHookPoint(-0.021, 0.035),
    createClothesHangerHookPoint(-0.03, 0.027),
    createClothesHangerHookPoint(-0.035, 0.016),
    createClothesHangerHookPoint(-0.035, 0.005),
  ],
  false,
  "catmullrom",
  0.12,
);

export type CabinetVariant = "cabinet-1" | "cabinet-2" | "cabinet-3";
export type CabinetDoorStyle = "none" | "half" | "full";

export function getCabinetDoorCount(width: number) {
  return width >= 0.7 ? 2 : 1;
}

type CabinetProps = {
  compartmentCount?: number;
  dimensions: VerticalWallBedDimensions;
  doorStyle: CabinetDoorStyle;
  doorHinge: CabinetDoorHinge;
  height?: number;
  isOpen: boolean;
  label?: string;
  positionX: number;
  showMeasurements: boolean;
  standalone?: boolean;
  variant: CabinetVariant;
  width: number;
  woodTextureUrl: string;
};

type CabinetPanelProps = {
  args: readonly [number, number, number];
  position: readonly [number, number, number];
  roughness?: number;
  texture: THREE.Texture;
};

function CabinetPanel({
  args,
  position,
  roughness = 0.78,
  texture,
}: CabinetPanelProps) {
  return (
    <mesh castShadow receiveShadow position={position}>
      <BeveledBoxGeometry
        args={args}
        radius={WALL_BED_CABINET_EDGE_RADIUS}
      />
      <meshStandardMaterial map={texture} roughness={roughness} />
    </mesh>
  );
}

type ClothesHangerProps = {
  position: readonly [number, number, number];
  rotationY: number;
};

export function ClothesHanger({
  position,
  rotationY,
}: ClothesHangerProps) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow>
        <tubeGeometry
          args={[
            CLOTHES_HANGER_FRAME_CURVE,
            112,
            CLOTHES_HANGER_TUBE_RADIUS,
            12,
            true,
          ]}
        />
        <meshStandardMaterial
          color="#55595b"
          metalness={0.76}
          roughness={0.27}
        />
      </mesh>
      <mesh castShadow receiveShadow>
        <tubeGeometry
          args={[
            CLOTHES_HANGER_HOOK_CURVE,
            80,
            CLOTHES_HANGER_TUBE_RADIUS,
            12,
            false,
          ]}
        />
        <meshStandardMaterial
          color="#55595b"
          metalness={0.76}
          roughness={0.27}
        />
      </mesh>
    </group>
  );
}

type CabinetHangingRailProps = {
  hangerXs: readonly number[];
  cabinetDepth: number;
  position: readonly [number, number, number];
};

export function CabinetHangingRail({
  hangerXs,
  cabinetDepth,
  position,
}: CabinetHangingRailProps) {
  const railHalfDepth = Math.max(
    HANGING_RAIL_TUBE_RADIUS * 2,
    cabinetDepth / 2 - HANGING_RAIL_TUBE_RADIUS - HANGING_RAIL_SIDE_INSET,
  );
  const railCurve = useMemo(() => {
    const curve = new THREE.CurvePath<THREE.Vector3>();
    const endInset = Math.min(
      HANGING_RAIL_END_INSET,
      railHalfDepth * 0.3,
    );
    const backTop = new THREE.Vector3(
      0,
      HANGING_RAIL_DROP_FROM_CABINET_CEILING,
      -railHalfDepth,
    );
    const backRail = new THREE.Vector3(0, 0, -railHalfDepth + endInset);
    const frontRail = new THREE.Vector3(0, 0, railHalfDepth - endInset);
    const frontTop = new THREE.Vector3(
      0,
      HANGING_RAIL_DROP_FROM_CABINET_CEILING,
      railHalfDepth,
    );

    curve.add(
      new THREE.CubicBezierCurve3(
        backTop,
        new THREE.Vector3(
          0,
          HANGING_RAIL_DROP_FROM_CABINET_CEILING * 0.35,
          -railHalfDepth,
        ),
        new THREE.Vector3(0, 0, -railHalfDepth + endInset * 0.32),
        backRail,
      ),
    );
    curve.add(new THREE.LineCurve3(backRail, frontRail));
    curve.add(
      new THREE.CubicBezierCurve3(
        frontRail,
        new THREE.Vector3(0, 0, railHalfDepth - endInset * 0.32),
        new THREE.Vector3(
          0,
          HANGING_RAIL_DROP_FROM_CABINET_CEILING * 0.35,
          railHalfDepth,
        ),
        frontTop,
      ),
    );

    return curve;
  }, [railHalfDepth]);
  const centeredPosition = [
    position[0],
    position[1],
    position[2] + cabinetDepth / 2,
  ] as const;

  return (
    <group position={centeredPosition}>
      {hangerXs.map((hangerX, index) => (
        <group
          key={`hanging-rail-clothes-hanger-${index}`}
          position={[hangerX, 0, 0]}
        >
          <mesh castShadow receiveShadow>
            <tubeGeometry
              args={[
                railCurve,
                128,
                HANGING_RAIL_TUBE_RADIUS,
                16,
                false,
              ]}
            />
            <meshStandardMaterial
              color={VERTICAL_WALL_BED_COLORS.handle}
              metalness={0.72}
              roughness={0.24}
            />
          </mesh>

          {[-1, 1].map((side) => (
            <mesh
              key={`hanging-rail-base-${side}`}
              castShadow
              receiveShadow
              position={[
                0,
                HANGING_RAIL_DROP_FROM_CABINET_CEILING -
                  HANGING_RAIL_BASE_HEIGHT / 2,
                side * railHalfDepth,
              ]}
            >
              <cylinderGeometry
                args={[
                  HANGING_RAIL_BASE_RADIUS,
                  HANGING_RAIL_BASE_RADIUS,
                  HANGING_RAIL_BASE_HEIGHT,
                  32,
                ]}
              />
              <meshStandardMaterial
                color={VERTICAL_WALL_BED_COLORS.handle}
                metalness={0.72}
                roughness={0.24}
              />
            </mesh>
          ))}

          <ClothesHanger
            position={[
              0,
              -CLOTHES_HANGER_DROP_BELOW_RAIL,
              0,
            ]}
            rotationY={getClothesHangerRotationY(
              (index + 1) * 12.9898 +
                (position[0] + hangerX) * 78.233,
            )}
          />
        </group>
      ))}
    </group>
  );
}

type WardrobeHangingRailProps = {
  hangerXs: readonly number[];
  interiorWidth: number;
  position: readonly [number, number, number];
};

function WardrobeHangingRail({
  hangerXs,
  interiorWidth,
  position,
}: WardrobeHangingRailProps) {
  const railHalfWidth = Math.max(
    HANGING_RAIL_TUBE_RADIUS * 2,
    interiorWidth / 2 -
      HANGING_RAIL_TUBE_RADIUS -
      HANGING_RAIL_SIDE_INSET,
  );
  const railCurve = useMemo(() => {
    const curve = new THREE.CurvePath<THREE.Vector3>();
    const endInset = Math.min(
      HANGING_RAIL_END_INSET,
      railHalfWidth * 0.3,
    );
    const leftTop = new THREE.Vector3(
      -railHalfWidth,
      HANGING_RAIL_DROP_FROM_CABINET_CEILING,
      0,
    );
    const leftRail = new THREE.Vector3(-railHalfWidth + endInset, 0, 0);
    const rightRail = new THREE.Vector3(railHalfWidth - endInset, 0, 0);
    const rightTop = new THREE.Vector3(
      railHalfWidth,
      HANGING_RAIL_DROP_FROM_CABINET_CEILING,
      0,
    );

    curve.add(
      new THREE.CubicBezierCurve3(
        leftTop,
        new THREE.Vector3(
          -railHalfWidth,
          HANGING_RAIL_DROP_FROM_CABINET_CEILING * 0.35,
          0,
        ),
        new THREE.Vector3(-railHalfWidth + endInset * 0.32, 0, 0),
        leftRail,
      ),
    );
    curve.add(new THREE.LineCurve3(leftRail, rightRail));
    curve.add(
      new THREE.CubicBezierCurve3(
        rightRail,
        new THREE.Vector3(railHalfWidth - endInset * 0.32, 0, 0),
        new THREE.Vector3(
          railHalfWidth,
          HANGING_RAIL_DROP_FROM_CABINET_CEILING * 0.35,
          0,
        ),
        rightTop,
      ),
    );

    return curve;
  }, [railHalfWidth]);

  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <tubeGeometry
          args={[
            railCurve,
            128,
            HANGING_RAIL_TUBE_RADIUS,
            16,
            false,
          ]}
        />
        <meshStandardMaterial
          color={VERTICAL_WALL_BED_COLORS.handle}
          metalness={0.72}
          roughness={0.24}
        />
      </mesh>

      {[-1, 1].map((side) => (
        <mesh
          key={`wardrobe-hanging-rail-base-${side}`}
          castShadow
          receiveShadow
          position={[
            side * railHalfWidth,
            HANGING_RAIL_DROP_FROM_CABINET_CEILING -
              HANGING_RAIL_BASE_HEIGHT / 2,
            0,
          ]}
        >
          <cylinderGeometry
            args={[
              HANGING_RAIL_BASE_RADIUS,
              HANGING_RAIL_BASE_RADIUS,
              HANGING_RAIL_BASE_HEIGHT,
              32,
            ]}
          />
          <meshStandardMaterial
            color={VERTICAL_WALL_BED_COLORS.handle}
            metalness={0.72}
            roughness={0.24}
          />
        </mesh>
      ))}

      {hangerXs.map((hangerX, index) => (
        <ClothesHanger
          key={`wardrobe-rail-clothes-hanger-${index}`}
          position={[hangerX, -CLOTHES_HANGER_DROP_BELOW_RAIL, 0]}
          rotationY={
            getClothesHangerRotationY(
              (index + 1) * 12.9898 + (position[0] + hangerX) * 78.233,
              WARDROBE_HANGER_ROTATION_VARIATION_DEGREES,
            ) + THREE.MathUtils.degToRad(90)
          }
        />
      ))}
    </group>
  );
}

export function Cabinet({
  compartmentCount = DEFAULT_CABINET_COMPARTMENT_COUNT,
  dimensions,
  doorStyle,
  doorHinge,
  height = CABINET_ONE_HEIGHT,
  isOpen,
  label,
  positionX,
  showMeasurements,
  standalone = false,
  variant,
  width,
  woodTextureUrl,
}: CabinetProps) {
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
  const cabinetHeight = height;
  const internalShelfCount = Math.max(0, compartmentCount - 1);
  const panelThickness = Math.min(cabinet.rail, width * 0.12);
  const shelfThickness = Math.min(panelThickness * 0.82, 0.03);
  const backThickness = Math.min(cabinet.backPlankDepth, cabinet.depth * 0.16);
  const footerPanelHeight = Math.min(0.035, cabinetHeight * 0.032);
  const bottomShelfY = footerPanelHeight + shelfThickness / 2;
  const interiorBottom = footerPanelHeight + shelfThickness;
  const interiorTop = cabinetHeight - panelThickness;
  const shelfClearOpeningHeight =
    (interiorTop -
      interiorBottom -
      internalShelfCount * shelfThickness) /
    (internalShelfCount + 1);
  const shelfWidth = Math.max(0.04, width - panelThickness * 2);
  const shelfDepth = Math.max(0.04, cabinet.depth - backThickness);
  const shelfZ = backThickness / 2;
  const allShelfYs = Array.from(
    { length: internalShelfCount },
    (_, index) =>
      interiorBottom +
      shelfClearOpeningHeight * (index + 1) +
      shelfThickness * (index + 0.5),
  );
  const shelfYs =
    variant === "cabinet-1"
      ? allShelfYs
      : variant === "cabinet-3"
        ? allShelfYs.slice(0, 2)
        : [];
  const hangerXs =
    variant === "cabinet-1"
      ? []
      : width >= 1
        ? [
            -width * WIDE_HANGER_X_OFFSET_RATIO,
            width * WIDE_HANGER_X_OFFSET_RATIO,
          ]
        : [0];
  const hangerY =
    interiorTop - HANGING_RAIL_DROP_FROM_CABINET_CEILING;
  const hangerBackZ = -cabinet.depth / 2 + backThickness;
  const hangerCenterZ =
    hangerBackZ + (cabinet.depth - backThickness) / 2;
  const footerPanelInset = 0.04;
  const footerPanelZ =
    cabinet.depth / 2 - footerPanelInset - panelThickness / 2;
  const doorGap = 0.004;
  const doorThickness = Math.min(0.012, panelThickness * 0.55);
  const doorCount = getCabinetDoorCount(width);
  const doorSectionWidth = width / doorCount;
  const doorWidth = Math.max(0.04, doorSectionWidth - doorGap * 2);
  const doorZ = cabinet.depth / 2 + doorThickness / 2;
  const splitDoorSections =
    variant === "cabinet-1"
      ? [
          { bottom: 0, id: "bottom", top: allShelfYs[0] },
          {
            bottom:
              allShelfYs[Math.min(1, allShelfYs.length - 1)] ?? 0,
            id: "top",
            top: cabinetHeight,
          },
        ]
      : variant === "cabinet-3"
        ? [
            { bottom: 0, id: "bottom", top: allShelfYs[0] },
            { bottom: allShelfYs[1], id: "top", top: cabinetHeight },
          ]
        : [];
  const doorSections =
    doorStyle === "full"
      ? [{ bottom: 0, id: "full", top: cabinetHeight }]
      : doorStyle === "half"
        ? splitDoorSections
        : [];

  useEffect(() => () => cabinetTexture.dispose(), [cabinetTexture]);

  return (
    <group position={[positionX, 0, 0]}>
      <CabinetPanel
        args={[shelfWidth, cabinetHeight - panelThickness * 2, backThickness]}
        position={[
          0,
          cabinetHeight / 2,
          -cabinet.depth / 2 + backThickness / 2,
        ]}
        roughness={0.82}
        texture={cabinetTexture}
      />

      {[-1, 1].map((side) => (
        <CabinetPanel
          key={`cabinet-one-side-${side}`}
          args={[panelThickness, cabinetHeight, cabinet.depth]}
          position={[
            side * (width / 2 - panelThickness / 2),
            cabinetHeight / 2,
            0,
          ]}
          texture={cabinetTexture}
        />
      ))}

      <CabinetPanel
        args={[width, panelThickness, cabinet.depth]}
        position={[0, cabinetHeight - panelThickness / 2, 0]}
        texture={cabinetTexture}
      />

      <CabinetPanel
        args={[shelfWidth, shelfThickness, shelfDepth]}
        position={[0, bottomShelfY, shelfZ]}
        texture={cabinetTexture}
      />

      {shelfYs.map((shelfY, index) => (
        <CabinetPanel
          key={`cabinet-one-shelf-${index}`}
          args={[shelfWidth, shelfThickness, shelfDepth]}
          position={[0, shelfY, shelfZ]}
          texture={cabinetTexture}
        />
      ))}

      {hangerXs.length > 0 ? (
        standalone ? (
          <WardrobeHangingRail
            hangerXs={hangerXs}
            interiorWidth={shelfWidth}
            position={[0, hangerY, hangerCenterZ]}
          />
        ) : (
          <CabinetHangingRail
            hangerXs={hangerXs}
            cabinetDepth={cabinet.depth - backThickness}
            position={[0, hangerY, hangerBackZ]}
          />
        )
      ) : null}

      <mesh
        castShadow
        receiveShadow
        position={[0, footerPanelHeight / 2, footerPanelZ]}
      >
        <boxGeometry args={[width, footerPanelHeight, panelThickness]} />
        <meshStandardMaterial map={cabinetTexture} roughness={0.82} />
      </mesh>

      {doorSections.flatMap((doorSection) => {
        const doorHeight =
          doorSection.top - doorSection.bottom - doorGap * 2;
        const doorCenterY =
          (doorSection.bottom + doorSection.top) / 2;

        return Array.from({ length: doorCount }, (_, index) => {
          const hinge: CabinetDoorHinge =
            doorCount === 1 ? doorHinge : index === 0 ? "left" : "right";
          const sectionLeft = -width / 2 + doorSectionWidth * index;
          const sectionRight = sectionLeft + doorSectionWidth;
          const hingeX =
            hinge === "left"
              ? sectionLeft + doorGap
              : sectionRight - doorGap;
          const doorCenterFromHinge =
            hinge === "left" ? doorWidth / 2 : -doorWidth / 2;
          const doorHandleX =
            hinge === "left" ? doorWidth - 0.05 : -doorWidth + 0.05;

          return (
            <CabinetDoorPivot
              key={`cabinet-door-${doorSection.id}-${index}`}
              hinge={hinge}
              isOpen={isOpen}
              positionX={hingeX}
              positionZ={doorZ}
            >
              <CabinetPanel
                args={[doorWidth, doorHeight, doorThickness]}
                position={[doorCenterFromHinge, doorCenterY, 0]}
                texture={cabinetTexture}
              />
              <CabinetDoorHandle
                positionX={doorHandleX}
                positionY={doorCenterY}
                surfaceZ={doorThickness / 2}
              />
            </CabinetDoorPivot>
          );
        });
      })}

      {showMeasurements ? (
        <>
          <CabinetMeasurementGuide
            axis="x"
            length={width}
            linePosition={[0, cabinetHeight, cabinet.depth / 2]}
            labelPosition={[
              0,
              cabinetHeight - 0.11,
              cabinet.depth / 2 + 0.026,
            ]}
          />
          {standalone ? (
            <>
              <CabinetMeasurementGuide
                axis="y"
                length={cabinetHeight}
                linePosition={[-width / 2, cabinetHeight / 2, cabinet.depth / 2]}
                labelPosition={[
                  -width / 2 + 0.15,
                  cabinetHeight / 2,
                  cabinet.depth / 2 + 0.026,
                ]}
              />
              <CabinetMeasurementGuide
                axis="z"
                length={cabinet.depth}
                linePosition={[width / 2, cabinetHeight / 2, 0]}
                labelPosition={[
                  width / 2 - 0.18,
                  cabinetHeight / 2 + 0.1,
                  0,
                ]}
              />
            </>
          ) : null}
        </>
      ) : null}

      {label ? (
        <MeasurementLabel
          color="#8ca084"
          fitText
          mobileScaleMultiplier={MOBILE_NAME_LABEL_SCALE_MULTIPLIER}
          position={[
            0,
            cabinetHeight + CABINET_LABEL_SCALE[1] / 2,
            cabinet.depth / 2 + 0.045,
          ]}
          renderOrder={34}
          scale={CABINET_LABEL_SCALE}
          style={CABINET_LABEL_TEXTURE_STYLE}
          text={label}
        />
      ) : null}
    </group>
  );
}
