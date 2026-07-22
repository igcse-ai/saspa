import { useMemo } from "react";
import * as THREE from "three";
import { getAngledLightWallNormalOffset } from "./lighting-math";
import {
  SCENE_CONTENT_Y_OFFSET,
  SIDE_WALL_LIGHT_TARGET_INSET,
  WALL_LIGHT_DEPTH_FILL_INTENSITY,
  WALL_LIGHT_DEPTH_LATERAL_OFFSET_RATIO,
  WALL_LIGHT_DEPTH_SHADOW_INTENSITY,
  WALL_LIGHT_DEPTH_SHADOW_RADIUS,
  WALL_LIGHT_DEPTH_TARGET_HEIGHT_RATIO,
  WALL_LIGHT_DIRECTIONAL_COLOR,
  WALL_LIGHT_DIRECTIONAL_INTENSITY,
  WALL_LIGHT_DIRECTIONAL_SHADOW_RADIUS,
  WALL_LIGHT_SHADOW_NORMAL_BIAS,
  WALL_LIGHT_SPOT_ANGLE,
  WALL_LIGHT_SPOT_COLOR,
  WALL_LIGHT_SPOT_INTENSITY,
  WALL_LIGHT_SPOT_PENUMBRA,
  WALL_LIGHT_SPOT_SHADOW_RADIUS,
  WALL_SURFACE_Z,
  type WallBedSceneWall,
} from "./scene-config";

type WallALightRigProps = {
  hasCenteredLights: boolean;
  roomCenterZ: number;
  roomHalfWidth: number;
  roomHeight: number;
};

function WallALightRig({
  hasCenteredLights,
  roomCenterZ,
  roomHalfWidth,
  roomHeight,
}: WallALightRigProps) {
  const depthLightTarget = useMemo(() => new THREE.Object3D(), []);
  const depthLightLateralOffset =
    roomHalfWidth * WALL_LIGHT_DEPTH_LATERAL_OFFSET_RATIO;
  const depthLightWallNormalOffset = getAngledLightWallNormalOffset(
    depthLightLateralOffset,
    roomHeight,
  );
  const depthLightY = SCENE_CONTENT_Y_OFFSET + roomHeight * 0.9;
  const depthLightTargetPosition = [
    0,
    SCENE_CONTENT_Y_OFFSET +
      roomHeight * WALL_LIGHT_DEPTH_TARGET_HEIGHT_RATIO,
    WALL_SURFACE_Z,
  ] as const;

  return (
    <>
      <primitive object={depthLightTarget} position={depthLightTargetPosition} />
      {hasCenteredLights ? (
        <>
          <directionalLight
            castShadow
            color={WALL_LIGHT_DIRECTIONAL_COLOR}
            intensity={WALL_LIGHT_DIRECTIONAL_INTENSITY}
            position={[0, roomHeight + 0.72, roomCenterZ]}
            shadow-mapSize={[512, 512]}
            shadow-normalBias={WALL_LIGHT_SHADOW_NORMAL_BIAS}
            shadow-radius={WALL_LIGHT_DIRECTIONAL_SHADOW_RADIUS}
          />
          <spotLight
            castShadow
            color={WALL_LIGHT_SPOT_COLOR}
            intensity={WALL_LIGHT_SPOT_INTENSITY}
            angle={WALL_LIGHT_SPOT_ANGLE}
            penumbra={WALL_LIGHT_SPOT_PENUMBRA}
            position={[0, roomHeight - 0.048, roomCenterZ]}
            target-position={[0, 0.95, 0.75]}
            shadow-normalBias={WALL_LIGHT_SHADOW_NORMAL_BIAS}
            shadow-radius={WALL_LIGHT_SPOT_SHADOW_RADIUS}
          />
        </>
      ) : null}
      <directionalLight
        castShadow
        color={WALL_LIGHT_DIRECTIONAL_COLOR}
        intensity={WALL_LIGHT_DEPTH_SHADOW_INTENSITY}
        position={[
          -depthLightLateralOffset,
          depthLightY,
          WALL_SURFACE_Z + depthLightWallNormalOffset,
        ]}
        shadow-mapSize={[512, 512]}
        shadow-normalBias={WALL_LIGHT_SHADOW_NORMAL_BIAS}
        shadow-radius={WALL_LIGHT_DEPTH_SHADOW_RADIUS}
        target={depthLightTarget}
      />
      <directionalLight
        color={WALL_LIGHT_DIRECTIONAL_COLOR}
        intensity={WALL_LIGHT_DEPTH_FILL_INTENSITY}
        position={[
          depthLightLateralOffset,
          depthLightY,
          WALL_SURFACE_Z + depthLightWallNormalOffset,
        ]}
        target={depthLightTarget}
      />
    </>
  );
}

type SideWallLightRigProps = {
  hasCenteredLights: boolean;
  roomCenterZ: number;
  roomHalfWidth: number;
  roomHeight: number;
  wall: Exclude<WallBedSceneWall, "wall-a">;
};

