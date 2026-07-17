import { HorizontalWallBed } from "../../../horizontal-wall-bed";
import { WallBedScene } from "../../../WallBedScene";
import { Cabinet } from "../../add-ons";
import { type VerticalWallBedDimensions } from "../../constants";
import { VerticalWallBed } from "../../VerticalWallBed";
import { TALL_SIDE_CABINET_COMPARTMENT_COUNT } from "../domain/constants";
import { getBedDimensions, getBedMeasurementMode, getWallBedTransform } from "../domain/geometry";
import { createCabinetAddOns } from "./ShowcaseFurniture";
import { BedAndDoorControls, MobileCanvasResizeHandle, TopCornerCameraButton } from "./ViewerControls";
import { type CSSProperties } from "react";
import type { ShowcaseController } from "../hooks/useShowcaseController";

type ShowcaseViewerProps = {
  controller: ShowcaseController;
};

export function ShowcaseViewer({ controller }: ShowcaseViewerProps) {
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
    mobileCanvasHeightPercent,
    occupiedWalls,
    open,
    safeRoomDimensions,
    selectedBedTextureUrl,
    setAreCabinetDoorsOpen,
    setIsTopCornerViewActive,
    setMobileCanvasHeightPercent,
    showMeasurements,
    showNames,
    wallBedFitBounds,
  } = controller;
  const showBedControl = configurationMode === "beds";
  const showViewerControls = showBedControl || hasCabinetDoors;

  return (
    <>
    <section
              className="wall-bed-scene-shell relative mx-auto h-[var(--mobile-canvas-height)] w-full shrink-0 max-w-full overflow-hidden rounded-[28px] border border-white/80 bg-[#fbfaf7] ring-1 ring-black/5 desktop-landscape:mx-0 desktop-landscape:h-auto desktop-landscape:aspect-[4/3] desktop-landscape:w-[min(61vw,calc(133.333svh-5.333rem))] desktop-landscape:max-w-none wide-desktop-landscape:w-[min(64vw,calc(133.333svh-6.667rem))]"
              style={
                {
                  "--mobile-canvas-height": `${mobileCanvasHeightPercent}svh`,
                } as CSSProperties
              }
              aria-label="Interactive room furniture viewer"
            >
              <WallBedScene
                cameraZoomResetKey={cameraZoomResetKey}
                className="h-full min-h-0 bg-[#fbfaf7]"
                controlsClassName="inset-x-0 top-[2.5%] z-20 flex justify-center px-[4%]"
                fitBounds={wallBedFitBounds}
                isTopCornerViewActive={isTopCornerViewActive}
                occupiedWalls={occupiedWalls}
                onContentReady={
                  beds.length > 0 && !isFirstFurnitureReady
                    ? markFirstFurnitureReady
                    : undefined
                }
                primaryLightWall={beds[0]?.wallId}
                roomDimensions={safeRoomDimensions}
                showNames={showNames}
                controls={
                  showViewerControls ? (
                  <div className="pointer-events-auto hidden w-full justify-center desktop-landscape:flex">
                    <BedAndDoorControls
                      areDoorsOpen={areCabinetDoorsOpen}
                      closeBed={close}
                      closeDoors={() => setAreCabinetDoorsOpen(false)}
                      desktop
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
              <div
                className={`absolute right-3 top-3 z-30 sm:right-4 sm:top-4 ${
                  hasCabinetDoors
                    ? "desktop-landscape:bottom-4 desktop-landscape:top-auto"
                    : ""
                }`}
              >
                <TopCornerCameraButton
                  isActive={isTopCornerViewActive}
                  small
                  onToggle={() =>
                    setIsTopCornerViewActive((isActive) => !isActive)
                  }
                />
              </div>
            </section>

    {showViewerControls ? (
            <div className="flex w-full shrink-0 justify-center py-1 desktop-landscape:hidden sm:py-1.5">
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
            ) : null}

    <MobileCanvasResizeHandle
              canvasHeightPercent={mobileCanvasHeightPercent}
              onCanvasHeightChange={setMobileCanvasHeightPercent}
            />
    </>
  );
}
