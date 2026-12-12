import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { WALL_BED_CABINET_EDGE_RADIUS } from "./constants";
import { createFrameGeometry, type TrayFace } from "./frame-geometry";

// A shared, tileable relief map. R stores the open pores, G the satin finish.
// The selected product texture remains the source of the actual wood colour.
function createGrainMap() {
  const size = 384;
  const data = new Uint8Array(size * size * 4);
  const tau = 2 * Math.PI;
  const { sin, cos } = Math;
  for (let y = 0; y < size; y++) {
    const v = (y / size) * tau;
    for (let x = 0; x < size; x++) {
      const u = (x / size) * tau;
      const grain = u + 0.022 * sin(3 * u + v) + 0.013 * cos(v * 2 - u * 5);
      const ring = 28 * grain + 3.6 * sin(5 * grain) + 3 * cos(3 * grain + v);
      const fiber = sin(123 * grain + sin(3 * v)) * sin(41 * u + v * 2);
      const pore = (0.5 + 0.5 * cos(ring)) ** 6;
      const i = (y * size + x) * 4;
      data[i] = 243 - 17 * pore + 7 * fiber + 3 * cos(7 * grain);
      data[i + 1] = 211 + 8 * pore - 4 * fiber;
      data[i + 3] = 255;
    }
  }
  const map = new THREE.DataTexture(data, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// useLoader caches a single material per swatch across the bed and add-ons.
class WoodFinishLoader extends THREE.Loader<THREE.MeshStandardMaterial> {
  private grain = createGrainMap();

  load(
    url: string,
    onLoad: (finish: THREE.MeshStandardMaterial) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (error: unknown) => void,
  ) {
    new THREE.TextureLoader(this.manager).load(
      url,
      (map) => {
        map.colorSpace = THREE.SRGBColorSpace;
        map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
        map.anisotropy = 4;
        onLoad(
          new THREE.MeshStandardMaterial({
            map,
            vertexColors: true,
            aoMap: this.grain,
            aoMapIntensity: 0.26,
            roughness: 0.7,
            roughnessMap: this.grain,
            bumpMap: this.grain,
            bumpScale: 0.0002,
          }),
        );
      },
      onProgress,
      onError,
    );
  }
}

type Size = readonly [number, number, number];
const localEye = new THREE.Vector3();

type WoodFrameProps = {
  args: Size;
  rail: number;
  bottom?: number;
  backThickness?: number;
  shelfLevels?: readonly number[];
  trayFace?: TrayFace;
  textureUrl: string;
};

export function WoodFrame({
  args, rail, bottom = rail, backThickness, shelfLevels, trayFace, textureUrl,
}: WoodFrameProps) {
  const finish = useLoader(WoodFinishLoader, textureUrl);
  const [width, height, depth] = args;
  const { geometry, backStart } = useMemo(
    () => createFrameGeometry(
      width, height, depth, rail, bottom, backThickness, shelfLevels, trayFace,
    ),
    [width, height, depth, rail, bottom, backThickness, shelfLevels, trayFace],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  // At grazing angles the interior can produce stray multisample pixels
  // through the shell. Skip it only when the exterior blocks the view.
  function cullHiddenBack(
    this: THREE.Mesh,
    _renderer: THREE.WebGLRenderer,
    _scene: THREE.Scene,
    camera: THREE.Camera,
  ) {
    if (backThickness === undefined) return;
    this.worldToLocal(localEye.setFromMatrixPosition(camera.matrixWorld));
    if (trayFace) {
      if (localEye.z < -depth / 2) geometry.setDrawRange(0, backStart);
      return;
    }
    const outside =
      Math.abs(localEye.x) > width / 2 ||
      localEye.y > height ||
      (bottom > 0 && localEye.y < 0);
    if (outside && localEye.z < depth / 2 - rail) geometry.setDrawRange(0, backStart);
  }

  return (
    <mesh
      castShadow
      receiveShadow
      geometry={geometry}
      material={finish}
      onBeforeRender={cullHiddenBack}
      onAfterRender={() => geometry.setDrawRange(0, Infinity)}
    />
  );
}

type WoodPanelProps = {
  args: Size;
  position: Size;
  textureUrl: string;
  recessed?: boolean;
};

function createPanelGeometry(
  width: number,
  height: number,
  depth: number,
  offset: number,
  recessed: boolean,
) {
  const geometry = new RoundedBoxGeometry(
    width,
    height,
    depth,
    1,
    WALL_BED_CABINET_EDGE_RADIUS,
  );
  const { uv, position } = geometry.attributes;
  const colors = new Float32Array(3 * position.count);

  // Orient the grain along each board and use metres rather than stretching a
  // single tile to fit every face. A subtle offset separates adjacent cuts.
  for (const { start, count, materialIndex = 0 } of geometry.groups) {
    const faceWidth = materialIndex < 2 ? depth : width;
    const faceHeight = materialIndex === 2 || materialIndex === 3 ? depth : height;
    const horizontal = height < 0.09 || (width > height && depth < 0.06 && height < 0.4);
    for (let i = start; i < start + count; i++) {
      const u = uv.getX(i) * faceWidth;
      const v = uv.getY(i) * faceHeight;
      uv.setXY(i, (horizontal ? v : u) / 0.68 + offset, (horizontal ? u : v) / 1.65);

      // The back of an open shelf sees less of the sky than its leading edge.
      const back = depth > 0.1 ? 0.5 - position.getZ(i) / depth : 0;
      const rise = height > 0.5 ? position.getY(i) / height : 0;
      const value = (recessed ? 0.52 : 0.9) * (1 - 0.29 * back) * (1 + 0.16 * rise);
      colors.set([value, value, value], 3 * i);
    }
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

export function WoodPanel({
  args,
  position,
  textureUrl,
  recessed = false,
}: WoodPanelProps) {
  const finish = useLoader(WoodFinishLoader, textureUrl);
  const [width, height, depth] = args;
  const offset = position[0] * 1.37 + position[1] * 0.41;
  const geometry = useMemo(
    () => createPanelGeometry(width, height, depth, offset, recessed),
    [width, height, depth, offset, recessed],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh
      castShadow
      receiveShadow
      position={position}
      geometry={geometry}
      material={finish}
    />
  );
}