function SideWallLightRig({
  hasCenteredLights,
  roomCenterZ,
  roomHalfWidth,
  roomHeight,
  wall,
}: SideWallLightRigProps) {
  const target = useMemo(() => new THREE.Object3D(), []);
  const depthLightTarget = useMemo(() => new THREE.Object3D(), []);
  const targetX =
    wall === "wall-b"
      ? roomHalfWidth - SIDE_WALL_LIGHT_TARGET_INSET
      : -roomHalfWidth + SIDE_WALL_LIGHT_TARGET_INSET;
  const targetPosition = [targetX, 0, roomCenterZ] as const;
  const roomHalfDepth = roomCenterZ - WALL_SURFACE_Z;
  const depthLightLateralOffset =
    roomHalfDepth * WALL_LIGHT_DEPTH_LATERAL_OFFSET_RATIO;
  const depthLightWallNormalOffset = getAngledLightWallNormalOffset(
    depthLightLateralOffset,
    roomHeight,
  );
  const depthLightX =
    wall === "wall-b"
      ? targetX - depthLightWallNormalOffset
      : targetX + depthLightWallNormalOffset;
  const depthLightY = SCENE_CONTENT_Y_OFFSET + roomHeight * 0.9;
  const depthLightTargetPosition = [
    targetX,
    SCENE_CONTENT_Y_OFFSET +
      roomHeight * WALL_LIGHT_DEPTH_TARGET_HEIGHT_RATIO,
    roomCenterZ,
  ] as const;

  return (
    <>
      {hasCenteredLights ? (
        <primitive object={target} position={targetPosition} />
      ) : null}
      <primitive object={depthLightTarget} position={depthLightTargetPosition} />
      {hasCenteredLights ? (
        <>
          <directionalLight
            castShadow
            color={WALL_LIGHT_DIRECTIONAL_COLOR}
            intensity={WALL_LIGHT_DIRECTIONAL_INTENSITY}
            position={[0, roomHeight + 0.72, roomCenterZ]}
            shadow-mapSize={[512, 512]}
            shadow-normalBias={WALL_LIGHT_SHADOW_NORMAL_BIAS}
            shadow-radius={WALL_LIGHT_DIRECTIONAL_SHADOW_RADIUS}
            target={target}
          />
          <spotLight
            castShadow
            color={WALL_LIGHT_SPOT_COLOR}
            intensity={WALL_LIGHT_SPOT_INTENSITY}
            angle={WALL_LIGHT_SPOT_ANGLE}
            penumbra={WALL_LIGHT_SPOT_PENUMBRA}
            position={[0, roomHeight - 0.048, roomCenterZ]}
            shadow-normalBias={WALL_LIGHT_SHADOW_NORMAL_BIAS}
            shadow-radius={WALL_LIGHT_SPOT_SHADOW_RADIUS}
            target={target}
          />
        </>
      ) : null}
      <directionalLight
        castShadow
        color={WALL_LIGHT_DIRECTIONAL_COLOR}
        intensity={WALL_LIGHT_DEPTH_SHADOW_INTENSITY}
        position={[
          depthLightX,
          depthLightY,
          roomCenterZ - depthLightLateralOffset,
        ]}
        shadow-mapSize={[512, 512]}
        shadow-normalBias={WALL_LIGHT_SHADOW_NORMAL_BIAS}
        shadow-radius={WALL_LIGHT_DEPTH_SHADOW_RADIUS}
        target={depthLightTarget}
      />
      <directionalLight
        color={WALL_LIGHT_DIRECTIONAL_COLOR}
        intensity={WALL_LIGHT_DEPTH_FILL_INTENSITY}
        position={[
          depthLightX,
          depthLightY,
          roomCenterZ + depthLightLateralOffset,
        ]}
        target={depthLightTarget}
      />
    </>
  );
}

type WallLightRigProps = {
  lightWalls: WallBedSceneWall[];
  primaryLightWall?: WallBedSceneWall;
  roomCenterZ: number;
  roomHalfWidth: number;
  roomHeight: number;
};

export function WallLightRig({
  lightWalls,
  primaryLightWall,
  roomCenterZ,
  roomHalfWidth,
  roomHeight,
}: WallLightRigProps) {
  const resolvedPrimaryLightWall =
    primaryLightWall ?? lightWalls[0] ?? "wall-a";

  return (
    <>
      {lightWalls.map((wall) =>
        wall === "wall-a" ? (
          <WallALightRig
            key={wall}
            hasCenteredLights={wall === resolvedPrimaryLightWall}
            roomCenterZ={roomCenterZ}
            roomHalfWidth={roomHalfWidth}
            roomHeight={roomHeight}
          />
        ) : (
          <SideWallLightRig
            key={wall}
            hasCenteredLights={wall === resolvedPrimaryLightWall}
            roomCenterZ={roomCenterZ}
            roomHalfWidth={roomHalfWidth}
            roomHeight={roomHeight}
            wall={wall}
          />
        ),
      )}
    </>
  );
}
