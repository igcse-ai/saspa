"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import type { ReactNode } from "react";
import {
  Component,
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
  fitBounds?: WallBedSceneFitBounds;
  isTopCornerViewActive?: boolean;
  occupiedWalls?: WallBedSceneOccupiedWalls;
  primaryLightWall?: WallBedSceneWall;
  cameraZoomResetKey?: number;
  roomDimensions?: WallBedRoomDimensions;
  showNames?: boolean;
};

export type WallBedSceneFitBounds = {
  foregroundZ: number;
  maxY: number;
  minY: number;
  width: number;
};

export type WallBedRoomDimensions = {
  width: number;
  depth: number;
  height: number;
};

export type WallBedSceneOccupiedWalls = {
  wallA?: boolean;
  wallB?: boolean;
  wallC?: boolean;
};

type WallBedSceneFocusWall = "wall-a" | "wall-b" | "wall-c" | null;
type WallBedSceneWall = NonNullable<WallBedSceneFocusWall>;
type CameraBounds = {
  maxWorldX: number;
  minWorldX: number;
  minWorldY: number;
  minWorldZ: number;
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

const DEFAULT_ROOM_WIDTH_METERS = 3;
const DEFAULT_ROOM_HEIGHT_METERS = 2.7;
const DEFAULT_ROOM_DEPTH_METERS = 3.5;
const CAMERA_REFERENCE_ROOM_WIDTH = scaled(8.5);
const CAMERA_REFERENCE_ROOM_HEIGHT = scaled(4);
const ROOM_WIDTH = CAMERA_REFERENCE_ROOM_WIDTH;
const ROOM_HEIGHT = CAMERA_REFERENCE_ROOM_HEIGHT;
const WALL_SURFACE_Z = scaled(-0.35);
const SCENE_CONTENT_Y_OFFSET = 0.24;
const SCENE_CONTENT_SCALE = 1;
const CAMERA_TARGET = [0, 1.24, 0.801] as const;
const CAMERA_FOV_DEGREES = 38;
const CAMERA_VIEW_ASPECT = 4 / 3;
const CAMERA_MIN_DISTANCE = 3;
const CAMERA_MAX_DISTANCE = 4.75;
const CAMERA_RESET_DURATION_SECONDS = 0.76;
const CAMERA_DEFAULT_SNAP_DISTANCE_RATIO = 0.25;
const CAMERA_FLOOR_CLEARANCE = 0.14;
const CAMERA_WALL_CLEARANCE = 0;
const TOP_CORNER_CAMERA_CLEARANCE = 0.18;
const TOP_CORNER_CAMERA_BACK_OFFSET = scaled(6.6);
const TOP_CORNER_CAMERA_MIN_BACK_OFFSET = scaled(2.3);
const TOP_EDGE_CENTER_CAMERA_BACK_SHIFT = scaled(2.8);
const TOP_CORNER_CAMERA_MIN_POLAR_ANGLE = Math.PI * 0.18;
const TOP_CORNER_CAMERA_MAX_POLAR_ANGLE = Math.PI * 0.92;
const FLOOR_RAIL_HEIGHT = 0.05;
const FLOOR_RAIL_DEPTH = 0.015;
const CEILING_RAIL_HEIGHT = FLOOR_RAIL_HEIGHT;
const CEILING_RAIL_DEPTH = FLOOR_RAIL_DEPTH;
const FLOOR_WORLD_Y = SCENE_CONTENT_Y_OFFSET;
const WALL_WORLD_Z = WALL_SURFACE_Z * SCENE_CONTENT_SCALE;
const CAMERA_MIN_WORLD_Y = FLOOR_WORLD_Y + CAMERA_FLOOR_CLEARANCE;
const CAMERA_MIN_WORLD_Z = WALL_WORLD_Z + CAMERA_WALL_CLEARANCE;
const CAMERA_MIN_POLAR_ANGLE = Math.PI * 0.18;
const CAMERA_BOUNDARY_EPSILON = 0.0001;
const CEILING_RAIL_HIDE_CLEARANCE = scaled(0.18);
const CEILING_RAIL_SHOW_CLEARANCE = scaled(0.32);
const CAMERA_TARGET_WALL_HEIGHT_RATIO =
  (CAMERA_TARGET[1] - FLOOR_WORLD_Y) / ROOM_HEIGHT;
const CAMERA_TARGET_TO_WALL_DISTANCE = CAMERA_TARGET[2] - WALL_SURFACE_Z;
const CAMERA_DEFAULT_WALL_DISTANCE =
  CAMERA_MAX_DISTANCE + CAMERA_TARGET_TO_WALL_DISTANCE;
const CAMERA_VERTICAL_FOV = THREE.MathUtils.degToRad(CAMERA_FOV_DEGREES);
const CAMERA_HORIZONTAL_FOV =
  2 * Math.atan(Math.tan(CAMERA_VERTICAL_FOV / 2) * CAMERA_VIEW_ASPECT);
const CAMERA_WALL_FIT_PADDING =
  (CAMERA_DEFAULT_WALL_DISTANCE *
    2 *
    Math.tan(CAMERA_HORIZONTAL_FOV / 2)) /
  ROOM_WIDTH;
const CAMERA_MIN_DISTANCE_RATIO = CAMERA_MIN_DISTANCE / CAMERA_MAX_DISTANCE;
const MOBILE_CAMERA_MEDIA_QUERY =
  "(max-width: 63.999rem), (orientation: portrait)";
const MOBILE_CAMERA_DEFAULT_DISTANCE_RATIO = 0.88;
const ROOM_COLORS = {
  wall: "#ddd8d0",
  floor: "#d0cac1",
  ceiling: "#e8e4dc",
  sideWall: "#d8d3cb",
  frontWall: "#dfdad2",
  floorRail: "#e1dcd3",
  ceilingRail: "#e1dcd3",
} as const;
const WALL_LIGHT_DIRECTIONAL_COLOR = "#fff4e6";
const WALL_LIGHT_DIRECTIONAL_INTENSITY = 0.42;
const WALL_LIGHT_DIRECTIONAL_SHADOW_RADIUS = 6.5;
const WALL_LIGHT_SPOT_COLOR = "#fff7ed";
const WALL_LIGHT_SPOT_INTENSITY = 1.25;
const WALL_LIGHT_SPOT_ANGLE = 0.78;
const WALL_LIGHT_SPOT_PENUMBRA = 0.95;
const WALL_LIGHT_SPOT_SHADOW_RADIUS = 8;
const WALL_LIGHT_DEPTH_DISTANCE = 2;
const WALL_LIGHT_DEPTH_FILL_INTENSITY = 0.22;
const WALL_LIGHT_DEPTH_LATERAL_OFFSET_RATIO = 0.25;
const WALL_LIGHT_DEPTH_SHADOW_INTENSITY = 0.3;
const WALL_LIGHT_DEPTH_SHADOW_RADIUS = 4.5;
const WALL_LIGHT_DEPTH_TARGET_HEIGHT_RATIO = 0.45;
const WALL_LIGHT_SHADOW_NORMAL_BIAS = 0.006;
const SIDE_WALL_LIGHT_TARGET_INSET = -WALL_SURFACE_Z;
const FLOOR_TEXTURE_REPEAT = [3.15, 3] as const;
const FLOOR_TEXTURE_URL = "/textures/wood%20floor.jpg";
const PLASTER_TEXTURE_URL = "/textures/plaster.png";
const WALL_BED_SCENE_DEFAULT_OCCUPIED_WALLS = {
  wallA: false,
  wallB: false,
  wallC: false,
} as const satisfies WallBedSceneOccupiedWalls;

export const WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS = {
  width: DEFAULT_ROOM_WIDTH_METERS,
  depth: DEFAULT_ROOM_DEPTH_METERS,
  height: DEFAULT_ROOM_HEIGHT_METERS,
} satisfies WallBedRoomDimensions;

export const WALL_BED_SCENE_LAYOUT = {
  contentScale: SCENE_CONTENT_SCALE,
  contentYOffset: SCENE_CONTENT_Y_OFFSET,
  floorWorldY: FLOOR_WORLD_Y,
  floorRailDepth: FLOOR_RAIL_DEPTH,
  wallRenderScale: 1,
  wallSurfaceZ: WALL_SURFACE_Z,
} as const;

function getOccupiedWallCount(occupiedWalls: WallBedSceneOccupiedWalls) {
  return [occupiedWalls.wallA, occupiedWalls.wallB, occupiedWalls.wallC]
    .filter(Boolean).length;
}

function getNormalViewFocusWall(
  occupiedWalls: WallBedSceneOccupiedWalls,
): WallBedSceneFocusWall {
  if (getOccupiedWallCount(occupiedWalls) !== 1) {
    return null;
  }

  if (occupiedWalls.wallA) {
    return "wall-a";
  }

  if (occupiedWalls.wallB) {
    return "wall-b";
  }

  return "wall-c";
}

function getWallLightWalls(
  occupiedWalls: WallBedSceneOccupiedWalls,
): WallBedSceneWall[] {
  const lightWalls: WallBedSceneWall[] = [];

  if (occupiedWalls.wallA) {
    lightWalls.push("wall-a");
  }

  if (occupiedWalls.wallB) {
    lightWalls.push("wall-b");
  }

  if (occupiedWalls.wallC) {
    lightWalls.push("wall-c");
  }

  return lightWalls.length > 0 ? lightWalls : ["wall-a"];
}

function getAngledLightWallNormalOffset(
  lateralOffset: number,
  roomHeight: number,
) {
  const heightOffset =
    roomHeight * (0.9 - WALL_LIGHT_DEPTH_TARGET_HEIGHT_RATIO);
  const minimumNormalOffset = scaled(0.4);
  const remainingDistanceSquared =
    WALL_LIGHT_DEPTH_DISTANCE ** 2 -
    heightOffset ** 2 -
    lateralOffset ** 2;

  return Math.sqrt(
    Math.max(minimumNormalOffset ** 2, remainingDistanceSquared),
  );
}

function getNormalCameraTarget(
  focusWall: WallBedSceneFocusWall,
  roomWidth: number,
  roomCenterZ: number,
  targetY: number,
) {
  if (focusWall === "wall-b") {
    return [
      roomWidth / 2 - CAMERA_TARGET_TO_WALL_DISTANCE,
      targetY,
      roomCenterZ,
    ] as const;
  }

  if (focusWall === "wall-c") {
    return [
      -roomWidth / 2 + CAMERA_TARGET_TO_WALL_DISTANCE,
      targetY,
      roomCenterZ,
    ] as const;
  }

  if (focusWall === null) {
    return [0, targetY, roomCenterZ] as const;
  }

  return [
    CAMERA_TARGET[0],
    targetY,
    WALL_SURFACE_Z + CAMERA_TARGET_TO_WALL_DISTANCE,
  ] as const;
}

function getNormalCameraPosition(
  focusWall: WallBedSceneFocusWall,
  cameraTarget: readonly [number, number, number],
  cameraMaxDistance: number,
) {
  if (focusWall === "wall-b") {
    return [
      cameraTarget[0] - cameraMaxDistance,
      cameraTarget[1],
      cameraTarget[2],
    ] as const;
  }

  if (focusWall === "wall-c") {
    return [
      cameraTarget[0] + cameraMaxDistance,
      cameraTarget[1],
      cameraTarget[2],
    ] as const;
  }

  return [
    cameraTarget[0],
    cameraTarget[1],
    cameraTarget[2] + cameraMaxDistance,
  ] as const;
}

function getCameraPositionAtDistanceRatio(
  cameraPosition: readonly [number, number, number],
  cameraTarget: readonly [number, number, number],
  distanceRatio: number,
) {
  return [
    cameraTarget[0] +
      (cameraPosition[0] - cameraTarget[0]) * distanceRatio,
    cameraTarget[1] +
      (cameraPosition[1] - cameraTarget[1]) * distanceRatio,
    cameraTarget[2] +
      (cameraPosition[2] - cameraTarget[2]) * distanceRatio,
  ] as const;
}

function useIsMobileCameraViewport() {
  const [isMobileViewport, setIsMobileViewport] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia(MOBILE_CAMERA_MEDIA_QUERY).matches,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_CAMERA_MEDIA_QUERY);
    const updateMobileViewport = () => {
      setIsMobileViewport(mediaQuery.matches);
    };

    updateMobileViewport();
    mediaQuery.addEventListener("change", updateMobileViewport);

    return () => {
      mediaQuery.removeEventListener("change", updateMobileViewport);
    };
  }, []);

  return isMobileViewport;
}

