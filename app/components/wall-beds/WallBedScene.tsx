"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import type { ReactNode } from "react";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { BeveledBoxGeometry } from "./geometry";

type WallBedSceneProps = {
  children: ReactNode;
  className?: string;
  controls?: ReactNode;
  controlsClassName?: string;
};

function clampUnit(value: number) {
  return Math.min(1, Math.max(-1, value));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function easeOutSine(value: number) {
  return Math.sin((value * Math.PI) / 2);
}

const SCENE_SCALE = 0.6;
const scaled = (value: number) => value * SCENE_SCALE;

const ROOM_WIDTH = scaled(8.5);
const ROOM_DEPTH = scaled(8);
const ROOM_HEIGHT = scaled(4);
const WALL_SURFACE_Z = scaled(-0.35);
const ROOM_FRONT_Z = WALL_SURFACE_Z + ROOM_DEPTH;
const ROOM_CENTER_Z = WALL_SURFACE_Z + ROOM_DEPTH / 2;
const ROOM_HALF_WIDTH = ROOM_WIDTH / 2;
const SCENE_CONTENT_Y_OFFSET = 0.24;
const SCENE_CONTENT_SCALE = 1;
const CAMERA_TARGET = [0, 1.24, 0.801] as const;
const CAMERA_MIN_DISTANCE = 3.2;
const CAMERA_MAX_DISTANCE = 4.75;
const CAMERA_INITIAL_POSITION = [
  0,
  CAMERA_TARGET[1],
  CAMERA_TARGET[2] + CAMERA_MAX_DISTANCE,
] as const;
const CAMERA_RESET_DURATION_SECONDS = 0.76;
const CAMERA_FLOOR_CLEARANCE = 0.14;
const CAMERA_WALL_CLEARANCE = 0;
const ROOM_SEAM_BEVEL_SIZE = scaled(0.07);
const FLOOR_WORLD_Y = SCENE_CONTENT_Y_OFFSET;
const WALL_WORLD_Z = WALL_SURFACE_Z * SCENE_CONTENT_SCALE;
const CAMERA_MIN_WORLD_Y = FLOOR_WORLD_Y + CAMERA_FLOOR_CLEARANCE;
const CAMERA_MIN_WORLD_Z = WALL_WORLD_Z + CAMERA_WALL_CLEARANCE;
const CAMERA_MIN_POLAR_ANGLE = Math.PI * 0.18;
const CAMERA_BOUNDARY_EPSILON = 0.0001;
const CEILING_WORLD_Y =
  SCENE_CONTENT_Y_OFFSET + ROOM_HEIGHT * SCENE_CONTENT_SCALE;
const CEILING_RAIL_HIDE_CLEARANCE = scaled(0.18);
const CEILING_RAIL_SHOW_CLEARANCE = scaled(0.32);
const ROOM_COLORS = {
  wall: "#ddd8d0",
  floor: "#d0cac1",
  ceiling: "#e8e4dc",
  sideWall: "#d8d3cb",
  frontWall: "#dfdad2",
  floorRail: "#e1dcd3",
  ceilingRail: "#e1dcd3",
} as const;
const FLOOR_TEXTURE_REPEAT = [3.15, 3] as const;
const FLOOR_TEXTURE_URL = "/textures/wood%20floor.jpg";
const PLASTER_TEXTURE_URL = "/textures/plaster.png";

export const WALL_BED_SCENE_LAYOUT = {
  contentScale: SCENE_CONTENT_SCALE,
  contentYOffset: SCENE_CONTENT_Y_OFFSET,
  wallSurfaceZ: WALL_SURFACE_Z,
} as const;

function getMaxPolarAngleForRadius(radius: number) {
  const floorRatio = (CAMERA_MIN_WORLD_Y - CAMERA_TARGET[1]) / radius;

  return Math.acos(clampUnit(floorRatio));
}

function getAzimuthLimitForRadius(radius: number, polarAngle: number) {
  const orbitRadiusAtFloor = radius * Math.sin(polarAngle);

  if (orbitRadiusAtFloor <= CAMERA_BOUNDARY_EPSILON) {
    return Math.PI;
  }

  const wallRatio =
    (CAMERA_MIN_WORLD_Z - CAMERA_TARGET[2]) / orbitRadiusAtFloor;

  return Math.acos(clampUnit(wallRatio));
}

function getCameraSphericalPosition(orbitControls: OrbitControls) {
  const { position } = orbitControls.object;
  const { target } = orbitControls;
  const offsetX = position.x - target.x;
  const offsetY = position.y - target.y;
  const offsetZ = position.z - target.z;
  const radius = Math.sqrt(
    offsetX * offsetX + offsetY * offsetY + offsetZ * offsetZ,
  );

  if (radius <= CAMERA_BOUNDARY_EPSILON) {
    return {
      radius,
      polarAngle: CAMERA_MIN_POLAR_ANGLE,
      azimuthAngle: 0,
    };
  }

  return {
    radius,
    polarAngle: Math.acos(clampUnit(offsetY / radius)),
    azimuthAngle: Math.atan2(offsetX, offsetZ),
  };
}

function updateControlBoundaryAngles(orbitControls: OrbitControls) {
  const { radius } = getCameraSphericalPosition(orbitControls);
  const maxPolarAngle = getMaxPolarAngleForRadius(radius);
  const azimuthLimit = getAzimuthLimitForRadius(radius, maxPolarAngle);

  orbitControls.minPolarAngle = CAMERA_MIN_POLAR_ANGLE;
  orbitControls.maxPolarAngle = maxPolarAngle;
  orbitControls.minAzimuthAngle = -azimuthLimit;
  orbitControls.maxAzimuthAngle = azimuthLimit;
}

function clampCameraToRoomBounds(orbitControls: OrbitControls) {
  const { radius, polarAngle, azimuthAngle } =
    getCameraSphericalPosition(orbitControls);

  if (radius <= CAMERA_BOUNDARY_EPSILON) {
    return;
  }

  const maxPolarAngle = getMaxPolarAngleForRadius(radius);
  const nextPolarAngle = clamp(
    polarAngle,
    CAMERA_MIN_POLAR_ANGLE,
    maxPolarAngle,
  );
  const azimuthLimit = getAzimuthLimitForRadius(radius, nextPolarAngle);
  const nextAzimuthAngle = clamp(azimuthAngle, -azimuthLimit, azimuthLimit);
  const isPastFloor =
    orbitControls.object.position.y < CAMERA_MIN_WORLD_Y - CAMERA_BOUNDARY_EPSILON;
  const isPastBackWall =
    orbitControls.object.position.z < CAMERA_MIN_WORLD_Z - CAMERA_BOUNDARY_EPSILON;

  if (
    Math.abs(nextPolarAngle - polarAngle) <= CAMERA_BOUNDARY_EPSILON &&
    Math.abs(nextAzimuthAngle - azimuthAngle) <= CAMERA_BOUNDARY_EPSILON &&
    !isPastFloor &&
    !isPastBackWall
  ) {
    return;
  }

  let orbitX = radius * Math.sin(nextPolarAngle) * Math.sin(nextAzimuthAngle);
  let orbitY = radius * Math.cos(nextPolarAngle);
  let orbitZ = radius * Math.sin(nextPolarAngle) * Math.cos(nextAzimuthAngle);

  if (orbitControls.target.y + orbitY < CAMERA_MIN_WORLD_Y) {
    orbitY = CAMERA_MIN_WORLD_Y - orbitControls.target.y;
  }

  if (orbitControls.target.z + orbitZ < CAMERA_MIN_WORLD_Z) {
    orbitZ = CAMERA_MIN_WORLD_Z - orbitControls.target.z;
  }

  const remainingXRadius = radius * radius - orbitY * orbitY - orbitZ * orbitZ;

  if (remainingXRadius >= 0) {
    const direction = Math.sign(orbitX) || Math.sign(azimuthAngle) || 1;

    orbitX = direction * Math.sqrt(remainingXRadius);
  }

  orbitControls.object.position.set(
    orbitControls.target.x + orbitX,
    orbitControls.target.y + orbitY,
    orbitControls.target.z + orbitZ,
  );
  orbitControls.object.lookAt(orbitControls.target);
}

function useCeilingRailsVisible() {
  const { camera } = useThree();
  const areRailsHidden = useRef(false);
  const [areRailsVisible, setAreRailsVisible] = useState(true);

  useFrame(() => {
    const distanceFromCeiling = CEILING_WORLD_Y - camera.position.y;
    const shouldHideRails = areRailsHidden.current
      ? distanceFromCeiling < CEILING_RAIL_SHOW_CLEARANCE
      : distanceFromCeiling < CEILING_RAIL_HIDE_CLEARANCE;

    if (shouldHideRails === areRailsHidden.current) {
      return;
    }

    areRailsHidden.current = shouldHideRails;
    setAreRailsVisible(!shouldHideRails);
  });

  return areRailsVisible;
}

function CameraControls() {
  const { camera, gl } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const resetProgress = useRef(1);
  const resetStartPosition = useRef(new THREE.Vector3(...CAMERA_INITIAL_POSITION));
  const resetEndPosition = useRef(new THREE.Vector3(...CAMERA_INITIAL_POSITION));
  const shouldResetOnControlsEnd = useRef(false);

  useEffect(() => {
    const orbitControls = new OrbitControls(camera, gl.domElement);

    camera.position.set(...CAMERA_INITIAL_POSITION);
    orbitControls.target.set(...CAMERA_TARGET);
    orbitControls.target0.set(...CAMERA_TARGET);
    orbitControls.position0.set(...CAMERA_INITIAL_POSITION);
    orbitControls.zoom0 = camera.zoom;
    orbitControls.enablePan = false;
    orbitControls.enableRotate = true;
    orbitControls.enableZoom = true;
    orbitControls.enableDamping = true;
    orbitControls.dampingFactor = 0.08;
    orbitControls.minDistance = CAMERA_MIN_DISTANCE;
    orbitControls.maxDistance = CAMERA_MAX_DISTANCE;
    updateControlBoundaryAngles(orbitControls);
    orbitControls.update();

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) {
        return;
      }

      if (resetProgress.current < 1) {
        resetProgress.current = 1;
        orbitControls.update();
      }

      shouldResetOnControlsEnd.current = true;
    };
    const startCameraReset = () => {
      if (!shouldResetOnControlsEnd.current) {
        return;
      }

      shouldResetOnControlsEnd.current = false;

      const wasDampingEnabled = orbitControls.enableDamping;

      orbitControls.enableDamping = false;
      orbitControls.update();
      orbitControls.enableDamping = wasDampingEnabled;
      resetStartPosition.current.copy(orbitControls.object.position);
      resetProgress.current = 0;
    };

    gl.domElement.addEventListener("pointerdown", handlePointerDown, {
      capture: true,
    });
    orbitControls.addEventListener("end", startCameraReset);

    controls.current = orbitControls;

    return () => {
      gl.domElement.removeEventListener("pointerdown", handlePointerDown, {
        capture: true,
      });
      orbitControls.removeEventListener("end", startCameraReset);
      orbitControls.dispose();
      controls.current = null;
    };
  }, [camera, gl]);

  useFrame((_, delta) => {
    if (!controls.current) {
      return;
    }

    controls.current.target.set(...CAMERA_TARGET);
    updateControlBoundaryAngles(controls.current);

    if (resetProgress.current < 1) {
      resetProgress.current = Math.min(
        1,
        resetProgress.current + delta / CAMERA_RESET_DURATION_SECONDS,
      );

      const easedProgress = easeOutSine(resetProgress.current);

      controls.current.object.position.lerpVectors(
        resetStartPosition.current,
        resetEndPosition.current,
        easedProgress,
      );
      controls.current.object.lookAt(controls.current.target);

      if (resetProgress.current >= 1) {
        controls.current.object.position.set(...CAMERA_INITIAL_POSITION);
        controls.current.object.lookAt(controls.current.target);
        shouldResetOnControlsEnd.current = false;
        controls.current.update();
      }

      return;
    }

    controls.current.update();
    clampCameraToRoomBounds(controls.current);
  });

  return null;
}

