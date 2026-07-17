import { createInitialBuildSceneState } from "../domain/scene-state";
import { findNextBedPlacement } from "../domain/transitions";
import { type ConfigurationMode, type WallBedConfig } from "../domain/types";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParameterDragScroll } from "./useParameterDragScroll";
import { useSceneUrlSync } from "./useSceneUrlSync";
import { useShowcaseAssetLoading, useShowcaseAssetState } from "./useShowcaseAssets";
import { useRoomDimensions } from "./useRoomDimensions";
import { useOffsetInputActions, useOffsetInputState } from "./useOffsetInputs";
import { useBedActions } from "./useBedActions";
import { useCabinetActions } from "./useCabinetActions";
import { useViewerFitBounds, useViewerState } from "./useViewerState";

export function useShowcaseController(initialSceneCode?: string) {
  const [initialScene] = useState(() =>
              createInitialBuildSceneState(initialSceneCode),
            );

  const {
            endParameterDragScroll,
            isParameterDragScrolling,
            moveParameterDragScroll,
            parameterPanelRef,
            startParameterDragScroll,
          } = useParameterDragScroll();

  const [beds, setBeds] = useState<WallBedConfig[]>(initialScene.beds);
  const [isFirstFurnitureReady, setIsFirstFurnitureReady] = useState(false);
  const markFirstFurnitureReady = useCallback(() => {
    setIsFirstFurnitureReady(true);
  }, []);

  const {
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
  } = useViewerState(beds);

  const [configurationMode, setConfigurationMode] =
              useState<ConfigurationMode>(initialScene.configurationMode);

  const {
            bedTextures,
            selectedBedTextureId,
            selectedBedTextureUrl,
            setBedTextures,
            setWallBedThumbnails,
            updateBedTexture,
            wallBedThumbnails,
          } = useShowcaseAssetState(initialScene.textureId);

  const {
        offsetInputErrors,
        offsetInputValues,
        setOffsetInputErrors,
        setOffsetInputValues,
      } = useOffsetInputState();

  const {
          commitRoomDimensionInput,
          roomDimensionInputs,
          roomDimensionValidation,
          roomDimensions,
          safeRoomDimensions,
          updateRoomDimensionInput,
        } = useRoomDimensions({
          beds,
          initialRoomDimensions: initialScene.roomDimensions,
          setBeds,
          setOffsetInputErrors,
          setOffsetInputValues,
        });

  useSceneUrlSync({
            beds,
            configurationMode,
            enabled: beds.length === 0 || isFirstFurnitureReady,
            roomDimensions,
            selectedBedTextureId,
          });

  useEffect(() => {
    if (beds.length === 0) {
      setIsFirstFurnitureReady(false);
    }
  }, [beds.length]);

  useEffect(() => {
              if (!hasCabinetDoors) {
                setAreCabinetDoorsOpen(false);
              }
            }, [hasCabinetDoors, setAreCabinetDoorsOpen]);

  useShowcaseAssetLoading({
    selectedBedTextureUrl,
    setBedTextures,
    setWallBedThumbnails,
  });

  const nextBedPlacement = useMemo(
              () => findNextBedPlacement(beds, safeRoomDimensions),
              [beds, safeRoomDimensions],
            );

  const { occupiedWalls, wallBedFitBounds } = useViewerFitBounds({
    beds,
    roomDimensions: safeRoomDimensions,
  });

  const {
      addBed,
      removeBed,
      updateBedType,
      updateBedWall,
      updateSimpleBedSize,
    } = useBedActions({
      beds,
      configurationMode,
      roomDimensions: safeRoomDimensions,
      setBeds,
      setCameraZoomResetKey,
      setConfigurationMode,
      setOffsetInputErrors,
      setOffsetInputValues,
    });

  const {
        commitOffsetInput,
        getOffsetError,
        getOffsetInputValue,
        stepOffsetInput,
        updateOffsetInput,
      } = useOffsetInputActions({
        beds,
        offsetInputErrors,
        offsetInputValues,
        roomDimensions: safeRoomDimensions,
        setBeds,
        setOffsetInputErrors,
        setOffsetInputValues,
      });

  const {
      addCabinet,
      addStandaloneCabinet,
      removeCabinet,
      swapCabinet,
      swapOverbed,
      updateCabinetDoorStyle,
      updateCabinetHeight,
      updateCabinetPlacement,
      updateCabinetWidth,
      updateStandaloneCabinetDoorStyle,
      updateStandaloneCabinetHeight,
      updateStandaloneCabinetType,
      updateStandaloneCabinetWidth,
    } = useCabinetActions({
      beds,
      roomDimensions: safeRoomDimensions,
      setBeds,
      setCameraZoomResetKey,
      setConfigurationMode,
      setOffsetInputErrors,
      setOffsetInputValues,
    });

  return {
            addBed,
            addCabinet,
            addStandaloneCabinet,
            areCabinetDoorsOpen,
            bedTextures,
            beds,
            cameraZoomResetKey,
            close,
            commitOffsetInput,
            commitRoomDimensionInput,
            configurationMode,
            endParameterDragScroll,
            getOffsetError,
            getOffsetInputValue,
            hasCabinetDoors,
            isOpen,
            isFirstFurnitureReady,
            isParameterDragScrolling,
            isTopCornerViewActive,
            mobileCanvasHeightPercent,
            markFirstFurnitureReady,
            moveParameterDragScroll,
            nextBedPlacement,
            occupiedWalls,
            open,
            parameterPanelRef,
            removeBed,
            removeCabinet,
            roomDimensionInputs,
            roomDimensionValidation,
            roomDimensions,
            safeRoomDimensions,
            selectedBedTextureUrl,
            setAreCabinetDoorsOpen,
            setIsTopCornerViewActive,
            setMobileCanvasHeightPercent,
            setShowMeasurements,
            setShowNames,
            showMeasurements,
            showNames,
            startParameterDragScroll,
            stepOffsetInput,
            swapCabinet,
            swapOverbed,
            updateBedTexture,
            updateBedType,
            updateBedWall,
            updateSimpleBedSize,
            updateCabinetDoorStyle,
            updateCabinetHeight,
            updateCabinetPlacement,
            updateCabinetWidth,
            updateOffsetInput,
            updateRoomDimensionInput,
            updateStandaloneCabinetDoorStyle,
            updateStandaloneCabinetHeight,
            updateStandaloneCabinetType,
            updateStandaloneCabinetWidth,
            wallBedFitBounds,
            wallBedThumbnails,
          };
}

export type ShowcaseController = ReturnType<typeof useShowcaseController>;