function getFacingWallFromCamera(
  cameraPosition: THREE.Vector3,
  cameraTarget: THREE.Vector3,
): WallBedSceneWall {
  const viewDirection = cameraTarget.clone().sub(cameraPosition);

  if (Math.abs(viewDirection.x) > Math.abs(viewDirection.z)) {
    return viewDirection.x > 0 ? "wall-b" : "wall-c";
  }

  return "wall-a";
}

function getTopCornerCameraPositionForWall(
  cameraPosition: THREE.Vector3,
  cameraTarget: THREE.Vector3,
  focusWall: WallBedSceneWall,
) {
  const horizontalRotation =
    focusWall === "wall-b"
      ? -Math.PI / 2
      : focusWall === "wall-c"
        ? Math.PI / 2
        : 0;

  return cameraPosition
    .clone()
    .sub(cameraTarget)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), horizontalRotation)
    .add(cameraTarget);
}

function createRoomLayout(
  roomDimensions: WallBedRoomDimensions,
  fitBounds?: WallBedSceneFitBounds,
  focusWall: WallBedSceneFocusWall = "wall-a",
) {
  const roomWidth = Math.max(0.1, roomDimensions.width);
  const roomHeight = Math.max(0.1, roomDimensions.height);
  const roomDepth = Math.max(0.1, roomDimensions.depth);
  const roomCenterZ = WALL_SURFACE_Z + roomDepth / 2;
  const roomFrontZ = WALL_SURFACE_Z + roomDepth;
  const cameraTargetY =
    FLOOR_WORLD_Y + roomHeight * CAMERA_TARGET_WALL_HEIGHT_RATIO;
  const cameraTarget = getNormalCameraTarget(
    focusWall,
    roomWidth,
    roomCenterZ,
    cameraTargetY,
  );
  const ceilingWorldY =
    SCENE_CONTENT_Y_OFFSET + roomHeight * SCENE_CONTENT_SCALE;
  const verticalWallExtent = Math.max(
    cameraTarget[1] - FLOOR_WORLD_Y,
    ceilingWorldY - cameraTarget[1],
  );
  const cameraWallDistance = Math.max(
    ((roomWidth / 2) * CAMERA_WALL_FIT_PADDING) /
      Math.tan(CAMERA_HORIZONTAL_FOV / 2),
    (verticalWallExtent * CAMERA_WALL_FIT_PADDING) /
      Math.tan(CAMERA_VERTICAL_FOV / 2),
  );

  const fitDistance = fitBounds
    ? fitBounds.foregroundZ -
      cameraTarget[2] +
      Math.max(
        ((fitBounds.width / 2) * CAMERA_WALL_FIT_PADDING) /
          Math.tan(CAMERA_HORIZONTAL_FOV / 2),
        (Math.max(
          Math.abs(fitBounds.maxY - cameraTarget[1]),
          Math.abs(cameraTarget[1] - fitBounds.minY),
        ) *
          CAMERA_WALL_FIT_PADDING) /
          Math.tan(CAMERA_VERTICAL_FOV / 2),
      )
    : 0;
  const cameraMaxDistance = Math.max(
    cameraWallDistance - CAMERA_TARGET_TO_WALL_DISTANCE,
    fitDistance,
    0.7,
  );
  const cameraDistanceRatio =
    (cameraMaxDistance + CAMERA_TARGET_TO_WALL_DISTANCE) /
    CAMERA_DEFAULT_WALL_DISTANCE;
  const cameraMinDistance = Math.max(
    0.45,
    Math.min(
      CAMERA_MIN_DISTANCE * cameraDistanceRatio,
      cameraMaxDistance * CAMERA_MIN_DISTANCE_RATIO,
    ),
  );
  const cameraInitialPosition = [
    ...getNormalCameraPosition(
      focusWall,
      cameraTarget,
      cameraMaxDistance,
    ),
  ] as const;
  const topEdgeCameraY =
    SCENE_CONTENT_Y_OFFSET +
    roomHeight * SCENE_CONTENT_SCALE -
    TOP_CORNER_CAMERA_CLEARANCE;
  const topEdgeCameraZ = roomFrontZ - TOP_CORNER_CAMERA_CLEARANCE;
  const topCornerCameraAnchor = new THREE.Vector3(
    0,
    topEdgeCameraY,
    topEdgeCameraZ,
  );
  const topCornerCameraTarget = [
    0,
    FLOOR_WORLD_Y + roomHeight / 2,
    roomCenterZ,
  ] as const;
  const topCornerCameraTargetVector = new THREE.Vector3(
    ...topCornerCameraTarget,
  );
  const previousTopCornerCameraAnchor = new THREE.Vector3(
    -roomWidth / 2 + TOP_CORNER_CAMERA_CLEARANCE,
    topEdgeCameraY,
    topEdgeCameraZ,
  );
  const previousTopCornerCameraTarget = new THREE.Vector3(
    0,
    FLOOR_WORLD_Y + roomHeight * 0.45,
    roomCenterZ,
  );
  const previousTopCornerCameraPositionY = previousTopCornerCameraAnchor
    .clone()
    .sub(previousTopCornerCameraTarget)
    .normalize()
    .multiplyScalar(TOP_CORNER_CAMERA_BACK_OFFSET)
    .add(previousTopCornerCameraAnchor).y;
  const topCornerCameraDirection = topCornerCameraAnchor
    .clone()
    .sub(topCornerCameraTargetVector)
    .normalize();
  const topCornerCameraBackOffset =
    topCornerCameraDirection.y > CAMERA_BOUNDARY_EPSILON
      ? Math.max(
          TOP_CORNER_CAMERA_MIN_BACK_OFFSET,
          (previousTopCornerCameraPositionY - topEdgeCameraY) /
            topCornerCameraDirection.y,
        )
      : TOP_CORNER_CAMERA_BACK_OFFSET;
  const topCornerCameraPosition = topCornerCameraDirection
    .clone()
    .multiplyScalar(topCornerCameraBackOffset)
    .add(topCornerCameraAnchor);
  topCornerCameraPosition.z += TOP_EDGE_CENTER_CAMERA_BACK_SHIFT;
  const topCornerCameraPositionTuple = [
    topCornerCameraPosition.x,
    topCornerCameraPosition.y,
    topCornerCameraPosition.z,
  ] as const;

  return {
    roomWidth,
    roomHeight,
    roomDepth,
    roomHalfWidth: roomWidth / 2,
    roomCenterZ,
    roomFrontZ,
    ceilingWorldY,
    cameraTarget,
    cameraInitialPosition,
    cameraMinDistance,
    cameraMaxDistance,
    topCornerCameraTarget,
    topCornerCameraPosition: topCornerCameraPositionTuple,
  };
}

