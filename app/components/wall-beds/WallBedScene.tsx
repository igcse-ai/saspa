"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useCallback, useMemo, useState, type ReactNode } from "react";
import * as THREE from "three";
import {
  CameraControls,
  useIsMobileCameraViewport,
} from "./wall-bed-scene/CameraControls";
import {
  createCameraBounds,
  createRoomLayout,
  getCameraPositionAtDistanceRatio,
  getNormalViewFocusWall,
} from "./wall-bed-scene/camera-math";
import { getWallLightWalls } from "./wall-bed-scene/lighting-math";
import { RoomSurfaces } from "./wall-bed-scene/RoomSurfaces";
import {
  SceneErrorBoundary,
  SceneLoadingOverlay,
  SceneReadyMarker,
} from "./wall-bed-scene/SceneStatus";
import {
  CAMERA_FOV_DEGREES,
  MOBILE_CAMERA_MAX_DISTANCE_RATIO,
  SCENE_CONTENT_SCALE,
  SCENE_CONTENT_Y_OFFSET,
  WALL_BED_SCENE_DEFAULT_OCCUPIED_WALLS,
  WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
  type WallBedRoomDimensions,
  type WallBedSceneFitBounds,
  type WallBedSceneOccupiedWalls,
  type WallBedSceneWall,
} from "./wall-bed-scene/scene-config";
import { WallLightRig } from "./wall-bed-scene/WallLightRig";

export {
  WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
  WALL_BED_SCENE_LAYOUT,
} from "./wall-bed-scene/scene-config";
export type {
  WallBedRoomDimensions,
  WallBedSceneFitBounds,
  WallBedSceneOccupiedWalls,
} from "./wall-bed-scene/scene-config";

type WallBedSceneProps = {
  children: ReactNode;
  className?: string;
  controls?: ReactNode;
  controlsClassName?: string;
  fitBounds?: WallBedSceneFitBounds;
  mobileFitBounds?: WallBedSceneFitBounds;
  mobileCameraZoom?: number;
  isTopCornerViewActive?: boolean;
  occupiedWalls?: WallBedSceneOccupiedWalls;
  primaryLightWall?: WallBedSceneWall;
  cameraZoomResetKey?: number;
  onContentReady?: () => void;
  roomDimensions?: WallBedRoomDimensions;
  showNames?: boolean;
};

export function WallBedScene({
  cameraZoomResetKey = 0,
  children,
  className = "h-screen min-h-[560px] bg-white",
  controls,
  controlsClassName = "inset-x-0 bottom-8 flex justify-center px-6",
  fitBounds,
  mobileFitBounds,
  mobileCameraZoom = 1,
  isTopCornerViewActive = false,
  occupiedWalls = WALL_BED_SCENE_DEFAULT_OCCUPIED_WALLS,
  onContentReady,
  primaryLightWall,
  roomDimensions = WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
  showNames = true,
}: WallBedSceneProps) {
  const isMobileCameraViewport = useIsMobileCameraViewport();
  const [canvasReady, setCanvasReady] = useState(false);
  const [sceneContentReady, setSceneContentReady] = useState(false);
  const isSceneReady = canvasReady && sceneContentReady;
  const {
    depth: roomDepth,
    height: roomHeight,
    width: roomWidth,
  } = roomDimensions;
  const isEmptyRoom = !occupiedWalls.wallA && !occupiedWalls.wallB && !occupiedWalls.wallC;
  const normalViewFocusWall = isMobileCameraViewport && isEmptyRoom
    ? "wall-a"
    : getNormalViewFocusWall(occupiedWalls);
  const roomLayout = useMemo(
    () =>
      createRoomLayout(
        {
          depth: roomDepth,
          height: roomHeight,
          width: roomWidth,
        },
        isMobileCameraViewport && mobileFitBounds ? mobileFitBounds : fitBounds,
        normalViewFocusWall,
      ),
    [fitBounds, isMobileCameraViewport, mobileFitBounds, normalViewFocusWall, roomDepth, roomHeight, roomWidth],
  );
  const cameraBounds = useMemo(
    () => createCameraBounds(roomLayout.roomHalfWidth, occupiedWalls),
    [occupiedWalls, roomLayout.roomHalfWidth],
  );
  const cameraDefaultDistanceRatio = isMobileCameraViewport
    ? MOBILE_CAMERA_MAX_DISTANCE_RATIO
    : 1;
  const cameraMaxDistance = roomLayout.cameraMaxDistance * cameraDefaultDistanceRatio;
  const cameraInitialPosition = useMemo(
    () =>
      getCameraPositionAtDistanceRatio(
        roomLayout.cameraInitialPosition,
        roomLayout.cameraTarget,
        cameraDefaultDistanceRatio,
      ),
    [cameraDefaultDistanceRatio, roomLayout],
  );
  const lightWalls = useMemo(
    () => getWallLightWalls(occupiedWalls),
    [occupiedWalls],
  );
  const markSceneContentReady = useCallback(() => {
    setSceneContentReady(true);
  }, []);

  return (
    <section
      className={`relative w-full overflow-hidden [container-type:inline-size] ${className}`}
    >
      <SceneErrorBoundary>
        {!isSceneReady && <SceneLoadingOverlay />}

        <Canvas
          camera={{
            position: cameraInitialPosition,
            fov: CAMERA_FOV_DEGREES,
            near: 0.1,
            far: 80,
          }}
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
          <CameraControls
            cameraBounds={cameraBounds}
            cameraInitialPosition={cameraInitialPosition}
            cameraMaxDistance={cameraMaxDistance}
            cameraMinDistance={roomLayout.cameraMinDistance}
            cameraTarget={roomLayout.cameraTarget}
            cameraZoomResetKey={cameraZoomResetKey}
            cameraZoom={isMobileCameraViewport ? mobileCameraZoom : 1}
            isTopCornerViewActive={isTopCornerViewActive}
            topCornerCameraPosition={roomLayout.topCornerCameraPosition}
            topCornerCameraTarget={roomLayout.topCornerCameraTarget}
          />
          <ambientLight color="#fff8ef" intensity={1.52} />
          <WallLightRig
            lightWalls={lightWalls}
            primaryLightWall={primaryLightWall}
            roomCenterZ={roomLayout.roomCenterZ}
            roomHalfWidth={roomLayout.roomHalfWidth}
            roomHeight={roomLayout.roomHeight}
          />
          <group
            position={[0, SCENE_CONTENT_Y_OFFSET, 0]}
            scale={SCENE_CONTENT_SCALE}
          >
            <Suspense fallback={null}>
              <RoomSurfaces
                ceilingWorldY={roomLayout.ceilingWorldY}
                roomCenterZ={roomLayout.roomCenterZ}
                roomDepth={roomLayout.roomDepth}
                roomFrontZ={roomLayout.roomFrontZ}
                roomHalfWidth={roomLayout.roomHalfWidth}
                roomHeight={roomLayout.roomHeight}
                roomWidth={roomLayout.roomWidth}
                showNames={showNames}
              />
              <SceneReadyMarker onReady={markSceneContentReady} />
            </Suspense>
            <Suspense fallback={null}>
              {children}
              {onContentReady ? (
                <SceneReadyMarker onReady={onContentReady} />
              ) : null}
            </Suspense>
          </group>
        </Canvas>

        {controls && isSceneReady ? (
          <div className={`pointer-events-none absolute ${controlsClassName}`}>
            {controls}
          </div>
        ) : null}
      </SceneErrorBoundary>
    </section>
  );
}
