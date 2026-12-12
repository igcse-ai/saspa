import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  clampUnit,
  easeOutSine,
  getConstrainedCameraPosition,
  getFacingWallFromCamera,
  getMaxPolarAngleForRadius,
  getTopCornerCameraPositionForWall,
  isCameraOutsideBounds,
} from "./camera-math";
import {
  CAMERA_BOUNDARY_EPSILON,
  CAMERA_DEFAULT_SNAP_DISTANCE_RATIO,
  CAMERA_MIN_POLAR_ANGLE,
  CAMERA_RESET_DURATION_SECONDS,
  MOBILE_CAMERA_MEDIA_QUERY,
  TOP_CORNER_CAMERA_BACK_OFFSET,
  TOP_CORNER_CAMERA_MAX_POLAR_ANGLE,
  TOP_CORNER_CAMERA_MIN_BACK_OFFSET,
  TOP_CORNER_CAMERA_MIN_POLAR_ANGLE,
  type CameraBounds,
  type WallBedSceneWall,
} from "./scene-config";

export function useIsMobileCameraViewport() {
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

function isCameraAtDefaultView(
  position: THREE.Vector3,
  target: THREE.Vector3,
  defaultPosition: THREE.Vector3,
  defaultTarget: THREE.Vector3,
) {
  const epsilonSquared = CAMERA_BOUNDARY_EPSILON ** 2;

  return (
    position.distanceToSquared(defaultPosition) <= epsilonSquared &&
    target.distanceToSquared(defaultTarget) <= epsilonSquared
  );
}

type CameraControlsProps = {
  cameraBounds: CameraBounds;
  cameraInitialPosition: readonly [number, number, number];
  cameraMaxDistance: number;
  cameraMinDistance: number;
  cameraTarget: readonly [number, number, number];
  cameraZoomResetKey: number;
  cameraZoom?: number;
  isTopCornerViewActive: boolean;
  topCornerCameraPosition: readonly [number, number, number];
  topCornerCameraTarget: readonly [number, number, number];
};

export function CameraControls({
  cameraBounds,
  cameraInitialPosition,
  cameraMaxDistance,
  cameraMinDistance,
  cameraTarget,
  cameraZoomResetKey,
  cameraZoom = 1,
  isTopCornerViewActive,
  topCornerCameraPosition,
  topCornerCameraTarget,
}: CameraControlsProps) {
  const { camera, gl, invalidate } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const cameraZoomResetKeyRef = useRef(cameraZoomResetKey);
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
  const initialTopCornerFocusWall = getFacingWallFromCamera(
    new THREE.Vector3(...cameraInitialPosition),
    new THREE.Vector3(...cameraTarget),
  );
  const topCornerFocusWallRef = useRef<WallBedSceneWall>(
    initialTopCornerFocusWall,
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
      initialTopCornerFocusWall,
    ),
    target: initialTopCornerCameraTarget,
  });

  const startViewTransition = useCallback(
    (endPosition: THREE.Vector3, endTarget: THREE.Vector3) => {
      const orbitControls = controls.current;

      transitionStartPosition.current.copy(camera.position);
      transitionStartTarget.current.copy(
        orbitControls?.target ?? currentTarget.current,
      );
      transitionEndPosition.current.copy(endPosition);
      transitionEndTarget.current.copy(endTarget);
      transitionProgress.current = 0;
      invalidate();

      if (orbitControls) {
        orbitControls.enabled = false;
      }
    },
    [camera, invalidate],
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

      startViewTransition(normalView.position, normalView.target);
    };

    gl.domElement.addEventListener("pointerdown", handlePointerDown, {
      capture: true,
    });
    const requestFrame = () => invalidate();
    orbitControls.addEventListener("change", requestFrame);
    orbitControls.addEventListener("end", snapCameraToDefaultIfNearby);

    controls.current = orbitControls;

    return () => {
      gl.domElement.removeEventListener("pointerdown", handlePointerDown, {
        capture: true,
      });
      orbitControls.removeEventListener("change", requestFrame);
      orbitControls.removeEventListener("end", snapCameraToDefaultIfNearby);
      orbitControls.dispose();
      controls.current = null;
    };
  }, [camera, gl, invalidate, startViewTransition]);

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
    const nextNormalViewPosition = new THREE.Vector3(
      ...cameraInitialPosition,
    );
    const nextNormalViewTarget = new THREE.Vector3(...cameraTarget);
    const shouldPreserveDistanceForZoomReset =
      cameraZoomResetKeyRef.current !== cameraZoomResetKey;
    const hasNormalViewChanged =
      !normalView.position.equals(nextNormalViewPosition) ||
      !normalView.target.equals(nextNormalViewTarget);
    const hasTopCornerViewChanged =
      !topCornerView.position.equals(nextTopCornerCameraPosition) ||
      !topCornerView.target.equals(nextTopCornerCameraTarget);
    const isTransitionActive = transitionProgress.current < 1;
    const currentViewPosition = isTransitionActive
      ? transitionEndPosition.current
      : camera.position;
    const currentViewTarget = isTransitionActive
      ? transitionEndTarget.current
      : orbitControls?.target;
    const currentDefaultView = isTopCornerViewActiveRef.current
      ? topCornerView
      : normalView;
    const isInDefaultView =
      currentViewTarget !== undefined &&
      isCameraAtDefaultView(
        currentViewPosition,
        currentViewTarget,
        currentDefaultView.position,
        currentDefaultView.target,
      );

    normalView.position.copy(nextNormalViewPosition);
    normalView.target.copy(nextNormalViewTarget);
    normalView.minDistance = cameraMinDistance;
    normalView.maxDistance = cameraMaxDistance;
    topCornerView.position.copy(nextTopCornerCameraPosition);
    topCornerView.target.copy(nextTopCornerCameraTarget);
    topCornerView.minDistance = topCornerCameraMinDistance;
    topCornerView.maxDistance = topCornerCameraMaxDistance;

    if (!orbitControls) {
      return;
    }

    if (isTransitionActive) {
      if (
        isInDefaultView &&
        isTopCornerViewActiveRef.current &&
        hasTopCornerViewChanged
      ) {
        transitionEndPosition.current.copy(topCornerView.position);
        transitionEndTarget.current.copy(topCornerView.target);
      } else if (
        isInDefaultView &&
        !isTopCornerViewActiveRef.current &&
        hasNormalViewChanged
      ) {
        transitionEndPosition.current.copy(normalView.position);
        transitionEndTarget.current.copy(normalView.target);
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

      if (hasTopCornerViewChanged && isInDefaultView) {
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

      if (hasNormalViewChanged && isInDefaultView) {
        startViewTransition(normalView.position, normalView.target);
      }
    }

    currentTarget.current.copy(orbitControls.target);
    orbitControls.update();
  }, [
    camera,
    cameraBounds,
    cameraInitialPosition,
    cameraMaxDistance,
    cameraMinDistance,
    cameraTarget,
    cameraZoomResetKey,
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

    if (
      !isCameraAtDefaultView(
        endPosition,
        endTarget,
        defaultView.position,
        defaultView.target,
      )
    ) {
      return;
    }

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

  useEffect(() => invalidate(), [cameraZoom, invalidate]);

  useFrame(({ camera: frameCamera }, delta) => {
    // This is a small adjustment to the current view, independent of canvas size.
    if (frameCamera.zoom !== cameraZoom) {
      frameCamera.zoom = cameraZoom;
      frameCamera.updateProjectionMatrix();
    }

    if (!controls.current) {
      return;
    }

    if (transitionProgress.current < 1) {
      // The first frame after an idle period includes the entire pause.
      const step = transitionProgress.current === 0 ? Math.min(delta, 1 / 60) : delta;
      transitionProgress.current = Math.min(
        1,
        transitionProgress.current + step / CAMERA_RESET_DURATION_SECONDS,
      );
      invalidate();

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
