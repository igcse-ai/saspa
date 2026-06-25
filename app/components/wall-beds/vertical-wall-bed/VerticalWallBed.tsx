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
};

type VerticalWallBedDimensionsProps = {
  dimensions: VerticalWallBedDimensions;
};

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

export function VerticalWallBed({
  isOpen,
  dimensions = VERTICAL_WALL_BED_DIMENSIONS,
  addOns = [],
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