function FloorMaterial() {
  const loadedTexture = useLoader(THREE.TextureLoader, FLOOR_TEXTURE_URL);

  const floorTexture = useMemo(() => {
    const texture = loadedTexture.clone();

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...FLOOR_TEXTURE_REPEAT);
    texture.center.set(0.5, 0.5);
    texture.rotation = Math.PI / 2;
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    return texture;
  }, [loadedTexture]);

  useEffect(() => () => floorTexture.dispose(), [floorTexture]);

  return (
    <meshStandardMaterial
      map={floorTexture}
      roughness={0.82}
    />
  );
}

function PlasterMaterial({ color }: { color: string }) {
  const loadedTexture = useLoader(THREE.TextureLoader, PLASTER_TEXTURE_URL);

  const plasterTexture = useMemo(() => {
    const texture = loadedTexture.clone();

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(1, 1);
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    return texture;
  }, [loadedTexture]);

  useEffect(() => () => plasterTexture.dispose(), [plasterTexture]);

  return (
    <meshStandardMaterial
      color={color}
      map={plasterTexture}
      roughness={0.94}
    />
  );
}

function RoomSurfaces() {
  const seamBevelCenter = ROOM_SEAM_BEVEL_SIZE / 2;
  const areCeilingRailsVisible = useCeilingRailsVisible();

  return (
    <group>
      <mesh
        receiveShadow
        position={[0, ROOM_HEIGHT / 2, WALL_SURFACE_Z]}
      >
        <planeGeometry args={[ROOM_WIDTH, ROOM_HEIGHT]} />
        <PlasterMaterial color={ROOM_COLORS.wall} />
      </mesh>

      <mesh
        receiveShadow
        position={[0, 0, ROOM_CENTER_Z]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[ROOM_WIDTH, ROOM_DEPTH]} />
        <FloorMaterial />
      </mesh>

      <mesh
        position={[0, ROOM_HEIGHT, ROOM_CENTER_Z]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[ROOM_WIDTH, ROOM_DEPTH]} />
        <PlasterMaterial color={ROOM_COLORS.ceiling} />
      </mesh>

      <mesh
        receiveShadow
        position={[-ROOM_HALF_WIDTH, ROOM_HEIGHT / 2, ROOM_CENTER_Z]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <planeGeometry args={[ROOM_DEPTH, ROOM_HEIGHT]} />
        <PlasterMaterial color={ROOM_COLORS.sideWall} />
      </mesh>

      <mesh
        receiveShadow
        position={[ROOM_HALF_WIDTH, ROOM_HEIGHT / 2, ROOM_CENTER_Z]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[ROOM_DEPTH, ROOM_HEIGHT]} />
        <PlasterMaterial color={ROOM_COLORS.sideWall} />
      </mesh>

      <mesh
        receiveShadow
        position={[0, ROOM_HEIGHT / 2, ROOM_FRONT_Z]}
        rotation={[0, Math.PI, 0]}
      >
        <planeGeometry args={[ROOM_WIDTH, ROOM_HEIGHT]} />
        <PlasterMaterial color={ROOM_COLORS.frontWall} />
      </mesh>

      <mesh
        receiveShadow
        position={[
          0,
          seamBevelCenter,
          WALL_SURFACE_Z + seamBevelCenter,
        ]}
      >
        <BeveledBoxGeometry
          args={[
            ROOM_WIDTH,
            ROOM_SEAM_BEVEL_SIZE,
            ROOM_SEAM_BEVEL_SIZE,
          ]}
          radius={ROOM_SEAM_BEVEL_SIZE * 0.42}
        />
        <meshStandardMaterial color={ROOM_COLORS.floorRail} roughness={0.9} />
      </mesh>

      <group visible={areCeilingRailsVisible}>
        <mesh
          receiveShadow
          position={[
            0,
            ROOM_HEIGHT - seamBevelCenter,
            WALL_SURFACE_Z + seamBevelCenter,
          ]}
        >
          <BeveledBoxGeometry
            args={[
              ROOM_WIDTH,
              ROOM_SEAM_BEVEL_SIZE,
              ROOM_SEAM_BEVEL_SIZE,
            ]}
            radius={ROOM_SEAM_BEVEL_SIZE * 0.42}
          />
          <meshStandardMaterial color={ROOM_COLORS.ceilingRail} roughness={0.9} />
        </mesh>

        {[-1, 1].map((side) => (
          <mesh
            key={`side-ceiling-seam-${side}`}
            receiveShadow
            position={[
              side * (ROOM_HALF_WIDTH - seamBevelCenter),
              ROOM_HEIGHT - seamBevelCenter,
              ROOM_CENTER_Z,
            ]}
          >
            <BeveledBoxGeometry
              args={[
                ROOM_SEAM_BEVEL_SIZE,
                ROOM_SEAM_BEVEL_SIZE,
                ROOM_DEPTH,
              ]}
              radius={ROOM_SEAM_BEVEL_SIZE * 0.42}
            />
            <meshStandardMaterial color={ROOM_COLORS.ceilingRail} roughness={0.9} />
          </mesh>
        ))}

        <mesh
          receiveShadow
          position={[
            0,
            ROOM_HEIGHT - seamBevelCenter,
            ROOM_FRONT_Z - seamBevelCenter,
          ]}
        >
          <BeveledBoxGeometry
            args={[
              ROOM_WIDTH,
              ROOM_SEAM_BEVEL_SIZE,
              ROOM_SEAM_BEVEL_SIZE,
            ]}
            radius={ROOM_SEAM_BEVEL_SIZE * 0.42}
          />
          <meshStandardMaterial color={ROOM_COLORS.ceilingRail} roughness={0.9} />
        </mesh>
      </group>

      {[-1, 1].map((side) => (
        <mesh
          key={`side-seam-${side}`}
          receiveShadow
          position={[
            side * (ROOM_HALF_WIDTH - seamBevelCenter),
            seamBevelCenter,
            ROOM_CENTER_Z,
          ]}
        >
          <BeveledBoxGeometry
            args={[
              ROOM_SEAM_BEVEL_SIZE,
              ROOM_SEAM_BEVEL_SIZE,
              ROOM_DEPTH,
            ]}
            radius={ROOM_SEAM_BEVEL_SIZE * 0.42}
          />
          <meshStandardMaterial color={ROOM_COLORS.floorRail} roughness={0.9} />
        </mesh>
      ))}

      <mesh
        receiveShadow
        position={[0, seamBevelCenter, ROOM_FRONT_Z - seamBevelCenter]}
      >
        <BeveledBoxGeometry
          args={[
            ROOM_WIDTH,
            ROOM_SEAM_BEVEL_SIZE,
            ROOM_SEAM_BEVEL_SIZE,
          ]}
          radius={ROOM_SEAM_BEVEL_SIZE * 0.42}
        />
        <meshStandardMaterial color={ROOM_COLORS.floorRail} roughness={0.9} />
      </mesh>

    </group>
  );
}

function SceneReadyMarker({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const frame = window.requestAnimationFrame(onReady);

    return () => window.cancelAnimationFrame(frame);
  }, [onReady]);

  return null;
}

