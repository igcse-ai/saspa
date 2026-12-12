import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  SCENE_CONTENT_Y_OFFSET,
  WALL_SURFACE_Z,
  type WallBedSceneWall,
} from "./scene-config";

type WallLightRigProps = {
  lightWalls: WallBedSceneWall[];
  roomCenterZ: number;
  roomHalfWidth: number;
  roomHeight: number;
};

// The environment supplies broad reflections in the lacquer and hardware.
// Filter a small studio once, independently of room size or furniture changes.
function applyStudio(scene: THREE.Scene, texture: THREE.Texture) {
  const previous = scene.environment;
  const intensity = scene.environmentIntensity;
  scene.environment = texture;
  scene.environmentIntensity = 0.235;
  return () => {
    scene.environment = previous;
    scene.environmentIntensity = intensity;
  };
}

function useStudioReflections(yaw: number) {
  const { gl, scene, invalidate } = useThree();
  const supported =
    gl.extensions.has("EXT_color_buffer_float") ||
    gl.extensions.has("EXT_color_buffer_half_float");

  useLayoutEffect(() => {
    if (!supported) return;
    const generator = new THREE.PMREMGenerator(gl);
    const studio = new RoomEnvironment();
    const lighting = generator.fromScene(studio, 0.02, 0.1, 100, { size: 64 });
    studio.dispose();
    generator.dispose();

    const restore = applyStudio(scene, lighting.texture);
    invalidate();
    return () => {
      restore();
      lighting.dispose();
    };
  }, [gl, scene, invalidate, supported]);

  useLayoutEffect(() => {
    if (!supported) return;
    const previous = scene.environmentRotation.clone();
    scene.environmentRotation.set(0, yaw, 0);
    invalidate();
    return () => {
      scene.environmentRotation.copy(previous);
    };
  }, [scene, yaw, invalidate, supported]);

  return supported;
}

// Project the light from a tall, diffused window through the same shadow
// camera as the key light. Keep a soft skylight contribution outside the panes.
function createDaylightMap(windowSide: number) {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  const { smoothstep } = THREE.MathUtils;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size - 0.5;
      const v = (y + 0.5) / size - 0.5;
      const paneX = u + windowSide * 0.11;
      const paneY = v + 0.114;
      const windowX = 1 - smoothstep(Math.abs(paneX), 0.135, 0.195);
      const windowY = 1 - smoothstep(Math.abs(paneY), 0.136, 0.233);
      const mullion = smoothstep(Math.abs(paneX), 0, 0.029);
      const transom = smoothstep(Math.abs(paneY - 0.066), 0, 0.026);
      const sun = windowX * windowY * (0.72 + 0.28 * mullion * transom);
      const sky = 1 - smoothstep(Math.hypot(u, v), 0.02, 0.46);
      const light = Math.round(255 * (0.18 + sky * 0.36 + sun * 0.46));
      const i = (y * size + x) * 4;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = light;
      pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function SideFill({
  sign,
  halfWidth,
  halfDepth,
  height,
  distance,
  intensity,
}: {
  sign: number;
  halfWidth: number;
  halfDepth: number;
  height: number;
  distance: number;
  intensity: number;
}) {
  const target = useMemo(() => new THREE.Object3D(), []);

  // Soft bounce from above the back wall grazes the fronts on A.
  // Only the window casts shadows, even with all three walls furnished.
  return (
    <>
      <primitive object={target} position={[sign * halfWidth * 0.84, height * 0.54, 0]} />
      <spotLight
        color="#fff3e5"
        position={[-sign * distance * 1.2, height * 0.54 + distance * 0.66, -halfDepth]}
        target={target}
        intensity={intensity}
        decay={0}
        angle={0.49}
        penumbra={0.83}
      />
    </>
  );
}

export function WallLightRig({
  lightWalls,
  roomCenterZ,
  roomHalfWidth,
  roomHeight,
}: WallLightRigProps) {
  // For a pair of adjoining walls the window sits across from the
  // furnished side. Mirror its projected panes along with its position.
  const bothSides = lightWalls.includes("wall-b") && lightWalls.includes("wall-c");
  const primary = bothSides ? "wall-a" : lightWalls[0];
  const back = primary === "wall-a";
  const yaw = back ? 0 : primary === "wall-b" ? -Math.PI / 2 : Math.PI / 2;
  const windowSide = bothSides ? 0 : back && lightWalls.includes("wall-c") ? 1 : -1;
  const hasReflections = useStudioReflections(yaw);
  const daylight = useMemo(() => createDaylightMap(windowSide), [windowSide]);
  useEffect(() => () => daylight.dispose(), [daylight]);
  const target = useMemo(() => new THREE.Object3D(), []);
  const halfDepth = roomCenterZ - WALL_SURFACE_Z;
  const reach = back ? halfDepth : roomHalfWidth;
  const distance = Math.hypot(roomHalfWidth, halfDepth, roomHeight / 2);

  return (
    <group position={[0, SCENE_CONTENT_Y_OFFSET, roomCenterZ]}>
      <hemisphereLight args={["#eef4ff", "#edcfb8", hasReflections ? 0.98 : 1.9]} />
      <group rotation-y={yaw}>
        <primitive object={target} position={[0, roomHeight * 0.4, -reach * 0.69]} />
        <spotLight
          castShadow
          map={daylight}
          color="#fff2df"
          intensity={bothSides ? 2.65 : 3.05}
          decay={0}
          angle={0.58}
          penumbra={0.36}
          position={[
            windowSide * distance * 1.18,
            roomHeight * 0.4 + distance * 1.2,
            distance * 1.16,
          ]}
          target={target}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={distance * 0.45}
          shadow-camera-far={distance * 4}
          // Updating only the clipping planes does not refresh a SpotLightShadow projection.
          onUpdate={(light) => light.shadow.camera.updateProjectionMatrix()}
          shadow-bias={-0.0003}
          shadow-normalBias={0.003}
          shadow-intensity={0.52}
          shadow-radius={2.2}
        />
      </group>
      {lightWalls.filter((wall) => wall !== primary).map((wall) => (
        <SideFill
          key={wall}
          sign={wall === "wall-b" ? 1 : -1}
          halfWidth={roomHalfWidth}
          halfDepth={halfDepth}
          height={roomHeight}
          distance={distance}
          intensity={bothSides ? 1.4 : 1.05}
        />
      ))}
    </group>
  );
}
