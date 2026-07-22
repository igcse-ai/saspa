import { useMemo, useState } from "react";
import { WALL_BED_SCENE_LAYOUT, type WallBedRoomDimensions, type WallBedSceneFitBounds } from "../../../WallBedScene";
import { useVerticalWallBedControls } from "../../use-vertical-wall-bed";
import { MOBILE_CANVAS_DEFAULT_HEIGHT_PERCENT, OPEN_BED_CAMERA_VERTICAL_CLEARANCE } from "../domain/constants";
import { getBedAssemblyHeight, getBedDimensions, getBedInterval, getOpenBedForegroundZ, getWallBedZ } from "../domain/geometry";
import { createDefaultBed } from "../domain/model";
import type { WallBedConfig } from "../domain/types";

export function useViewerState(beds: WallBedConfig[]) {
  const { isOpen, open, close } = useVerticalWallBedControls();

  const [cameraZoomResetKey, setCameraZoomResetKey] = useState(0);

  const [areCabinetDoorsOpen, setAreCabinetDoorsOpen] = useState(false);

  const [showMeasurements, setShowMeasurements] = useState(false);

  const [showNames, setShowNames] = useState(true);

  const [isTopCornerViewActive, setIsTopCornerViewActive] = useState(false);

  const [mobileCanvasHeightPercent, setMobileCanvasHeightPercent] = useState(
              MOBILE_CANVAS_DEFAULT_HEIGHT_PERCENT,
            );

  const hasCabinetDoors = useMemo(
              () =>
                beds.some((bed) =>
                  Boolean(
                    bed.standaloneCabinet &&
                      bed.standaloneCabinet.doorStyle !== "none",
                  ) ||
                  bed.cabinets.some((cabinet) => cabinet.doorStyle !== "none"),
                ),
              [beds],
            );

  return {
    areCabinetDoorsOpen,
    cameraZoomResetKey,
    close,
    hasCabinetDoors,
    isOpen,
    isTopCornerViewActive,
    mobileCanvasHeightPercent,
    open,
    setAreCabinetDoorsOpen,
    setCameraZoomResetKey,
    setIsTopCornerViewActive,
    setMobileCanvasHeightPercent,
    setShowMeasurements,
    setShowNames,
    showMeasurements,
    showNames,
  };
}

type ViewerFitBoundsOptions = {
  beds: WallBedConfig[];
  roomDimensions: WallBedRoomDimensions;
};

export function useViewerFitBounds({
  beds,
  roomDimensions: safeRoomDimensions,
}: ViewerFitBoundsOptions) {
  const occupiedWalls = useMemo(
              () => ({
                wallA: beds.some((bed) => bed.wallId === "wall-a"),
                wallB: beds.some((bed) => bed.wallId === "wall-b"),
                wallC: beds.some((bed) => bed.wallId === "wall-c"),
              }),
              [beds],
            );

  const wallBedFitBounds = useMemo<WallBedSceneFitBounds>(() => {
              const fitBeds =
                beds.length > 0 ? beds : [createDefaultBed(1, 0, "single")];
              const usesStandaloneCabinetFraming =
                beds.length > 0 &&
                beds.every((bed) => Boolean(bed.standaloneCabinet));
              const defaultWallBedCameraReference = createDefaultBed(
                0,
                0,
                "single",
              );
              const defaultWallBedReferenceDimensions = getBedDimensions(
                defaultWallBedCameraReference,
              );
              const defaultWallBedReferenceWidth = usesStandaloneCabinetFraming
                ? getBedInterval(defaultWallBedCameraReference).width
                : 0;
              const defaultWallBedReferenceForegroundZ =
                usesStandaloneCabinetFraming
                  ? getOpenBedForegroundZ(
                      defaultWallBedReferenceDimensions,
                      getWallBedZ(defaultWallBedReferenceDimensions),
                    )
                  : WALL_BED_SCENE_LAYOUT.wallSurfaceZ;
              const defaultWallBedReferenceMaxY = usesStandaloneCabinetFraming
                ? WALL_BED_SCENE_LAYOUT.contentYOffset +
                  getBedAssemblyHeight(defaultWallBedCameraReference)
                : Number.NEGATIVE_INFINITY;
              const hasSideWallBeds = fitBeds.some((bed) => bed.wallId !== "wall-a");
              const occupiedWallCount = [
                occupiedWalls.wallA,
                occupiedWalls.wallB,
                occupiedWalls.wallC,
              ].filter(Boolean).length;
              const hasOnlySideWallBeds =
                occupiedWallCount === 1 &&
                (occupiedWalls.wallB || occupiedWalls.wallC);
              const wallAFitBeds = fitBeds.filter((bed) => bed.wallId === "wall-a");
              const visualIntervals = wallAFitBeds.map((bed) => {
                const interval = getBedInterval(bed);

                return {
                  left: interval.left,
                  right: interval.right,
                };
              });
              const wallAVisualWidth =
                visualIntervals.length > 0
                  ? Math.max(...visualIntervals.map((interval) => interval.right)) -
                    Math.min(...visualIntervals.map((interval) => interval.left))
                  : 0;
              const width = hasOnlySideWallBeds
                ? safeRoomDimensions.depth
                : hasSideWallBeds
                  ? Math.max(
                      safeRoomDimensions.width,
                      safeRoomDimensions.depth,
                      wallAVisualWidth,
                    )
                  : Math.max(
                      wallAVisualWidth,
                      defaultWallBedReferenceWidth,
                    );
              const wallAForegroundZ =
                Math.max(
                  wallAFitBeds.length > 0
                    ? Math.max(...wallAFitBeds.map((bed) => {
                        const dimensions = getBedDimensions(bed);

                        return getOpenBedForegroundZ(
                          dimensions,
                          getWallBedZ(dimensions),
                        );
                      }))
                    : WALL_BED_SCENE_LAYOUT.wallSurfaceZ,
                  defaultWallBedReferenceForegroundZ,
                );
              const foregroundZ = Math.max(
                wallAForegroundZ,
                hasSideWallBeds
                  ? WALL_BED_SCENE_LAYOUT.wallSurfaceZ + safeRoomDimensions.depth
                  : WALL_BED_SCENE_LAYOUT.wallSurfaceZ,
              );
              const maxY = Math.max(
                ...fitBeds.map(
                  (bed) =>
                    WALL_BED_SCENE_LAYOUT.contentYOffset +
                    getBedAssemblyHeight(bed),
                ),
                defaultWallBedReferenceMaxY,
              );

              return {
                foregroundZ,
                maxY,
                minY:
                  WALL_BED_SCENE_LAYOUT.floorWorldY -
                  OPEN_BED_CAMERA_VERTICAL_CLEARANCE,
                width,
              };
            }, [
              beds,
              occupiedWalls.wallA,
              occupiedWalls.wallB,
              occupiedWalls.wallC,
              safeRoomDimensions.depth,
              safeRoomDimensions.width,
            ]);

  return { occupiedWalls, wallBedFitBounds };
}

