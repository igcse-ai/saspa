"use client";

import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { BeveledBoxGeometry } from "../../geometry";
import {
  MeasurementLabel,
  type LabelTextureStyle,
} from "../VerticalWallBed";
import {
  VERTICAL_WALL_BED_ASSETS,
  type VerticalWallBedDimensions,
} from "../constants";

const CABINET_LABEL_TEXTURE_STYLE = {
  canvasHeight: 96,
  canvasWidth: 360,
  fontSize: 40,
  lineWidth: 4,
  radius: 24,
  rectInsetX: 20,
  rectInsetY: 17,
} as const satisfies LabelTextureStyle;
const CABINET_LABEL_SCALE = [0.6, 0.165, 1] as const;

export const CABINET_ONE_HEIGHT = 2.14;

const INTERNAL_SHELF_COUNT = 4;
const HANGER_DROP_FROM_INTERIOR_ROOF = 0.15;
const HANGER_RADIUS = 0.009;
const CLOTHES_HANGER_DROP_BELOW_ROD = 0.027;
const WIDE_HANGER_X_OFFSET_RATIO = 0.22;
const createClothesHangerPoint = (x: number, y: number) =>
  new THREE.Vector3(x, y, 0);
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
    createClothesHangerPoint(0, -0.035),
    createClothesHangerPoint(0, -0.02),
    createClothesHangerPoint(0.01, -0.01),
    createClothesHangerPoint(0.02, -0.002),
    createClothesHangerPoint(0.023, 0.012),
    createClothesHangerPoint(0.022, 0.025),
    createClothesHangerPoint(0.016, 0.034),
    createClothesHangerPoint(0.005, 0.039),
    createClothesHangerPoint(-0.008, 0.04),
    createClothesHangerPoint(-0.021, 0.035),
    createClothesHangerPoint(-0.03, 0.027),
    createClothesHangerPoint(-0.035, 0.016),
    createClothesHangerPoint(-0.035, 0.005),
  ],
  false,
  "catmullrom",
  0.12,
);

export type CabinetVariant = "cabinet-1" | "cabinet-2" | "cabinet-3";

type CabinetProps = {
  dimensions: VerticalWallBedDimensions;
  label: string;
  positionX: number;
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
      <BeveledBoxGeometry args={args} />
      <meshStandardMaterial map={texture} roughness={roughness} />
    </mesh>
  );
}

type CabinetClothesHangerProps = {
  position: readonly [number, number, number];
};

function CabinetClothesHanger({ position }: CabinetClothesHangerProps) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <tubeGeometry
          args={[CLOTHES_HANGER_FRAME_CURVE, 112, 0.004, 12, true]}
        />
        <meshStandardMaterial
          color="#55595b"
          metalness={0.76}
          roughness={0.27}
        />
      </mesh>
      <mesh castShadow receiveShadow>
        <tubeGeometry
          args={[CLOTHES_HANGER_HOOK_CURVE, 80, 0.004, 12, false]}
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

export function Cabinet({
  dimensions,
  label,
  positionX,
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
  const cabinetHeight = CABINET_ONE_HEIGHT;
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
      INTERNAL_SHELF_COUNT * shelfThickness) /
    (INTERNAL_SHELF_COUNT + 1);
  const shelfWidth = Math.max(0.04, width - panelThickness * 2);
  const shelfDepth = Math.max(0.04, cabinet.depth - backThickness);
  const shelfZ = backThickness / 2;
  const allShelfYs = Array.from(
    { length: INTERNAL_SHELF_COUNT },
    (_, index) =>
      interiorBottom +
      shelfClearOpeningHeight * (index + 1) +
      shelfThickness * (index + 0.5),
  );
  const shelfYs =
    variant === "cabinet-1"
      ? allShelfYs
      : variant === "cabinet-2"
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
  const hangerY = interiorTop - HANGER_DROP_FROM_INTERIOR_ROOF;
  const footerPanelInset = 0.04;
  const footerPanelZ =
    cabinet.depth / 2 - footerPanelInset - panelThickness / 2;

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

      {hangerXs.map((hangerX, index) => (
        <group key={`cabinet-hanger-${index}`}>
          <mesh
            castShadow
            receiveShadow
            position={[hangerX, hangerY, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry
              args={[HANGER_RADIUS, HANGER_RADIUS, cabinet.depth, 24]}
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
              hangerY - CLOTHES_HANGER_DROP_BELOW_ROD,
              cabinet.depth * 0.12,
            ]}
          />
        </group>
      ))}

      <mesh
        castShadow
        receiveShadow
        position={[0, footerPanelHeight / 2, footerPanelZ]}
      >
        <boxGeometry args={[width, footerPanelHeight, panelThickness]} />
        <meshStandardMaterial map={cabinetTexture} roughness={0.82} />
      </mesh>

      <MeasurementLabel
        color="#8ca084"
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
    </group>
  );
}