function getMaxPolarAngleForRadius(radius: number, targetY: number) {
  const floorRatio = (CAMERA_MIN_WORLD_Y - targetY) / radius;

  return Math.acos(clampUnit(floorRatio));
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

function normalizeAngle(value: number) {
  const fullTurn = Math.PI * 2;
  const normalized = ((value + Math.PI) % fullTurn + fullTurn) % fullTurn;

  return normalized - Math.PI;
}

function getAngleDistance(firstAngle: number, secondAngle: number) {
  return Math.abs(normalizeAngle(firstAngle - secondAngle));
}

function createCameraBounds(
  roomHalfWidth: number,
  occupiedWalls: WallBedSceneOccupiedWalls,
): CameraBounds {
  const hasOpposingSideWallBeds =
    occupiedWalls.wallB && occupiedWalls.wallC;

  return {
    maxWorldX: occupiedWalls.wallB && !hasOpposingSideWallBeds
      ? roomHalfWidth - CAMERA_WALL_CLEARANCE
      : Number.POSITIVE_INFINITY,
    minWorldX: occupiedWalls.wallC && !hasOpposingSideWallBeds
      ? -roomHalfWidth + CAMERA_WALL_CLEARANCE
      : Number.NEGATIVE_INFINITY,
    minWorldY: CAMERA_MIN_WORLD_Y,
    minWorldZ: occupiedWalls.wallA && !hasOpposingSideWallBeds
      ? CAMERA_MIN_WORLD_Z
      : Number.NEGATIVE_INFINITY,
  };
}

function isHorizontalAngleAllowed(
  angle: number,
  horizontalRadius: number,
  target: THREE.Vector3,
  bounds: CameraBounds,
) {
  const worldX = target.x + horizontalRadius * Math.sin(angle);
  const worldZ = target.z + horizontalRadius * Math.cos(angle);

  return (
    worldX >= bounds.minWorldX - CAMERA_BOUNDARY_EPSILON &&
    worldX <= bounds.maxWorldX + CAMERA_BOUNDARY_EPSILON &&
    worldZ >= bounds.minWorldZ - CAMERA_BOUNDARY_EPSILON
  );
}

function addSineBoundaryAngles(candidates: number[], ratio: number) {
  if (ratio < -1 || ratio > 1) {
    return;
  }

  const angle = Math.asin(ratio);

  candidates.push(angle, Math.PI - angle);
}

function addCosineBoundaryAngles(candidates: number[], ratio: number) {
  if (ratio < -1 || ratio > 1) {
    return;
  }

  const angle = Math.acos(ratio);

  candidates.push(angle, -angle);
}

function getNearestAllowedAzimuthAngle(
  angle: number,
  horizontalRadius: number,
  target: THREE.Vector3,
  bounds: CameraBounds,
) {
  const normalizedAngle = normalizeAngle(angle);

  if (
    horizontalRadius <= CAMERA_BOUNDARY_EPSILON ||
    isHorizontalAngleAllowed(
      normalizedAngle,
      horizontalRadius,
      target,
      bounds,
    )
  ) {
    return normalizedAngle;
  }

  const candidates = [normalizedAngle, 0, Math.PI, -Math.PI];

  if (Number.isFinite(bounds.minWorldX)) {
    addSineBoundaryAngles(
      candidates,
      (bounds.minWorldX - target.x) / horizontalRadius,
    );
  }

  if (Number.isFinite(bounds.maxWorldX)) {
    addSineBoundaryAngles(
      candidates,
      (bounds.maxWorldX - target.x) / horizontalRadius,
    );
  }

  if (Number.isFinite(bounds.minWorldZ)) {
    addCosineBoundaryAngles(
      candidates,
      (bounds.minWorldZ - target.z) / horizontalRadius,
    );
  }

  return (
    candidates
      .map(normalizeAngle)
      .filter((candidate) =>
        isHorizontalAngleAllowed(
          candidate,
          horizontalRadius,
          target,
          bounds,
        ),
      )
      .sort(
        (firstCandidate, secondCandidate) =>
          getAngleDistance(firstCandidate, normalizedAngle) -
          getAngleDistance(secondCandidate, normalizedAngle),
      )[0] ?? normalizedAngle
  );
}

function getConstrainedCameraPosition(
  position: THREE.Vector3,
  target: THREE.Vector3,
  bounds: CameraBounds,
  minPolarAngle: number,
  maxPolarAngle: number,
) {
  const offsetX = position.x - target.x;
  const offsetY = position.y - target.y;
  const offsetZ = position.z - target.z;
  const radius = Math.sqrt(
    offsetX * offsetX + offsetY * offsetY + offsetZ * offsetZ,
  );

  if (radius <= CAMERA_BOUNDARY_EPSILON) {
    return position.clone();
  }

  const currentPolarAngle = Math.acos(clampUnit(offsetY / radius));
  const currentAzimuthAngle = Math.atan2(offsetX, offsetZ);
  const nextPolarAngle = clamp(
    currentPolarAngle,
    minPolarAngle,
    Math.min(
      maxPolarAngle,
      getMaxPolarAngleForRadius(radius, target.y),
    ),
  );
  let orbitY = radius * Math.cos(nextPolarAngle);

  if (target.y + orbitY < bounds.minWorldY) {
    orbitY = bounds.minWorldY - target.y;
  }

  const horizontalRadius = Math.sqrt(
    Math.max(0, radius * radius - orbitY * orbitY),
  );
  const nextAzimuthAngle = getNearestAllowedAzimuthAngle(
    currentAzimuthAngle,
    horizontalRadius,
    target,
    bounds,
  );
  let orbitX = horizontalRadius * Math.sin(nextAzimuthAngle);
  let orbitZ = horizontalRadius * Math.cos(nextAzimuthAngle);

  if (target.x + orbitX < bounds.minWorldX) {
    orbitX = bounds.minWorldX - target.x;
  }

  if (target.x + orbitX > bounds.maxWorldX) {
    orbitX = bounds.maxWorldX - target.x;
  }

  if (target.z + orbitZ < bounds.minWorldZ) {
    orbitZ = bounds.minWorldZ - target.z;
  }

  return new THREE.Vector3(
    target.x + orbitX,
    target.y + orbitY,
    target.z + orbitZ,
  );
}

function isCameraOutsideBounds(
  position: THREE.Vector3,
  bounds: CameraBounds,
) {
  return (
    position.y < bounds.minWorldY - CAMERA_BOUNDARY_EPSILON ||
    position.x < bounds.minWorldX - CAMERA_BOUNDARY_EPSILON ||
    position.x > bounds.maxWorldX + CAMERA_BOUNDARY_EPSILON ||
    position.z < bounds.minWorldZ - CAMERA_BOUNDARY_EPSILON
  );
}

function updateControlBoundaryAngles(orbitControls: OrbitControls) {
  const { radius } = getCameraSphericalPosition(orbitControls);
  const maxPolarAngle = getMaxPolarAngleForRadius(
    radius,
    orbitControls.target.y,
  );

  orbitControls.minPolarAngle = CAMERA_MIN_POLAR_ANGLE;
  orbitControls.maxPolarAngle = maxPolarAngle;
  orbitControls.minAzimuthAngle = -Math.PI;
  orbitControls.maxAzimuthAngle = Math.PI;
}

function updateTopCornerControlBoundaryAngles(orbitControls: OrbitControls) {
  const { radius } = getCameraSphericalPosition(orbitControls);
  const maxPolarAngle = Math.max(
    TOP_CORNER_CAMERA_MIN_POLAR_ANGLE,
    Math.min(
      TOP_CORNER_CAMERA_MAX_POLAR_ANGLE,
      getMaxPolarAngleForRadius(radius, orbitControls.target.y),
    ),
  );

  orbitControls.minPolarAngle = TOP_CORNER_CAMERA_MIN_POLAR_ANGLE;
  orbitControls.maxPolarAngle = maxPolarAngle;
  orbitControls.minAzimuthAngle = -Math.PI;
  orbitControls.maxAzimuthAngle = Math.PI;
}

function clampCameraToRoomBounds(
  orbitControls: OrbitControls,
  bounds: CameraBounds,
  minPolarAngle = CAMERA_MIN_POLAR_ANGLE,
  maxPolarAngle = Math.PI,
) {
  const nextPosition = getConstrainedCameraPosition(
    orbitControls.object.position,
    orbitControls.target,
    bounds,
    minPolarAngle,
    maxPolarAngle,
  );

  if (
    nextPosition.distanceToSquared(orbitControls.object.position) <=
    CAMERA_BOUNDARY_EPSILON * CAMERA_BOUNDARY_EPSILON
  ) {
    return;
  }

  orbitControls.object.position.copy(nextPosition);
  orbitControls.object.lookAt(orbitControls.target);
}

function useCeilingRailsVisible(ceilingWorldY: number) {
  const { camera } = useThree();
  const areRailsHidden = useRef(false);
  const [areRailsVisible, setAreRailsVisible] = useState(true);

  useFrame(() => {
    const distanceFromCeiling = ceilingWorldY - camera.position.y;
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

type CameraControlsProps = {
  cameraBounds: CameraBounds;
  cameraDefaultDistanceRatio: number;
  cameraInitialPosition: readonly [number, number, number];
  cameraMaxDistance: number;
  cameraMinDistance: number;
  cameraTarget: readonly [number, number, number];
  cameraZoomResetKey: number;
  isTopCornerViewActive: boolean;
  normalViewFocusWall: WallBedSceneFocusWall;
  topCornerCameraPosition: readonly [number, number, number];
  topCornerCameraTarget: readonly [number, number, number];
};

function CameraControls({
  cameraBounds,
  cameraDefaultDistanceRatio,
  cameraInitialPosition,
  cameraMaxDistance,
  cameraMinDistance,
  cameraTarget,
  cameraZoomResetKey,
  isTopCornerViewActive,
  normalViewFocusWall,
  topCornerCameraPosition,
  topCornerCameraTarget,
}: CameraControlsProps) {
  const { camera, gl } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const cameraDefaultDistanceRatioRef = useRef(cameraDefaultDistanceRatio);
  const cameraZoomResetKeyRef = useRef(cameraZoomResetKey);
  const isTopCornerViewActiveRef = useRef(isTopCornerViewActive);
  const normalViewFocusWallRef = useRef(normalViewFocusWall);
  const transitionProgress = useRef(1);
  const transitionStartPosition = useRef(
    new THREE.Vector3(...cameraInitialPosition),
  );
  const transitionEndPosition = useRef(
    new THREE.Vector3(...cameraInitialPosition),
  );
  const transitionStartTarget = useRef(new THREE.Vector3(...cameraTarget));
  const transitionEndTarget = useRef(new THREE.Vector3(...cameraTarget));
  const currentTarget = useRef(new THREE.Vector3(...cameraTarget));
  const shouldCheckDefaultSnapOnControlsEnd = useRef(false);
  const cameraBoundsRef = useRef(cameraBounds);
  const topCornerCameraMaxDistance = Math.max(
    0.45,
    Math.hypot(
      topCornerCameraPosition[0] - topCornerCameraTarget[0],
      topCornerCameraPosition[1] - topCornerCameraTarget[1],
      topCornerCameraPosition[2] - topCornerCameraTarget[2],
    ),
  );
  const topCornerCameraMinDistance = Math.max(
    0.45,
    topCornerCameraMaxDistance -
      TOP_CORNER_CAMERA_BACK_OFFSET +
      TOP_CORNER_CAMERA_MIN_BACK_OFFSET,
  );
  const initialTopCornerCameraTarget = new THREE.Vector3(
    ...topCornerCameraTarget,
  );
  const topCornerFocusWallRef = useRef<WallBedSceneWall>(
    getFacingWallFromCamera(
      new THREE.Vector3(...cameraInitialPosition),
      new THREE.Vector3(...cameraTarget),
    ),
  );
  const normalViewRef = useRef({
    maxDistance: cameraMaxDistance,
    minDistance: cameraMinDistance,
    position: new THREE.Vector3(...cameraInitialPosition),
    target: new THREE.Vector3(...cameraTarget),
  });
  const topCornerViewRef = useRef({
    maxDistance: topCornerCameraMaxDistance,
    minDistance: topCornerCameraMinDistance,
    position: getTopCornerCameraPositionForWall(
      new THREE.Vector3(...topCornerCameraPosition),
      initialTopCornerCameraTarget,
      topCornerFocusWallRef.current,
    ),
    target: initialTopCornerCameraTarget,
  });

  const startViewTransition = useCallback(
    (
      endPosition: THREE.Vector3,
      endTarget: THREE.Vector3,
    ) => {
      const orbitControls = controls.current;

      transitionStartPosition.current.copy(camera.position);
      transitionStartTarget.current.copy(
        orbitControls?.target ?? currentTarget.current,
      );
      transitionEndPosition.current.copy(endPosition);
      transitionEndTarget.current.copy(endTarget);
      transitionProgress.current = 0;

      if (orbitControls) {
        orbitControls.enabled = false;
      }
    },
    [camera],
  );

  useEffect(() => {
    cameraBoundsRef.current = cameraBounds;
  }, [cameraBounds]);

  useEffect(() => {
    const orbitControls = new OrbitControls(camera, gl.domElement);
    const normalView = normalViewRef.current;

    camera.position.copy(normalView.position);
    currentTarget.current.copy(normalView.target);
    orbitControls.target.copy(normalView.target);
    orbitControls.target0.copy(normalView.target);
    orbitControls.position0.copy(normalView.position);
    orbitControls.zoom0 = camera.zoom;
    orbitControls.enablePan = false;
    orbitControls.enableRotate = true;
    orbitControls.enableZoom = true;
    orbitControls.enableDamping = true;
    orbitControls.dampingFactor = 0.08;
    orbitControls.minDistance = normalView.minDistance;
    orbitControls.maxDistance = normalView.maxDistance;
    updateControlBoundaryAngles(orbitControls);
    clampCameraToRoomBounds(orbitControls, cameraBoundsRef.current);
    orbitControls.update();

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) {
        return;
      }

      if (transitionProgress.current < 1) {
        transitionProgress.current = 1;
        orbitControls.enabled = true;
        orbitControls.update();
      }

      shouldCheckDefaultSnapOnControlsEnd.current =
        !isTopCornerViewActiveRef.current;
    };
    const snapCameraToDefaultIfNearby = () => {
      if (
        !shouldCheckDefaultSnapOnControlsEnd.current ||
        isTopCornerViewActiveRef.current
      ) {
        return;
      }

      shouldCheckDefaultSnapOnControlsEnd.current = false;

      const normalView = normalViewRef.current;
      const defaultCameraDistance = normalView.position.distanceTo(
        normalView.target,
      );
      const snapDistance =
        defaultCameraDistance * CAMERA_DEFAULT_SNAP_DISTANCE_RATIO;

      if (
        camera.position.distanceToSquared(normalView.position) >
        snapDistance * snapDistance
      ) {
        return;
      }

      const wasDampingEnabled = orbitControls.enableDamping;

      orbitControls.enableDamping = false;
      orbitControls.update();
      orbitControls.enableDamping = wasDampingEnabled;

      startViewTransition(
        normalView.position,
        normalView.target,
      );
    };

    gl.domElement.addEventListener("pointerdown", handlePointerDown, {
      capture: true,
    });
    orbitControls.addEventListener("end", snapCameraToDefaultIfNearby);

    controls.current = orbitControls;

    return () => {
      gl.domElement.removeEventListener("pointerdown", handlePointerDown, {
        capture: true,
      });
      orbitControls.removeEventListener("end", snapCameraToDefaultIfNearby);
      orbitControls.dispose();
      controls.current = null;
    };
  }, [
    camera,
    gl,
    startViewTransition,
  ]);

  useEffect(() => {
    const normalView = normalViewRef.current;
    const topCornerView = topCornerViewRef.current;
    const orbitControls = controls.current;
    const nextTopCornerCameraTarget = new THREE.Vector3(
      ...topCornerCameraTarget,
    );
    const nextTopCornerCameraPosition = getTopCornerCameraPositionForWall(
      new THREE.Vector3(...topCornerCameraPosition),
      nextTopCornerCameraTarget,
      topCornerFocusWallRef.current,
    );
    const shouldPreserveDistanceForZoomReset =
      cameraZoomResetKeyRef.current !== cameraZoomResetKey;
    const hasNormalViewFocusChanged =
      normalViewFocusWallRef.current !== normalViewFocusWall;
    const hasCameraDefaultDistanceRatioChanged =
      cameraDefaultDistanceRatioRef.current !== cameraDefaultDistanceRatio;
    const hasTopCornerViewChanged =
      !topCornerView.position.equals(nextTopCornerCameraPosition) ||
      !topCornerView.target.equals(nextTopCornerCameraTarget);

    normalViewFocusWallRef.current = normalViewFocusWall;
    cameraDefaultDistanceRatioRef.current = cameraDefaultDistanceRatio;
    normalView.position.set(...cameraInitialPosition);
    normalView.target.set(...cameraTarget);
    normalView.minDistance = cameraMinDistance;
    normalView.maxDistance = cameraMaxDistance;
    topCornerView.position.copy(nextTopCornerCameraPosition);
    topCornerView.target.copy(nextTopCornerCameraTarget);
    topCornerView.minDistance = topCornerCameraMinDistance;
    topCornerView.maxDistance = topCornerCameraMaxDistance;

    if (!orbitControls) {
      return;
    }

    if (transitionProgress.current < 1) {
      if (
        isTopCornerViewActiveRef.current &&
        hasTopCornerViewChanged
      ) {
        transitionEndPosition.current.copy(topCornerView.position);
        transitionEndTarget.current.copy(topCornerView.target);
      }

      return;
    }

    if (isTopCornerViewActiveRef.current) {
      const currentDistance = camera.position.distanceTo(topCornerView.target);

      orbitControls.minDistance = shouldPreserveDistanceForZoomReset
        ? Math.min(topCornerView.minDistance, currentDistance)
        : topCornerView.minDistance;
      orbitControls.maxDistance = shouldPreserveDistanceForZoomReset
        ? Math.max(topCornerView.maxDistance, currentDistance)
        : topCornerView.maxDistance;
      orbitControls.target.copy(topCornerView.target);
      updateTopCornerControlBoundaryAngles(orbitControls);

      if (hasTopCornerViewChanged) {
        startViewTransition(topCornerView.position, topCornerView.target);
      } else if (isCameraOutsideBounds(camera.position, cameraBounds)) {
        startViewTransition(
          getConstrainedCameraPosition(
            camera.position,
            topCornerView.target,
            cameraBounds,
            TOP_CORNER_CAMERA_MIN_POLAR_ANGLE,
            TOP_CORNER_CAMERA_MAX_POLAR_ANGLE,
          ),
          topCornerView.target,
        );
      }
    } else {
      const currentDistance = camera.position.distanceTo(normalView.target);

      orbitControls.minDistance = shouldPreserveDistanceForZoomReset
        ? Math.min(normalView.minDistance, currentDistance)
        : normalView.minDistance;
      orbitControls.maxDistance = shouldPreserveDistanceForZoomReset
        ? Math.max(normalView.maxDistance, currentDistance)
        : normalView.maxDistance;
      orbitControls.target.copy(normalView.target);
      updateControlBoundaryAngles(orbitControls);

      if (
        hasNormalViewFocusChanged ||
        hasCameraDefaultDistanceRatioChanged
      ) {
        startViewTransition(normalView.position, normalView.target);
      }
    }

    currentTarget.current.copy(orbitControls.target);
    orbitControls.update();
  }, [
    camera,
    cameraBounds,
    cameraDefaultDistanceRatio,
    cameraInitialPosition,
    cameraMaxDistance,
    cameraMinDistance,
    cameraTarget,
    cameraZoomResetKey,
    normalViewFocusWall,
    startViewTransition,
    topCornerCameraMaxDistance,
    topCornerCameraMinDistance,
    topCornerCameraPosition,
    topCornerCameraTarget,
  ]);

  useEffect(() => {
    if (cameraZoomResetKeyRef.current === cameraZoomResetKey) {
      return;
    }

    cameraZoomResetKeyRef.current = cameraZoomResetKey;

    const orbitControls = controls.current;

    if (!orbitControls) {
      return;
    }

    const defaultView = isTopCornerViewActiveRef.current
      ? topCornerViewRef.current
      : normalViewRef.current;
    const defaultDistance = defaultView.position.distanceTo(defaultView.target);
    const isTransitionActive = transitionProgress.current < 1;
    const endTarget = isTransitionActive
      ? transitionEndTarget.current
      : orbitControls.target;
    const endPosition = isTransitionActive
      ? transitionEndPosition.current
      : camera.position;
    const endOffset = endPosition.clone().sub(endTarget);

    if (endOffset.lengthSq() <= CAMERA_BOUNDARY_EPSILON ** 2) {
      endOffset.copy(defaultView.position).sub(defaultView.target);
    }

    if (
      Math.abs(endOffset.length() - defaultDistance) <=
      CAMERA_BOUNDARY_EPSILON
    ) {
      return;
    }

    const zoomResetPosition = endTarget
      .clone()
      .add(endOffset.setLength(defaultDistance));

    if (isTransitionActive) {
      transitionEndPosition.current.copy(zoomResetPosition);
      return;
    }

    startViewTransition(zoomResetPosition, orbitControls.target);
  }, [camera, cameraZoomResetKey, startViewTransition]);

  useEffect(() => {
    const orbitControls = controls.current;
    const wasTopCornerViewActive = isTopCornerViewActiveRef.current;

    isTopCornerViewActiveRef.current = isTopCornerViewActive;
    shouldCheckDefaultSnapOnControlsEnd.current = false;

    if (!orbitControls || wasTopCornerViewActive === isTopCornerViewActive) {
      return;
    }

    if (isTopCornerViewActive) {
      const topCornerView = topCornerViewRef.current;
      const focusWall = getFacingWallFromCamera(
        camera.position,
        orbitControls.target,
      );

      topCornerFocusWallRef.current = focusWall;
      topCornerView.position.copy(
        getTopCornerCameraPositionForWall(
          new THREE.Vector3(...topCornerCameraPosition),
          new THREE.Vector3(...topCornerCameraTarget),
          focusWall,
        ),
      );
      topCornerView.target.set(...topCornerCameraTarget);
      orbitControls.minDistance = topCornerViewRef.current.minDistance;
      orbitControls.maxDistance = topCornerViewRef.current.maxDistance;
      startViewTransition(
        topCornerViewRef.current.position,
        topCornerViewRef.current.target,
      );

      return;
    }

    orbitControls.minDistance = normalViewRef.current.minDistance;
    orbitControls.maxDistance = normalViewRef.current.maxDistance;
    startViewTransition(
      normalViewRef.current.position,
      normalViewRef.current.target,
    );
  }, [
    camera,
    isTopCornerViewActive,
    startViewTransition,
    topCornerCameraPosition,
    topCornerCameraTarget,
  ]);

  useFrame((_, delta) => {
    if (!controls.current) {
      return;
    }

    if (transitionProgress.current < 1) {
      transitionProgress.current = Math.min(
        1,
        transitionProgress.current + delta / CAMERA_RESET_DURATION_SECONDS,
      );

      const easedProgress = easeOutSine(transitionProgress.current);

      controls.current.object.position.lerpVectors(
        transitionStartPosition.current,
        transitionEndPosition.current,
        easedProgress,
      );
      controls.current.target.lerpVectors(
        transitionStartTarget.current,
        transitionEndTarget.current,
        easedProgress,
      );
      currentTarget.current.copy(controls.current.target);
      controls.current.object.lookAt(controls.current.target);

      if (transitionProgress.current >= 1) {
        controls.current.object.position.copy(transitionEndPosition.current);
        controls.current.target.copy(transitionEndTarget.current);
        currentTarget.current.copy(controls.current.target);
        controls.current.object.lookAt(controls.current.target);
        controls.current.enabled = true;
        shouldCheckDefaultSnapOnControlsEnd.current = false;
        controls.current.update();
      }

      return;
    }

    const shouldPreserveDistanceForZoomReset =
      cameraZoomResetKeyRef.current !== cameraZoomResetKey;

    if (isTopCornerViewActive) {
      const currentDistance = controls.current.object.position.distanceTo(
        controls.current.target,
      );

      controls.current.minDistance = shouldPreserveDistanceForZoomReset
        ? Math.min(topCornerCameraMinDistance, currentDistance)
        : topCornerCameraMinDistance;
      controls.current.maxDistance = shouldPreserveDistanceForZoomReset
        ? Math.max(topCornerCameraMaxDistance, currentDistance)
        : topCornerCameraMaxDistance;
      updateTopCornerControlBoundaryAngles(controls.current);
      controls.current.update();
      clampCameraToRoomBounds(
        controls.current,
        cameraBounds,
        TOP_CORNER_CAMERA_MIN_POLAR_ANGLE,
        TOP_CORNER_CAMERA_MAX_POLAR_ANGLE,
      );
      currentTarget.current.copy(controls.current.target);

      return;
    }

    controls.current.target.set(...cameraTarget);
    const currentDistance = controls.current.object.position.distanceTo(
      controls.current.target,
    );

    controls.current.maxDistance = shouldPreserveDistanceForZoomReset
      ? Math.max(cameraMaxDistance, currentDistance)
      : cameraMaxDistance;
    controls.current.minDistance = shouldPreserveDistanceForZoomReset
      ? Math.min(cameraMinDistance, currentDistance)
      : cameraMinDistance;
    currentTarget.current.copy(controls.current.target);
    updateControlBoundaryAngles(controls.current);
    controls.current.update();
    clampCameraToRoomBounds(controls.current, cameraBounds);
  });

  return null;
}

function FloorMaterial({ roomWidth }: { roomWidth: number }) {
  const loadedTexture = useLoader(THREE.TextureLoader, FLOOR_TEXTURE_URL);

  const floorTexture = useMemo(() => {
    const texture = loadedTexture.clone();

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(
      FLOOR_TEXTURE_REPEAT[0] * (roomWidth / ROOM_WIDTH),
      FLOOR_TEXTURE_REPEAT[1],
    );
    texture.center.set(0.5, 0.5);
    texture.rotation = Math.PI / 2;
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    return texture;
  }, [loadedTexture, roomWidth]);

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

function drawWallLabelRoundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(
    x + width,
    y + height,
    x + width - radius,
    y + height,
  );
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}

function useWallLabelTexture(text: string) {
  const labelTexture = useMemo(() => {
    if (typeof document === "undefined") {
      return null;
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    const height = 120;

    if (!context) {
      return null;
    }

    const font = "700 48px Arial, sans-serif";

    context.font = font;

    const width = Math.ceil(context.measureText(text).width + (19 + 13) * 2);

    canvas.width = width;
    canvas.height = height;
    context.clearRect(0, 0, width, height);
    drawWallLabelRoundRect(context, 19, 21, width - 38, height - 42, 28);
    context.fillStyle = "rgba(253, 252, 248, 0.94)";
    context.fill();
    context.lineWidth = 5;
    context.strokeStyle = "#8ca084";
    context.stroke();
    context.fillStyle = "#22352b";
    context.font = font;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, width / 2, height / 2 + 1);

    const nextTexture = new THREE.CanvasTexture(canvas);

    nextTexture.colorSpace = THREE.SRGBColorSpace;
    nextTexture.anisotropy = 4;
    nextTexture.needsUpdate = true;

    return { texture: nextTexture, width };
  }, [text]);

  useEffect(() => () => labelTexture?.texture.dispose(), [labelTexture]);

  return labelTexture;
}

type WallLabelProps = {
  position: readonly [number, number, number];
  text: string;
};

function WallLabel({ position, text }: WallLabelProps) {
  const labelTexture = useWallLabelTexture(text);

  if (!labelTexture) {
    return null;
  }

  return (
    <sprite
      position={position}
      scale={[(0.18 * labelTexture.width) / 120, 0.18, 1]}
      renderOrder={45}
    >
      <spriteMaterial
        map={labelTexture.texture}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </sprite>
  );
}

type RoomSurfacesProps = {
  ceilingWorldY: number;
  roomCenterZ: number;
  roomDepth: number;
  roomFrontZ: number;
  roomHalfWidth: number;
  roomHeight: number;
  roomWidth: number;
  showNames: boolean;
};

function RoomSurfaces({
  ceilingWorldY,
  roomCenterZ,
  roomDepth,
  roomFrontZ,
  roomHalfWidth,
  roomHeight,
  roomWidth,
  showNames,
}: RoomSurfacesProps) {
  const floorRailDepthCenter = FLOOR_RAIL_DEPTH / 2;
  const floorRailHeightCenter = FLOOR_RAIL_HEIGHT / 2;
  const ceilingRailDepthCenter = CEILING_RAIL_DEPTH / 2;
  const ceilingRailHeightCenter = CEILING_RAIL_HEIGHT / 2;
  const labelInset = CEILING_RAIL_DEPTH + scaled(0.035);
  const labelY =
    Math.max(roomHeight - scaled(0.42), roomHeight * 0.72) + scaled(0.14);
  const areCeilingRailsVisible = useCeilingRailsVisible(ceilingWorldY);

  return (
    <group>
      <mesh
        receiveShadow
        position={[0, roomHeight / 2, WALL_SURFACE_Z]}
      >
        <planeGeometry args={[roomWidth, roomHeight]} />
        <PlasterMaterial color={ROOM_COLORS.wall} />
      </mesh>

      <mesh
        receiveShadow
        position={[0, 0, roomCenterZ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[roomWidth, roomDepth]} />
        <FloorMaterial roomWidth={roomWidth} />
      </mesh>

      <mesh
        position={[0, roomHeight, roomCenterZ]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[roomWidth, roomDepth]} />
        <PlasterMaterial color={ROOM_COLORS.ceiling} />
      </mesh>

      <mesh
        receiveShadow
        position={[-roomHalfWidth, roomHeight / 2, roomCenterZ]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <planeGeometry args={[roomDepth, roomHeight]} />
        <PlasterMaterial color={ROOM_COLORS.sideWall} />
      </mesh>

      <mesh
        receiveShadow
        position={[roomHalfWidth, roomHeight / 2, roomCenterZ]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[roomDepth, roomHeight]} />
        <PlasterMaterial color={ROOM_COLORS.sideWall} />
      </mesh>

      <mesh
        receiveShadow
        position={[0, roomHeight / 2, roomFrontZ]}
        rotation={[0, Math.PI, 0]}
      >
        <planeGeometry args={[roomWidth, roomHeight]} />
        <PlasterMaterial color={ROOM_COLORS.frontWall} />
      </mesh>

      <mesh
        receiveShadow
        position={[
          0,
          floorRailHeightCenter,
          WALL_SURFACE_Z + floorRailDepthCenter,
        ]}
      >
        <BeveledBoxGeometry
          args={[
            roomWidth,
            FLOOR_RAIL_HEIGHT,
            FLOOR_RAIL_DEPTH,
          ]}
          radius={Math.min(FLOOR_RAIL_HEIGHT, FLOOR_RAIL_DEPTH) * 0.42}
        />
        <meshStandardMaterial color={ROOM_COLORS.floorRail} roughness={0.9} />
      </mesh>

      <group visible={areCeilingRailsVisible}>
        <mesh
          receiveShadow
          position={[
            0,
            roomHeight - ceilingRailHeightCenter,
            WALL_SURFACE_Z + ceilingRailDepthCenter,
          ]}
        >
          <BeveledBoxGeometry
            args={[
              roomWidth,
              CEILING_RAIL_HEIGHT,
              CEILING_RAIL_DEPTH,
            ]}
            radius={Math.min(CEILING_RAIL_HEIGHT, CEILING_RAIL_DEPTH) * 0.42}
          />
          <meshStandardMaterial color={ROOM_COLORS.ceilingRail} roughness={0.9} />
        </mesh>

        {[-1, 1].map((side) => (
          <mesh
            key={`side-ceiling-seam-${side}`}
            receiveShadow
            position={[
                side * (roomHalfWidth - ceilingRailDepthCenter),
                roomHeight - ceilingRailHeightCenter,
              roomCenterZ,
            ]}
          >
            <BeveledBoxGeometry
              args={[
                  CEILING_RAIL_DEPTH,
                  CEILING_RAIL_HEIGHT,
                roomDepth,
              ]}
                radius={Math.min(CEILING_RAIL_HEIGHT, CEILING_RAIL_DEPTH) * 0.42}
            />
            <meshStandardMaterial color={ROOM_COLORS.ceilingRail} roughness={0.9} />
          </mesh>
        ))}

        <mesh
          receiveShadow
          position={[
            0,
              roomHeight - ceilingRailHeightCenter,
              roomFrontZ - ceilingRailDepthCenter,
          ]}
        >
          <BeveledBoxGeometry
            args={[
              roomWidth,
              CEILING_RAIL_HEIGHT,
              CEILING_RAIL_DEPTH,
            ]}
            radius={Math.min(CEILING_RAIL_HEIGHT, CEILING_RAIL_DEPTH) * 0.42}
          />
          <meshStandardMaterial color={ROOM_COLORS.ceilingRail} roughness={0.9} />
        </mesh>
      </group>

      {[-1, 1].map((side) => (
        <mesh
          key={`side-seam-${side}`}
          receiveShadow
          position={[
            side * (roomHalfWidth - floorRailDepthCenter),
            floorRailHeightCenter,
            roomCenterZ,
          ]}
        >
          <BeveledBoxGeometry
            args={[
              FLOOR_RAIL_DEPTH,
              FLOOR_RAIL_HEIGHT,
              roomDepth,
            ]}
            radius={Math.min(FLOOR_RAIL_HEIGHT, FLOOR_RAIL_DEPTH) * 0.42}
          />
          <meshStandardMaterial color={ROOM_COLORS.floorRail} roughness={0.9} />
        </mesh>
      ))}

      <mesh
        receiveShadow
        position={[
          0,
          floorRailHeightCenter,
          roomFrontZ - floorRailDepthCenter,
        ]}
      >
        <BeveledBoxGeometry
          args={[
            roomWidth,
            FLOOR_RAIL_HEIGHT,
            FLOOR_RAIL_DEPTH,
          ]}
          radius={Math.min(FLOOR_RAIL_HEIGHT, FLOOR_RAIL_DEPTH) * 0.42}
        />
        <meshStandardMaterial color={ROOM_COLORS.floorRail} roughness={0.9} />
      </mesh>

      {showNames ? (
        <>
          <WallLabel
            text="Wall A"
            position={[0, labelY, WALL_SURFACE_Z + labelInset]}
          />
          <WallLabel
            text="Wall B"
            position={[roomHalfWidth - labelInset, labelY, roomCenterZ]}
          />
          <WallLabel
            text="Wall C"
            position={[-roomHalfWidth + labelInset, labelY, roomCenterZ]}
          />
        </>
      ) : null}
    </group>
  );
}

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
      <primitive
        object={depthLightTarget}
        position={depthLightTargetPosition}
      />
      {hasCenteredLights ? (
        <>
          <directionalLight
            castShadow
            color={WALL_LIGHT_DIRECTIONAL_COLOR}
            intensity={WALL_LIGHT_DIRECTIONAL_INTENSITY}
            position={[0, roomHeight + scaled(1.2), roomCenterZ]}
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
            position={[0, roomHeight - scaled(0.08), roomCenterZ]}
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
      <primitive
        object={depthLightTarget}
        position={depthLightTargetPosition}
      />
      {hasCenteredLights ? (
        <>
          <directionalLight
            castShadow
            color={WALL_LIGHT_DIRECTIONAL_COLOR}
            intensity={WALL_LIGHT_DIRECTIONAL_INTENSITY}
            position={[0, roomHeight + scaled(1.2), roomCenterZ]}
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
            position={[0, roomHeight - scaled(0.08), roomCenterZ]}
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

function WallLightRig({
  lightWalls,
  primaryLightWall,
  roomCenterZ,
  roomHalfWidth,
  roomHeight,
}: WallLightRigProps) {
  return (
    <>
      {lightWalls.map((wall) =>
        wall === "wall-a" ? (
          <WallALightRig
            key={wall}
            hasCenteredLights={wall === primaryLightWall}
            roomCenterZ={roomCenterZ}
            roomHalfWidth={roomHalfWidth}
            roomHeight={roomHeight}
          />
        ) : (
          <SideWallLightRig
            key={wall}
            hasCenteredLights={wall === primaryLightWall}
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

type SceneErrorBoundaryState = {
  hasError: boolean;
};

class SceneErrorBoundary extends Component<
  { children: ReactNode },
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { hasError: true };
  }

  private retry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#fbfaf7] px-6 text-center"
          role="alert"
        >
          <p className="font-sans text-sm font-semibold text-[#30483b]">
            The 3D viewer couldn&apos;t load.
          </p>
          <button
            className="rounded-full bg-[#30483b] px-5 py-2 font-sans text-sm font-bold text-[#fdfcf8] transition-colors hover:bg-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fbfaf7]"
            type="button"
            onClick={this.retry}
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export function WallBedScene({
  cameraZoomResetKey = 0,
  children,
  className = "h-screen min-h-[560px] bg-white",
  controls,
  controlsClassName = "inset-x-0 bottom-8 flex justify-center px-6",
  fitBounds,
  isTopCornerViewActive = false,
  occupiedWalls = WALL_BED_SCENE_DEFAULT_OCCUPIED_WALLS,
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
  const normalViewFocusWall = getNormalViewFocusWall(occupiedWalls);
  const roomLayout = useMemo(
    () =>
      createRoomLayout(
        {
          depth: roomDepth,
          height: roomHeight,
          width: roomWidth,
        },
        fitBounds,
        normalViewFocusWall,
      ),
    [
      fitBounds,
      normalViewFocusWall,
      roomDepth,
      roomHeight,
      roomWidth,
    ],
  );
  const cameraBounds = useMemo(
    () => createCameraBounds(roomLayout.roomHalfWidth, occupiedWalls),
    [
      occupiedWalls,
      roomLayout.roomHalfWidth,
    ],
  );
  const cameraDefaultDistanceRatio = isMobileCameraViewport
    ? MOBILE_CAMERA_DEFAULT_DISTANCE_RATIO
    : 1;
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
            cameraDefaultDistanceRatio={cameraDefaultDistanceRatio}
            cameraInitialPosition={cameraInitialPosition}
            cameraMaxDistance={roomLayout.cameraMaxDistance}
            cameraMinDistance={roomLayout.cameraMinDistance}
            cameraTarget={roomLayout.cameraTarget}
            cameraZoomResetKey={cameraZoomResetKey}
            isTopCornerViewActive={isTopCornerViewActive}
            normalViewFocusWall={normalViewFocusWall}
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
            <Suspense fallback={null}>{children}</Suspense>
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
