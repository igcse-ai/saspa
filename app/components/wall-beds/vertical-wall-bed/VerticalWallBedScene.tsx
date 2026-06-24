"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { VERTICAL_WALL_BED_ASSETS, VERTICAL_WALL_BED_DIMENSIONS } from "./constants";
import { BeveledBoxGeometry } from "./geometry";
import { useVerticalWallBedControls } from "./use-vertical-wall-bed";
import { VerticalWallBed } from "./VerticalWallBed";

function clampUnit(value: number) {
  return Math.min(1, Math.max(-1, value));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

const ROOM_WIDTH = 8.5;
const ROOM_DEPTH = 8;
const ROOM_HEIGHT = 4;
const WALL_TO_CABINET_BACK_GAP = 0.06;
const BED_FRONT_OFFSET = 0.085;
const WALL_SURFACE_Z =
  -VERTICAL_WALL_BED_DIMENSIONS.cabinet.depth / 2 - WALL_TO_CABINET_BACK_GAP;
const ROOM_FRONT_Z = WALL_SURFACE_Z + ROOM_DEPTH;
const ROOM_CENTER_Z = WALL_SURFACE_Z + ROOM_DEPTH / 2;
const ROOM_HALF_WIDTH = ROOM_WIDTH / 2;
const CAMERA_TARGET = [
  0,
  1.24,
  0.75 + BED_FRONT_OFFSET * VERTICAL_WALL_BED_DIMENSIONS.model.scale,
] as const;
const CAMERA_MIN_DISTANCE = 3.2;
const CAMERA_MAX_DISTANCE = 4.75;
const CAMERA_FLOOR_CLEARANCE = 0.14;
const CAMERA_WALL_CLEARANCE = 0;
const ROOM_SEAM_BEVEL_SIZE = 0.07;
const FLOOR_WORLD_Y = VERTICAL_WALL_BED_DIMENSIONS.model.yOffset;
const WALL_WORLD_Z =
  WALL_SURFACE_Z * VERTICAL_WALL_BED_DIMENSIONS.model.scale;
const CAMERA_MIN_WORLD_Y = FLOOR_WORLD_Y + CAMERA_FLOOR_CLEARANCE;
const CAMERA_MIN_WORLD_Z = WALL_WORLD_Z + CAMERA_WALL_CLEARANCE;
const CAMERA_MIN_POLAR_ANGLE = Math.PI * 0.18;
const CAMERA_BOUNDARY_EPSILON = 0.0001;
const ROOM_COLORS = {
  wall: "#ddd8d0",
  floor: "#d0cac1",
  ceiling: "#e8e4dc",
  sideWall: "#d8d3cb",
  frontWall: "#dfdad2",
  floorRail: "#eeeae3",
  ceilingRail: "#eeeae3",
} as const;
const FLOOR_TEXTURE_REPEAT = [2.2, 2.1] as const;
const FLOOR_TEXTURE_URL = "/textures/wood%20floor.jpg";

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

function CameraControls() {
  const { camera, gl } = useThree();
  const controls = useRef<OrbitControls | null>(null);

  useEffect(() => {
    const orbitControls = new OrbitControls(camera, gl.domElement);

    orbitControls.target.set(...CAMERA_TARGET);
    orbitControls.enablePan = false;
    orbitControls.enableRotate = true;
    orbitControls.enableZoom = true;
    orbitControls.enableDamping = true;
    orbitControls.dampingFactor = 0.08;
    orbitControls.minDistance = CAMERA_MIN_DISTANCE;
    orbitControls.maxDistance = CAMERA_MAX_DISTANCE;
    updateControlBoundaryAngles(orbitControls);
    orbitControls.update();

    controls.current = orbitControls;

    return () => {
      orbitControls.dispose();
      controls.current = null;
    };
  }, [camera, gl]);

  useFrame(() => {
    if (!controls.current) {
      return;
    }

    controls.current.target.set(...CAMERA_TARGET);
    updateControlBoundaryAngles(controls.current);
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

function RoomSurfaces() {
  const seamBevelCenter = ROOM_SEAM_BEVEL_SIZE / 2;

  return (
    <group>
      <mesh
        receiveShadow
        position={[0, ROOM_HEIGHT / 2, WALL_SURFACE_Z]}
      >
        <planeGeometry args={[ROOM_WIDTH, ROOM_HEIGHT]} />
        <meshStandardMaterial color={ROOM_COLORS.wall} roughness={0.94} />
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
        <meshStandardMaterial color={ROOM_COLORS.ceiling} roughness={0.93} />
      </mesh>

      <mesh
        receiveShadow
        position={[-ROOM_HALF_WIDTH, ROOM_HEIGHT / 2, ROOM_CENTER_Z]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <planeGeometry args={[ROOM_DEPTH, ROOM_HEIGHT]} />
        <meshStandardMaterial color={ROOM_COLORS.sideWall} roughness={0.94} />
      </mesh>

      <mesh
        receiveShadow
        position={[ROOM_HALF_WIDTH, ROOM_HEIGHT / 2, ROOM_CENTER_Z]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[ROOM_DEPTH, ROOM_HEIGHT]} />
        <meshStandardMaterial color={ROOM_COLORS.sideWall} roughness={0.94} />
      </mesh>

      <mesh
        receiveShadow
        position={[0, ROOM_HEIGHT / 2, ROOM_FRONT_Z]}
        rotation={[0, Math.PI, 0]}
      >
        <planeGeometry args={[ROOM_WIDTH, ROOM_HEIGHT]} />
        <meshStandardMaterial color={ROOM_COLORS.frontWall} roughness={0.94} />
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
  );
}

export function VerticalWallBedScene() {
  const { isOpen, toggle } = useVerticalWallBedControls();
  const [canvasReady, setCanvasReady] = useState(false);
  const { cabinet } = VERTICAL_WALL_BED_DIMENSIONS;
  const wallBedZ = WALL_SURFACE_Z + cabinet.depth / 2 + BED_FRONT_OFFSET;

  useEffect(() => {
    const timeout = window.setTimeout(() => setCanvasReady(true), 900);

    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <section className="relative h-screen min-h-[560px] w-full overflow-hidden bg-white">
      {!canvasReady && <StaticVerticalWallBedFallback />}

      <Canvas
        camera={{ position: [0, 2.1, 4.15], fov: 38, near: 0.1, far: 80 }}
        fallback={null}
        gl={{ antialias: true, alpha: true }}
        shadows
        onCreated={({ gl }) => {
          gl.setClearAlpha(0);
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          requestAnimationFrame(() => setCanvasReady(true));
        }}
      >
        <CameraControls />
        <ambientLight color="#fff8ef" intensity={1.65} />
        <directionalLight
          castShadow
          color="#fff4e6"
          intensity={0.35}
          position={[0, ROOM_HEIGHT + 1.2, ROOM_CENTER_Z]}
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
          position={[0, ROOM_HEIGHT - 0.08, ROOM_CENTER_Z]}
          target-position={[0, 0.95, 0.75]}
          shadow-normalBias={0.025}
          shadow-radius={10}
        />
        <group
          position={[0, VERTICAL_WALL_BED_DIMENSIONS.model.yOffset, 0]}
          scale={VERTICAL_WALL_BED_DIMENSIONS.model.scale}
        >
          <Suspense fallback={null}>
            <RoomSurfaces />
            <group position={[0, 0, wallBedZ]}>
              <VerticalWallBed isOpen={isOpen} />
            </group>
          </Suspense>
        </group>
      </Canvas>

      <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center px-6">
        <button
          className="pointer-events-auto rounded-md border border-neutral-700 bg-neutral-950 px-6 py-3 text-sm font-medium text-white shadow-lg transition hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-950 focus:ring-offset-2 focus:ring-offset-white"
          type="button"
          aria-pressed={isOpen}
          onClick={toggle}
        >
          {isOpen ? "Close Bed" : "Open Bed"}
        </button>
      </div>
    </section>
  );
}

function StaticVerticalWallBedFallback() {
  return (
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[260px] w-[230px] -translate-x-1/2 -translate-y-[68%] scale-90">
      <div className="absolute left-8 top-0 h-[242px] w-2 bg-[#3f3f3f] shadow-[12px_8px_0_rgba(0,0,0,0.06)]" />
      <div className="absolute right-8 top-0 h-[242px] w-2 bg-[#3f3f3f] shadow-[12px_8px_0_rgba(0,0,0,0.06)]" />
      <div className="absolute left-8 right-8 top-0 h-2 bg-[#3f3f3f] shadow-[12px_8px_0_rgba(0,0,0,0.06)]" />
      <div className="absolute left-8 right-8 bottom-[18px] h-2 bg-[#3f3f3f] shadow-[12px_8px_0_rgba(0,0,0,0.06)]" />
      <div className="absolute left-[42px] right-[42px] top-[68px] h-[32px] bg-[#505050] shadow-[10px_8px_0_rgba(0,0,0,0.06)]" />
      <div className="absolute bottom-7 left-[45px] h-[110px] w-[140px] -skew-y-6 bg-[#565656] shadow-[12px_12px_0_rgba(0,0,0,0.08)]" />
      <div
        className="absolute bottom-8 left-[48px] h-[106px] w-[134px] -skew-y-6 bg-[#f3f0e9] bg-cover bg-center shadow-[8px_8px_0_rgba(0,0,0,0.05)]"
        style={{
          backgroundImage: `url(${VERTICAL_WALL_BED_ASSETS.mattressTextureUrl})`,
        }}
      />
      <div className="absolute bottom-7 left-[33px] h-[110px] w-[16px] -skew-y-6 bg-[#626262] shadow-[12px_12px_0_rgba(0,0,0,0.08)]" />
      <div className="absolute bottom-7 right-[33px] h-[110px] w-[16px] -skew-y-6 bg-[#626262] shadow-[12px_12px_0_rgba(0,0,0,0.08)]" />
      <div className="absolute bottom-[126px] left-[33px] h-[12px] w-[164px] -skew-y-6 bg-[#626262] shadow-[12px_12px_0_rgba(0,0,0,0.08)]" />
      <div className="absolute bottom-7 left-[33px] h-[12px] w-[164px] -skew-y-6 bg-[#626262] shadow-[12px_12px_0_rgba(0,0,0,0.08)]" />
      <div className="absolute bottom-[116px] left-[93px] h-[4px] w-[42px] -skew-y-6 bg-[#303030]" />
      <div className="absolute bottom-2 left-[36px] h-10 w-[9px] bg-[#4a4a4a]" />
      <div className="absolute bottom-2 right-[34px] h-10 w-[9px] bg-[#4a4a4a]" />
    </div>
  );
}
