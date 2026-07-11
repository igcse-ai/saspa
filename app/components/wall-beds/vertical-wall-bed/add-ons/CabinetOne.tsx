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

export const CABINET_ONE_HEIGHT = 2.14;

const INTERNAL_SHELF_COUNT = 4;

type CabinetOneProps = {
  dimensions: VerticalWallBedDimensions;
  label: string;
  positionX: number;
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

export function CabinetOne({
  dimensions,
  label,
  positionX,
  width,
  woodTextureUrl,
}: CabinetOneProps) {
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
  const shelfYs = Array.from(
    { length: INTERNAL_SHELF_COUNT },
    (_, index) =>
      interiorBottom +
      shelfClearOpeningHeight * (index + 1) +
      shelfThickness * (index + 0.5),
  );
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
        position={[0, cabinetHeight * 0.93, cabinet.depth / 2 + 0.045]}
        renderOrder={34}
        scale={[0.6, 0.165, 1]}
        style={CABINET_LABEL_TEXTURE_STYLE}
        text={label}
      />
    </group>
  );
}
