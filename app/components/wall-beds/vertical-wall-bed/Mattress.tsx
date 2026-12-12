import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  createMattress,
  createPiping,
  createTapeTexture,
  PIPING_INSET,
} from "./mattress-geometry";
import {
  VERTICAL_WALL_BED_ASSETS,
  VERTICAL_WALL_BED_COLORS,
} from "./constants";

type MattressProps = {
  width: number;
  length: number;
  thickness: number;
  position: [number, number, number];
};

export function Mattress({ width, length, thickness, position }: MattressProps) {
  const fabric = useLoader(
    THREE.TextureLoader,
    VERTICAL_WALL_BED_ASSETS.mattressTextureUrl,
  );
  const ticking = useMemo(() => {
    const texture = fabric.clone();
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  }, [fabric]);
  const mattress = useMemo(
    () => createMattress(width, length, thickness),
    [width, length, thickness],
  );
  const piping = useMemo(() => createPiping(width, length), [width, length]);
  const tape = useMemo(() => createTapeTexture(), []);

  useEffect(() => () => ticking.dispose(), [ticking]);
  useEffect(() => () => mattress.dispose(), [mattress]);
  useEffect(() => () => piping.dispose(), [piping]);
  useEffect(() => () => tape.dispose(), [tape]);

  return (
    <group position={position}>
      <mesh geometry={mattress} castShadow receiveShadow>
        {/* The fabric rests exactly on the underside plane. Give the
            wood priority in the depth buffer without lifting the mattress. */}
        <meshStandardMaterial
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={24}
          vertexColors
          map={ticking}
          bumpMap={ticking}
          bumpScale={0.008}
          roughness={0.94}
        />
      </mesh>
      {[-1, 1].map((end) => (
        <mesh
          key={end}
          geometry={piping}
          position-z={end * (thickness / 2 - PIPING_INSET)}
          scale-z={end}
          receiveShadow
        >
          <meshStandardMaterial
            polygonOffset={end === 1}
            polygonOffsetFactor={1}
            polygonOffsetUnits={24}
            color={VERTICAL_WALL_BED_COLORS.mattressTape}
            map={tape}
            bumpMap={tape}
            bumpScale={0.0005}
            roughness={0.96}
          />
        </mesh>
      ))}
    </group>
  );
}
