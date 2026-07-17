import * as THREE from "three";
import {
  CAMERA_BOUNDARY_EPSILON,
  CAMERA_DEFAULT_WALL_DISTANCE,
  CAMERA_HORIZONTAL_FOV,
  CAMERA_MIN_DISTANCE,
  CAMERA_MIN_DISTANCE_RATIO,
  CAMERA_MIN_WORLD_Y,
  CAMERA_MIN_WORLD_Z,
  CAMERA_TARGET,
  CAMERA_TARGET_TO_WALL_DISTANCE,
  CAMERA_TARGET_WALL_HEIGHT_RATIO,
  CAMERA_VERTICAL_FOV,
  CAMERA_WALL_CLEARANCE,
  CAMERA_WALL_FIT_PADDING,
  FLOOR_WORLD_Y,
  SCENE_CONTENT_SCALE,
  SCENE_CONTENT_Y_OFFSET,
  TOP_CORNER_CAMERA_BACK_OFFSET,
  TOP_CORNER_CAMERA_CLEARANCE,
  TOP_CORNER_CAMERA_MIN_BACK_OFFSET,
  TOP_EDGE_CENTER_CAMERA_BACK_SHIFT,
  WALL_SURFACE_Z,
  type CameraBounds,
  type WallBedRoomDimensions,
  type WallBedSceneFitBounds,
  type WallBedSceneFocusWall,
  type WallBedSceneOccupiedWalls,
  type WallBedSceneWall,
} from "./scene-config";

export function clampUnit(value: number) {
  return Math.min(1, Math.max(-1, value));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function easeOutSine(value: number) {
  return Math.sin((value * Math.PI) / 2);
}

function getOccupiedWallCount(occupiedWalls: WallBedSceneOccupiedWalls) {
  return [occupiedWalls.wallA, occupiedWalls.wallB, occupiedWalls.wallC]
    .filter(Boolean).length;
}

export function getNormalViewFocusWall(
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

export function getCameraPositionAtDistanceRatio(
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

export function getFacingWallFromCamera(
  cameraPosition: THREE.Vector3,
  cameraTarget: THREE.Vector3,
): WallBedSceneWall {
  const viewDirection = cameraTarget.clone().sub(cameraPosition);

  if (Math.abs(viewDirection.x) > Math.abs(viewDirection.z)) {
    return viewDirection.x > 0 ? "wall-b" : "wall-c";
  }

  return "wall-a";
}

export function getTopCornerCameraPositionForWall(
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

export function createRoomLayout(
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
    ...getNormalCameraPosition(focusWall, cameraTarget, cameraMaxDistance),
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

export function getMaxPolarAngleForRadius(radius: number, targetY: number) {
  const floorRatio = (CAMERA_MIN_WORLD_Y - targetY) / radius;

  return Math.acos(clampUnit(floorRatio));
}

function normalizeAngle(value: number) {
  const fullTurn = Math.PI * 2;
  const normalized = ((value + Math.PI) % fullTurn + fullTurn) % fullTurn;

  return normalized - Math.PI;
}

function getAngleDistance(firstAngle: number, secondAngle: number) {
  return Math.abs(normalizeAngle(firstAngle - secondAngle));
}

export function createCameraBounds(
  roomHalfWidth: number,
  occupiedWalls: WallBedSceneOccupiedWalls,
): CameraBounds {
  const hasOpposingSideWallBeds =
    occupiedWalls.wallB && occupiedWalls.wallC;

  return {
    maxWorldX:
      occupiedWalls.wallB && !hasOpposingSideWallBeds
        ? roomHalfWidth - CAMERA_WALL_CLEARANCE
        : Number.POSITIVE_INFINITY,
    minWorldX:
      occupiedWalls.wallC && !hasOpposingSideWallBeds
        ? -roomHalfWidth + CAMERA_WALL_CLEARANCE
        : Number.NEGATIVE_INFINITY,
    minWorldY: CAMERA_MIN_WORLD_Y,
    minWorldZ:
      occupiedWalls.wallA && !hasOpposingSideWallBeds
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

export function getNearestAllowedAzimuthAngle(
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

export function getConstrainedCameraPosition(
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
    Math.min(maxPolarAngle, getMaxPolarAngleForRadius(radius, target.y)),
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

export function isCameraOutsideBounds(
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
