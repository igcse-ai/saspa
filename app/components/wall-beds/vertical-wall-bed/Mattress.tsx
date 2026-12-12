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
  type VerticalWallBedDimensions,
} from "./constants";

type MattressProps = {
  dimensions: VerticalWallBedDimensions;
};

export function Mattress({ dimensions }: MattressProps) {
  const { bed } = dimensions;
  const width = bed.width - 2 * (bed.sideRailWidth + bed.mattressGap);
  const length = bed.length - 2 * (bed.footRailHeight + bed.mattressGap);
  const thickness = bed.mattressThickness;
  const centerY = bed.length / 2 - bed.pivotOffsetY;
  const centerZ =
    bed.panelCenterZ - bed.panelThickness / 2 - thickness / 2 + bed.mattressDrop;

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
    <group position={[0, centerY, centerZ]}>
      <mesh geometry={mattress} castShadow receiveShadow>
        <meshStandardMaterial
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
