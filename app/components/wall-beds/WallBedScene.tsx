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
  fitBounds?: WallBedSceneFitBounds;
  isTopCornerViewActive?: boolean;
  roomDimensions?: WallBedRoomDimensions;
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

const DEFAULT_ROOM_WIDTH_METERS = 4;
const DEFAULT_ROOM_HEIGHT_METERS = 2.7;
const DEFAULT_ROOM_DEPTH_METERS = 4;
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
const CAMERA_MIN_DISTANCE = 3.2;
const CAMERA_MAX_DISTANCE = 4.75;
const CAMERA_RESET_DURATION_SECONDS = 0.76;
const CAMERA_FLOOR_CLEARANCE = 0.14;
const CAMERA_WALL_CLEARANCE = 0;
const TOP_CORNER_CAMERA_CLEARANCE = 0.18;
const TOP_CORNER_CAMERA_BACK_OFFSET = scaled(6.6);
const TOP_CORNER_CAMERA_MIN_BACK_OFFSET = scaled(2.5);
const TOP_CORNER_CAMERA_MIN_POLAR_ANGLE = Math.PI * 0.18;
const TOP_CORNER_CAMERA_MAX_POLAR_ANGLE = Math.PI * 0.92;
const ROOM_SEAM_BEVEL_SIZE = scaled(0.07);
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

export const WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS = {
  width: DEFAULT_ROOM_WIDTH_METERS,
  depth: DEFAULT_ROOM_DEPTH_METERS,
  height: DEFAULT_ROOM_HEIGHT_METERS,
} satisfies WallBedRoomDimensions;

export const WALL_BED_SCENE_LAYOUT = {
  contentScale: SCENE_CONTENT_SCALE,
  contentYOffset: SCENE_CONTENT_Y_OFFSET,
  floorWorldY: FLOOR_WORLD_Y,
  wallRenderScale: 1,
  wallSurfaceZ: WALL_SURFACE_Z,
} as const;

function createRoomLayout(
  roomDimensions: WallBedRoomDimensions,
  fitBounds?: WallBedSceneFitBounds,
) {
  const roomWidth = Math.max(0.1, roomDimensions.width);
  const roomHeight = Math.max(0.1, roomDimensions.height);
  const roomDepth = Math.max(0.1, roomDimensions.depth);
  const roomCenterZ = WALL_SURFACE_Z + roomDepth / 2;
  const roomFrontZ = WALL_SURFACE_Z + roomDepth;
  const cameraTarget = [
    CAMERA_TARGET[0],
    FLOOR_WORLD_Y + roomHeight * CAMERA_TARGET_WALL_HEIGHT_RATIO,
    CAMERA_TARGET[2],
  ] as const;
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
      CAMERA_TARGET[2] +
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
    CAMERA_TARGET[0],
    cameraTarget[1],
    cameraTarget[2] + cameraMaxDistance,
  ] as const;
  const topCornerCameraAnchor = new THREE.Vector3(
    -roomWidth / 2 + TOP_CORNER_CAMERA_CLEARANCE,
    SCENE_CONTENT_Y_OFFSET +
      roomHeight * SCENE_CONTENT_SCALE -
      TOP_CORNER_CAMERA_CLEARANCE,
    roomFrontZ - TOP_CORNER_CAMERA_CLEARANCE,
  );
  const topCornerCameraTarget = [
    0,
    FLOOR_WORLD_Y + roomHeight * 0.45,
    roomCenterZ,
  ] as const;
  const topCornerCameraPosition = topCornerCameraAnchor
    .clone()
    .sub(new THREE.Vector3(...topCornerCameraTarget))
    .normalize()
    .multiplyScalar(TOP_CORNER_CAMERA_BACK_OFFSET)
    .add(topCornerCameraAnchor);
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

function getAzimuthLimitForRadius(
  radius: number,
  polarAngle: number,
  targetZ: number,
) {
  const orbitRadiusAtFloor = radius * Math.sin(polarAngle);

  if (orbitRadiusAtFloor <= CAMERA_BOUNDARY_EPSILON) {
    return Math.PI;
  }

  const wallRatio =
    (CAMERA_MIN_WORLD_Z - targetZ) / orbitRadiusAtFloor;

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
  const maxPolarAngle = getMaxPolarAngleForRadius(
    radius,
    orbitControls.target.y,
  );
  const azimuthLimit = getAzimuthLimitForRadius(
    radius,
    maxPolarAngle,
    orbitControls.target.z,
  );

  orbitControls.minPolarAngle = CAMERA_MIN_POLAR_ANGLE;
  orbitControls.maxPolarAngle = maxPolarAngle;
  orbitControls.minAzimuthAngle = -azimuthLimit;
  orbitControls.maxAzimuthAngle = azimuthLimit;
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
  const azimuthLimit = getAzimuthLimitForRadius(
    radius,
    maxPolarAngle,
    orbitControls.target.z,
  );

  orbitControls.minPolarAngle = TOP_CORNER_CAMERA_MIN_POLAR_ANGLE;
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

  const maxPolarAngle = getMaxPolarAngleForRadius(
    radius,
    orbitControls.target.y,
  );
  const nextPolarAngle = clamp(
    polarAngle,
    CAMERA_MIN_POLAR_ANGLE,
    maxPolarAngle,
  );
  const azimuthLimit = getAzimuthLimitForRadius(
    radius,
    nextPolarAngle,
    orbitControls.target.z,
  );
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
  cameraInitialPosition: readonly [number, number, number];
  cameraMaxDistance: number;
  cameraMinDistance: number;
  cameraTarget: readonly [number, number, number];
  isTopCornerViewActive: boolean;
  topCornerCameraPosition: readonly [number, number, number];
  topCornerCameraTarget: readonly [number, number, number];
};

