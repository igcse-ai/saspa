import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { HorizontalWallBed } from "../../../horizontal-wall-bed";
import { WallBedScene } from "../../../WallBedScene";
import { Cabinet } from "../../add-ons";
import { type VerticalWallBedDimensions } from "../../constants";
import { VerticalWallBed } from "../../VerticalWallBed";
import { TALL_SIDE_CABINET_COMPARTMENT_COUNT } from "../domain/constants";
import { getBedDimensions, getBedMeasurementMode, getWallBedTransform } from "../domain/geometry";
import { createCabinetAddOns } from "./ShowcaseFurniture";
import { BedAndDoorControls, SceneVisibilityMenu, TopCornerCameraButton } from "./ViewerControls";
import styles from "./ShowcaseLayout.module.css";
import type { ShowcaseController } from "../hooks/useShowcaseController";

type ShowcaseViewerProps = {
  controller: ShowcaseController;
  isSheetCollapsed: boolean;
};

function RedrawOnVisibilityChange({
  showMeasurements,
  showNames,
}: Pick<ShowcaseController, "showMeasurements" | "showNames">) {
  const invalidate = useThree((state) => state.invalidate);

  // Removing labels alone can leave the demand-driven canvas on its last frame.
  useLayoutEffect(() => invalidate(), [invalidate, showMeasurements, showNames]);
  return null;
}

export function ShowcaseViewer({ controller, isSheetCollapsed }: ShowcaseViewerProps) {
  const {
    areCabinetDoorsOpen,
    beds,
    cameraZoomResetKey,
    close,
    configurationMode,
    hasCabinetDoors,
    isOpen,
    isFirstFurnitureReady,
    isTopCornerViewActive,
    markFirstFurnitureReady,
    mobileWallBedFitBounds,
    occupiedWalls,
    open,
    safeRoomDimensions,
    selectedBedTextureUrl,
    setAreCabinetDoorsOpen,
    setIsTopCornerViewActive,
    setShowMeasurements,
    setShowNames,
    showMeasurements,
    showNames,
    wallBedFitBounds,
  } = controller;
  const showBedControl = configurationMode === "beds";
  const showViewerControls = showBedControl || hasCabinetDoors;

  return (
    <section
      className={styles.viewer}
      aria-label="Interactive room furniture viewer"
    >
      <WallBedScene
        cameraZoomResetKey={cameraZoomResetKey}
        className="h-full min-h-0 bg-[#fbfaf7]"
        controlsClassName="inset-x-0 top-[calc(0.75rem+env(safe-area-inset-top,0px))] z-20 flex justify-center px-[3.75rem] sm:px-[4.25rem] desktop-landscape:top-4 desktop-landscape:px-[4.5rem]"
        fitBounds={wallBedFitBounds}
        mobileFitBounds={mobileWallBedFitBounds}
        mobileCameraZoom={isSheetCollapsed ? 0.9 : 1}
        isTopCornerViewActive={isTopCornerViewActive}
        occupiedWalls={occupiedWalls}
        onContentReady={
          beds.length > 0 && !isFirstFurnitureReady
            ? markFirstFurnitureReady
            : undefined
        }
        roomDimensions={safeRoomDimensions}
        showNames={showNames}
        controls={
          showViewerControls ? (
            <div className="pointer-events-auto flex w-full justify-center">
              <BedAndDoorControls
                areDoorsOpen={areCabinetDoorsOpen}
                closeBed={close}
                closeDoors={() => setAreCabinetDoorsOpen(false)}
                hasCabinetDoors={hasCabinetDoors}
                isBedOpen={isOpen}
                openBed={open}
                openDoors={() => setAreCabinetDoorsOpen(true)}
                showBedControl={showBedControl}
              />
            </div>
          ) : null
        }
      >
        <RedrawOnVisibilityChange
          showMeasurements={showMeasurements}
          showNames={showNames}
        />
        {beds.map((bed) => {
          const dimensions = getBedDimensions(bed);
          const measurementMode = getBedMeasurementMode(bed, beds);
          const cabinetAddOns = createCabinetAddOns(
            bed,
            areCabinetDoorsOpen,
            showMeasurements,
            showNames,
            selectedBedTextureUrl,
          );
          const transform = getWallBedTransform(
            bed,
            dimensions,
            safeRoomDimensions,
          );

          if (bed.standaloneCabinet) {
            const standaloneDimensions =
              dimensions as VerticalWallBedDimensions;
            const mainCabinet = bed.standaloneCabinet;

            return (
              <group
                key={bed.id}
                position={transform.position}
                rotation={transform.rotation}
              >
                <Cabinet
                  compartmentCount={
                    mainCabinet.height === "tall"
                      ? TALL_SIDE_CABINET_COMPARTMENT_COUNT
                      : 4
                  }
                  dimensions={standaloneDimensions}
                  doorStyle={mainCabinet.doorStyle}
                  doorHinge="right"
                  height={standaloneDimensions.cabinet.height}
                  isOpen={areCabinetDoorsOpen}
                  label={showNames ? bed.name : undefined}
                  positionX={0}
                  showMeasurements={showMeasurements}
                  standalone
                  variant={mainCabinet.type}
                  width={standaloneDimensions.cabinet.width}
                  woodTextureUrl={selectedBedTextureUrl}
                />
                {cabinetAddOns.map((addOn) => (
                  <group key={addOn.id}>
                    {addOn.render({
                      dimensions: standaloneDimensions,
                      isOpen: false,
                    })}
                  </group>
                ))}
              </group>
            );
          }

          return (
            <group
              key={bed.id}
              position={transform.position}
              rotation={transform.rotation}
            >
              {bed.orientation === "horizontal" ? (
                <HorizontalWallBed
                  addOns={cabinetAddOns}
                  isOpen={isOpen}
                  dimensions={dimensions}
                  label={showNames ? bed.name : undefined}
                  measurementMode={measurementMode}
                  showMeasurements={showMeasurements}
                  size={bed.size}
                  woodTextureUrl={selectedBedTextureUrl}
                />
              ) : (
                <VerticalWallBed
                  addOns={cabinetAddOns}
                  isOpen={isOpen}
                  dimensions={dimensions}
                  label={showNames ? bed.name : undefined}
                  measurementMode={measurementMode}
                  showMeasurements={showMeasurements}
                  size={bed.size}
                  woodTextureUrl={selectedBedTextureUrl}
                />
              )}
            </group>
          );
        })}
      </WallBedScene>
      <div className="absolute left-3 top-[calc(0.75rem+env(safe-area-inset-top,0px))] z-30 sm:left-4 desktop-landscape:top-4">
        <SceneVisibilityMenu
          isMeasurementsChecked={showMeasurements}
          isNamesChecked={showNames}
          onMeasurementChange={setShowMeasurements}
          onNamesChange={setShowNames}
        />
      </div>
      <div className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top,0px))] z-30 sm:right-4 desktop-landscape:top-4">
        <TopCornerCameraButton
          isActive={isTopCornerViewActive}
          small
          onToggle={() =>
            setIsTopCornerViewActive((isActive) => !isActive)
          }
        />
      </div>
    </section>
  );
}
