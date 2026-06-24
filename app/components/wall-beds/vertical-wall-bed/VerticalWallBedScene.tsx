"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { VERTICAL_WALL_BED_ASSETS, VERTICAL_WALL_BED_DIMENSIONS } from "./constants";
import { useVerticalWallBedControls } from "./use-vertical-wall-bed";
import { VerticalWallBed } from "./VerticalWallBed";

function CameraControls() {
  const { camera, gl } = useThree();
  const controls = useRef<OrbitControls | null>(null);

  useEffect(() => {
    const orbitControls = new OrbitControls(camera, gl.domElement);

    orbitControls.target.set(0, 1.24, 0.75);
    orbitControls.enableDamping = true;
    orbitControls.dampingFactor = 0.08;
    orbitControls.minDistance = 3.2;
    orbitControls.maxDistance = 9;
    orbitControls.update();

    controls.current = orbitControls;

    return () => {
      orbitControls.dispose();
      controls.current = null;
    };
  }, [camera, gl]);

  useFrame(() => {
    controls.current?.update();
  });

  return null;
}

function RoomSurfaces() {
  const { cabinet } = VERTICAL_WALL_BED_DIMENSIONS;
  const roomGap = 0;
  const wallWidth = 7.2;
  const wallHeight = 4.6;
  const wallThickness = 0.04;
  const floorThickness = 0.04;
  const wallZ = -cabinet.depth / 2 - 0.08;
  const wallFrontZ = wallZ + wallThickness / 2;
  const floorWidth = wallWidth;
  const floorDepth = 6.4;
  const floorZ = wallFrontZ + roomGap + floorDepth / 2;

  return (
    <group>
      <mesh
        receiveShadow
        position={[0, wallHeight / 2 - floorThickness, wallZ]}
      >
        <boxGeometry args={[wallWidth, wallHeight, wallThickness]} />
        <meshStandardMaterial color="#d7cbc1" roughness={0.92} />
      </mesh>

      <mesh receiveShadow position={[0, -floorThickness / 2, floorZ]}>
        <boxGeometry args={[floorWidth, floorThickness, floorDepth]} />
        <meshStandardMaterial color="#c7b8aa" roughness={0.88} />
      </mesh>
    </group>
  );
}

export function VerticalWallBedScene() {
  const { isOpen, toggle } = useVerticalWallBedControls();
  const [canvasReady, setCanvasReady] = useState(false);
  const { cabinet } = VERTICAL_WALL_BED_DIMENSIONS;
  const wallFrontZ = -cabinet.depth / 2 - 0.08 + 0.04 / 2;
  const wallBedZ = wallFrontZ + cabinet.depth / 2;

  useEffect(() => {
    const timeout = window.setTimeout(() => setCanvasReady(true), 900);

    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <section className="relative h-screen min-h-[560px] w-full overflow-hidden bg-[#E4D8CD]">
      {!canvasReady && <StaticVerticalWallBedFallback />}

      <Canvas
        camera={{ position: [-2.85, 2.15, 6.15], fov: 38, near: 0.1, far: 50 }}
        fallback={null}
        gl={{ antialias: true, alpha: true }}
        shadows
        onCreated={({ gl }) => {
          gl.setClearAlpha(0);
          requestAnimationFrame(() => setCanvasReady(true));
        }}
      >
        <CameraControls />
        <ambientLight intensity={1.35} />
        <directionalLight
          castShadow
          intensity={2.15}
          position={[-3, 5, 4]}
          shadow-mapSize={[2048, 2048]}
        />
        <spotLight
          castShadow
          intensity={2.1}
          angle={0.45}
          penumbra={0.55}
          position={[2.2, 4.2, 3.8]}
        />
        <group
          position={[0, VERTICAL_WALL_BED_DIMENSIONS.model.yOffset, 0]}
          scale={VERTICAL_WALL_BED_DIMENSIONS.model.scale}
        >
          <RoomSurfaces />
          <Suspense fallback={null}>
            <group position={[0, 0, wallBedZ]}>
              <VerticalWallBed isOpen={isOpen} />
            </group>
          </Suspense>
        </group>
      </Canvas>

      <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center px-6">
        <button
          className="pointer-events-auto rounded-md border border-neutral-700 bg-neutral-950 px-6 py-3 text-sm font-medium text-white shadow-lg transition hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-950 focus:ring-offset-2 focus:ring-offset-[#E4D8CD]"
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