function CameraControls({
  cameraInitialPosition,
  cameraMaxDistance,
  cameraMinDistance,
  cameraTarget,
  isTopCornerViewActive,
  topCornerCameraPosition,
  topCornerCameraTarget,
}: CameraControlsProps) {
  const { camera, gl } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const isTopCornerViewActiveRef = useRef(isTopCornerViewActive);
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
  const shouldResetOnControlsEnd = useRef(false);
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
  const normalViewRef = useRef({
    maxDistance: cameraMaxDistance,
    minDistance: cameraMinDistance,
    position: new THREE.Vector3(...cameraInitialPosition),
    target: new THREE.Vector3(...cameraTarget),
  });
  const topCornerViewRef = useRef({
    maxDistance: topCornerCameraMaxDistance,
    minDistance: topCornerCameraMinDistance,
    position: new THREE.Vector3(...topCornerCameraPosition),
    target: new THREE.Vector3(...topCornerCameraTarget),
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

      shouldResetOnControlsEnd.current = !isTopCornerViewActiveRef.current;
    };
    const startCameraReset = () => {
      if (
        !shouldResetOnControlsEnd.current ||
        isTopCornerViewActiveRef.current
      ) {
        return;
      }

      shouldResetOnControlsEnd.current = false;

      const wasDampingEnabled = orbitControls.enableDamping;

      orbitControls.enableDamping = false;
      orbitControls.update();
      orbitControls.enableDamping = wasDampingEnabled;
      startViewTransition(
        normalViewRef.current.position,
        normalViewRef.current.target,
      );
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
  }, [
    camera,
    gl,
    startViewTransition,
  ]);

  useEffect(() => {
    const normalView = normalViewRef.current;
    const topCornerView = topCornerViewRef.current;
    const orbitControls = controls.current;

    normalView.position.set(...cameraInitialPosition);
    normalView.target.set(...cameraTarget);
    normalView.minDistance = cameraMinDistance;
    normalView.maxDistance = cameraMaxDistance;
    topCornerView.position.set(...topCornerCameraPosition);
    topCornerView.target.set(...topCornerCameraTarget);
    topCornerView.minDistance = topCornerCameraMinDistance;
    topCornerView.maxDistance = topCornerCameraMaxDistance;

    if (!orbitControls || transitionProgress.current < 1) {
      return;
    }

    if (isTopCornerViewActiveRef.current) {
      orbitControls.minDistance = topCornerView.minDistance;
      orbitControls.maxDistance = topCornerView.maxDistance;
      orbitControls.target.copy(topCornerView.target);
      updateTopCornerControlBoundaryAngles(orbitControls);
    } else {
      orbitControls.minDistance = normalView.minDistance;
      orbitControls.maxDistance = normalView.maxDistance;
      orbitControls.target.copy(normalView.target);
      updateControlBoundaryAngles(orbitControls);
    }

    currentTarget.current.copy(orbitControls.target);
    orbitControls.update();
  }, [
    cameraInitialPosition,
    cameraMaxDistance,
    cameraMinDistance,
    cameraTarget,
    topCornerCameraMaxDistance,
    topCornerCameraMinDistance,
    topCornerCameraPosition,
    topCornerCameraTarget,
  ]);

  useEffect(() => {
    const orbitControls = controls.current;
    const wasTopCornerViewActive = isTopCornerViewActiveRef.current;

    isTopCornerViewActiveRef.current = isTopCornerViewActive;
    shouldResetOnControlsEnd.current = false;

    if (!orbitControls || wasTopCornerViewActive === isTopCornerViewActive) {
      return;
    }

    if (isTopCornerViewActive) {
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
  }, [isTopCornerViewActive, startViewTransition]);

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
        shouldResetOnControlsEnd.current = false;
        controls.current.update();
      }

      return;
    }

    if (isTopCornerViewActive) {
      controls.current.minDistance = topCornerCameraMinDistance;
      controls.current.maxDistance = topCornerCameraMaxDistance;
      updateTopCornerControlBoundaryAngles(controls.current);
      controls.current.update();
      clampCameraToRoomBounds(controls.current);
      currentTarget.current.copy(controls.current.target);

      return;
    }

    controls.current.maxDistance = cameraMaxDistance;
    controls.current.minDistance = cameraMinDistance;
    controls.current.target.set(...cameraTarget);
    currentTarget.current.copy(controls.current.target);
    updateControlBoundaryAngles(controls.current);
    controls.current.update();
    clampCameraToRoomBounds(controls.current);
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