function SceneLoadingOverlay() {
  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center bg-[#fbfaf7]"
      role="status"
      aria-live="polite"
      aria-label="Loading scene"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-950" />
      <span className="sr-only">Loading scene</span>
    </div>
  );
}

export function WallBedScene({
  children,
  className = "h-screen min-h-[560px] bg-white",
  controls,
  controlsClassName = "inset-x-0 bottom-8 flex justify-center px-6",
}: WallBedSceneProps) {
  const [canvasReady, setCanvasReady] = useState(false);
  const [sceneContentReady, setSceneContentReady] = useState(false);
  const isSceneReady = canvasReady && sceneContentReady;
  const markSceneContentReady = useCallback(() => {
    setSceneContentReady(true);
  }, []);

  return (
    <section
      className={`relative w-full overflow-hidden [container-type:inline-size] ${className}`}
    >
      {!isSceneReady && <SceneLoadingOverlay />}

      <Canvas
        camera={{ position: CAMERA_INITIAL_POSITION, fov: 38, near: 0.1, far: 80 }}
        className={`h-full w-full transition-opacity duration-300 ${
          isSceneReady ? "opacity-100" : "opacity-0"
        }`}
        fallback={null}
        gl={{ antialias: true, alpha: true }}
        shadows
        onCreated={({ gl }) => {
          gl.setClearAlpha(0);
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          setCanvasReady(true);
        }}
      >
        <CameraControls />
        <ambientLight color="#fff8ef" intensity={1.65} />
        <directionalLight
          castShadow
          color="#fff4e6"
          intensity={0.35}
          position={[0, ROOM_HEIGHT + scaled(1.2), ROOM_CENTER_Z]}
          shadow-mapSize={[2048, 2048]}
          shadow-normalBias={0.025}
          shadow-radius={8}
        />
        <spotLight
          castShadow
          color="#fff7ed"
          intensity={1.15}
          angle={0.78}
          penumbra={0.95}
          position={[0, ROOM_HEIGHT - scaled(0.08), ROOM_CENTER_Z]}
          target-position={[0, 0.95, 0.75]}
          shadow-normalBias={0.025}
          shadow-radius={10}
        />
        <group
          position={[0, SCENE_CONTENT_Y_OFFSET, 0]}
          scale={SCENE_CONTENT_SCALE}
        >
          <Suspense fallback={null}>
            <RoomSurfaces />
            {children}
            <SceneReadyMarker onReady={markSceneContentReady} />
          </Suspense>
        </group>
      </Canvas>

      {controls && isSceneReady ? (
        <div className={`pointer-events-none absolute ${controlsClassName}`}>
          {controls}
        </div>
      ) : null}
    </section>
  );
}
