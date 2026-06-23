"use client";

import { useLoader } from "@react-three/fiber";
import { Fragment, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { VerticalWallBedAddOn } from "./add-ons";
import {
  VERTICAL_WALL_BED_ASSETS,
  VERTICAL_WALL_BED_COLORS,
  VERTICAL_WALL_BED_DIMENSIONS,
} from "./constants";
import { BeveledBoxGeometry, TrayGeometry } from "./geometry";
import { useVerticalWallBedOpenAnimation } from "./use-open-animation";

type VerticalWallBedProps = {
  isOpen: boolean;
  addOns?: VerticalWallBedAddOn[];
};

function Cabinet() {
  const { cabinet } = VERTICAL_WALL_BED_DIMENSIONS;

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
        <meshStandardMaterial
          color={VERTICAL_WALL_BED_COLORS.cabinetPlank}
          roughness={0.82}
        />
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
          <meshStandardMaterial
            color={VERTICAL_WALL_BED_COLORS.cabinetFrame}
            roughness={0.78}
          />
        </mesh>
      ))}

      <mesh
        castShadow
        receiveShadow
        position={[0, cabinet.height - cabinet.rail / 2, 0]}
      >
        <BeveledBoxGeometry args={[cabinet.width, cabinet.rail, cabinet.depth]} />
        <meshStandardMaterial
          color={VERTICAL_WALL_BED_COLORS.cabinetFrame}
          roughness={0.78}
        />
      </mesh>

      <mesh castShadow receiveShadow position={[0, cabinet.baseHeight / 2, 0]}>
        <BeveledBoxGeometry
          args={[cabinet.width, cabinet.baseHeight, cabinet.depth]}
        />
        <meshStandardMaterial
          color={VERTICAL_WALL_BED_COLORS.cabinetFrame}
          roughness={0.78}
        />
      </mesh>
    </group>
  );
}

function BedFrame() {
  const { bed } = VERTICAL_WALL_BED_DIMENSIONS;
  const bedCenterY = bed.length / 2 - bed.pivotOffsetY;

  return (
    <mesh castShadow receiveShadow position={[0, bedCenterY, 0]}>
      <TrayGeometry
        width={bed.width}
        length={bed.length}
        depth={bed.panelThickness}
        sideRailWidth={bed.sideRailWidth}
        endRailWidth={bed.footRailHeight}
        supportThickness={bed.supportThickness}
      />
      <meshStandardMaterial
        color={VERTICAL_WALL_BED_COLORS.bedFrame}
        roughness={0.72}
        side={THREE.DoubleSide}
      />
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

function Mattress() {
  const { bed } = VERTICAL_WALL_BED_DIMENSIONS;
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
    -bed.panelThickness / 2 - bed.mattressThickness / 2 + 0.085;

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

function Handle() {
  const { bed, handle } = VERTICAL_WALL_BED_DIMENSIONS;
  const handleY = bed.length - bed.pivotOffsetY - handle.yFromBedEnd;
  const handleZ =
    bed.panelThickness / 2 +
    bed.mattressThickness +
    handle.depth / 2 +
    0.008;
  const mountZ = handleZ - handle.depth / 2 - 0.002;

  return (
    <>
      <mesh castShadow position={[0, handleY, handleZ]}>
        <BeveledBoxGeometry
          args={[handle.width, handle.height, handle.depth]}
        />
        <meshStandardMaterial
          color={VERTICAL_WALL_BED_COLORS.handle}
          roughness={0.55}
        />
      </mesh>

      {[-1, 1].map((side) => (
        <mesh
          key={`handle-mount-${side}`}
          castShadow
          position={[side * (handle.width / 2 - 0.055), handleY, mountZ]}
        >
          <BeveledBoxGeometry args={[0.045, 0.05, 0.035]} />
          <meshStandardMaterial
            color={VERTICAL_WALL_BED_COLORS.handle}
            roughness={0.58}
          />
        </mesh>
      ))}
    </>
  );
}

export function VerticalWallBed({ isOpen, addOns = [] }: VerticalWallBedProps) {
  const { bed, hinge, leg } = VERTICAL_WALL_BED_DIMENSIONS;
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
    dimensions: VERTICAL_WALL_BED_DIMENSIONS,
  };

  return (
    <group>
      <Cabinet />

      <group ref={bedPivot} position={[0, hinge.y, hinge.z]}>
        <BedFrame />
        <Mattress />
        <Handle />

        {[-1, 1].map((side) => (
          <group
            key={`leg-${side}`}
            ref={side === -1 ? leftLeg : rightLeg}
            position={[
              side * (bed.width / 2 + leg.width / 2),
              bed.length - bed.pivotOffsetY - leg.yFromBedEnd,
              bed.panelThickness * 0.18,
            ]}
          >
            <mesh castShadow receiveShadow position={[0, 0, leg.length / 2]}>
              <BeveledBoxGeometry args={[leg.width, leg.depth, leg.length]} />
              <meshStandardMaterial
                color={VERTICAL_WALL_BED_COLORS.leg}
                roughness={0.66}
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