type RoomSurfacesProps = {
  ceilingWorldY: number;
  roomCenterZ: number;
  roomDepth: number;
  roomFrontZ: number;
  roomHalfWidth: number;
  roomHeight: number;
  roomWidth: number;
};

function RoomSurfaces({
  ceilingWorldY,
  roomCenterZ,
  roomDepth,
  roomFrontZ,
  roomHalfWidth,
  roomHeight,
  roomWidth,
}: RoomSurfacesProps) {
  const seamBevelCenter = ROOM_SEAM_BEVEL_SIZE / 2;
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
          seamBevelCenter,
          WALL_SURFACE_Z + seamBevelCenter,
        ]}
      >
        <BeveledBoxGeometry
          args={[
            roomWidth,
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
            roomHeight - seamBevelCenter,
            WALL_SURFACE_Z + seamBevelCenter,
          ]}
        >
          <BeveledBoxGeometry
            args={[
              roomWidth,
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
              side * (roomHalfWidth - seamBevelCenter),
              roomHeight - seamBevelCenter,
              roomCenterZ,
            ]}
          >
            <BeveledBoxGeometry
              args={[
                ROOM_SEAM_BEVEL_SIZE,
                ROOM_SEAM_BEVEL_SIZE,
                roomDepth,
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
            roomHeight - seamBevelCenter,
            roomFrontZ - seamBevelCenter,
          ]}
        >
          <BeveledBoxGeometry
            args={[
              roomWidth,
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
            side * (roomHalfWidth - seamBevelCenter),
            seamBevelCenter,
            roomCenterZ,
          ]}
        >
          <BeveledBoxGeometry
            args={[
              ROOM_SEAM_BEVEL_SIZE,
              ROOM_SEAM_BEVEL_SIZE,
              roomDepth,
            ]}
            radius={ROOM_SEAM_BEVEL_SIZE * 0.42}
          />
          <meshStandardMaterial color={ROOM_COLORS.floorRail} roughness={0.9} />
        </mesh>
      ))}

      <mesh
        receiveShadow
        position={[0, seamBevelCenter, roomFrontZ - seamBevelCenter]}
      >
        <BeveledBoxGeometry
          args={[
            roomWidth,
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
  fitBounds,
  isTopCornerViewActive = false,
  roomDimensions = WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
}: WallBedSceneProps) {
  const [canvasReady, setCanvasReady] = useState(false);
  const [sceneContentReady, setSceneContentReady] = useState(false);
  const isSceneReady = canvasReady && sceneContentReady;
  const {
    depth: roomDepth,
    height: roomHeight,
    width: roomWidth,
  } = roomDimensions;
  const roomLayout = useMemo(
    () =>
      createRoomLayout(
        {
          depth: roomDepth,
          height: roomHeight,
          width: roomWidth,
        },
        fitBounds,
      ),
    [fitBounds, roomDepth, roomHeight, roomWidth],
  );
  const markSceneContentReady = useCallback(() => {
    setSceneContentReady(true);
  }, []);

  return (
    <section
      className={`relative w-full overflow-hidden [container-type:inline-size] ${className}`}
    >
      {!isSceneReady && <SceneLoadingOverlay />}

      <Canvas
        camera={{
          position: roomLayout.cameraInitialPosition,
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
          cameraInitialPosition={roomLayout.cameraInitialPosition}
          cameraMaxDistance={roomLayout.cameraMaxDistance}
          cameraMinDistance={roomLayout.cameraMinDistance}
          cameraTarget={roomLayout.cameraTarget}
          isTopCornerViewActive={isTopCornerViewActive}
          topCornerCameraPosition={roomLayout.topCornerCameraPosition}
          topCornerCameraTarget={roomLayout.topCornerCameraTarget}
        />
        <ambientLight color="#fff8ef" intensity={1.65} />
        <directionalLight
          castShadow
          color="#fff4e6"
          intensity={0.35}
          position={[
            0,
            roomLayout.roomHeight + scaled(1.2),
            roomLayout.roomCenterZ,
          ]}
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
          position={[
            0,
            roomLayout.roomHeight - scaled(0.08),
            roomLayout.roomCenterZ,
          ]}
          target-position={[0, 0.95, 0.75]}
          shadow-normalBias={0.025}
          shadow-radius={10}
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
            />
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
