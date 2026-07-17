import { ROOM_DIMENSIONS_TITLE_FONT_SIZE_PX } from "../domain/constants";
import { PricePaySection } from "../receipt/PricePaySection";
import { BedControls } from "./BedControls";
import { RoomDimensionControls } from "./RoomDimensionControls";
import { SceneVisibilityControls } from "./ViewerControls";
import type { ShowcaseController } from "../hooks/useShowcaseController";

type ShowcaseSidebarProps = {
  controller: ShowcaseController;
};

export function ShowcaseSidebar({ controller }: ShowcaseSidebarProps) {
  const {
    addBed,
    addCabinet,
    addStandaloneCabinet,
    bedTextures,
    beds,
    commitOffsetInput,
    commitRoomDimensionInput,
    configurationMode,
    endParameterDragScroll,
    getOffsetError,
    getOffsetInputValue,
    isParameterDragScrolling,
    moveParameterDragScroll,
    nextBedPlacement,
    parameterPanelRef,
    removeBed,
    removeCabinet,
    roomDimensionInputs,
    roomDimensionValidation,
    safeRoomDimensions,
    selectedBedTextureUrl,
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
    wallBedThumbnails,
  } = controller;

  return (
    <aside className="flex min-h-0 w-full min-w-0 flex-1 desktop-landscape:mt-0 desktop-landscape:self-stretch desktop-landscape:items-start desktop-landscape:justify-center desktop-landscape:pt-4">
              <div className="mx-auto flex h-full min-h-0 w-full max-w-[38rem] flex-col pt-3 sm:pt-4 desktop-landscape:mx-0 desktop-landscape:max-h-[calc(100svh-2rem)] desktop-landscape:max-w-[42rem] desktop-landscape:pt-0">
                <div
                  ref={parameterPanelRef}
                  className={`flex min-h-0 w-full flex-1 touch-pan-y flex-col items-center gap-7 overflow-y-auto overscroll-contain px-2 pb-5 [overflow-anchor:none] [scrollbar-color:transparent_transparent] [scrollbar-gutter:auto] [scrollbar-width:none] [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#bdbdbd] [&::-webkit-scrollbar-thumb:hover]:bg-[#9a9a9a] sm:px-3 desktop-landscape:gap-7 desktop-landscape:px-8 desktop-landscape:[scrollbar-color:#b0b0b0_transparent] desktop-landscape:[scrollbar-gutter:stable] desktop-landscape:[scrollbar-width:thin] desktop-landscape:[&::-webkit-scrollbar]:w-2 ${
                    isParameterDragScrolling
                      ? "cursor-grabbing select-none"
                      : "cursor-grab"
                  }`}
                  onLostPointerCapture={endParameterDragScroll}
                  onPointerCancel={endParameterDragScroll}
                  onPointerDown={startParameterDragScroll}
                  onPointerMove={moveParameterDragScroll}
                  onPointerUp={endParameterDragScroll}
                >
                  <section className="flex w-full max-w-[32rem] flex-col gap-7 desktop-landscape:max-w-[36rem]">
                    <div className="flex items-start gap-2 px-1">
                      <h2 className="mt-[1.625rem] flex h-6 w-[5.5rem] min-w-0 shrink-0 items-center font-sans font-bold text-[#22352b] sm:mt-[1.6875rem] sm:h-[1.65rem] desktop-landscape:mt-7 desktop-landscape:h-7 desktop-landscape:w-[clamp(8.5rem,30%,10rem)]">
                        <span
                          className="block min-w-0 flex-1 truncate whitespace-nowrap text-left leading-[1.2] desktop-landscape:hidden"
                          style={{
                            fontSize: `${ROOM_DIMENSIONS_TITLE_FONT_SIZE_PX}px`,
                          }}
                        >
                          Room size:
                        </span>
                        <span
                          className="hidden min-w-0 flex-1 truncate whitespace-nowrap text-left leading-[1.2] desktop-landscape:block"
                          style={{
                            fontSize: `${ROOM_DIMENSIONS_TITLE_FONT_SIZE_PX}px`,
                          }}
                        >
                          Room dimensions:
                        </span>
                      </h2>
                      <RoomDimensionControls
                        inputValues={roomDimensionInputs}
                        onInputCommit={commitRoomDimensionInput}
                        onInputChange={updateRoomDimensionInput}
                        validation={roomDimensionValidation}
                      />
                    </div>
                    <SceneVisibilityControls
                      isMeasurementsChecked={showMeasurements}
                      isNamesChecked={showNames}
                      onMeasurementChange={setShowMeasurements}
                      onNamesChange={setShowNames}
                    />
                  </section>

                  <BedControls
                    beds={beds}
                    bedTextures={bedTextures}
                    canAddBed={nextBedPlacement !== null}
                    mode={configurationMode}
                    getOffsetError={getOffsetError}
                    getOffsetInputValue={getOffsetInputValue}
                    onAddCabinet={addCabinet}
                    onAddBed={addBed}
                    onAddStandaloneCabinet={addStandaloneCabinet}
                    onCabinetDoorStyleChange={updateCabinetDoorStyle}
                    onCabinetHeightChange={updateCabinetHeight}
                    onCabinetPlacementChange={updateCabinetPlacement}
                    onCabinetRemove={removeCabinet}
                    onCabinetSwap={swapCabinet}
                    onCabinetWidthChange={updateCabinetWidth}
                    onOffsetInputBlur={commitOffsetInput}
                    onOffsetInputChange={updateOffsetInput}
                    onOffsetStep={stepOffsetInput}
                    onStandaloneCabinetDoorStyleChange={
                      updateStandaloneCabinetDoorStyle
                    }
                    onStandaloneCabinetHeightChange={
                      updateStandaloneCabinetHeight
                    }
                    onStandaloneCabinetTypeChange={updateStandaloneCabinetType}
                    onStandaloneCabinetWidthChange={updateStandaloneCabinetWidth}
                    onOverbedSwap={swapOverbed}
                    onRemove={removeBed}
                    onTextureChange={updateBedTexture}
                    onTypeChange={updateBedType}
                    onWallChange={updateBedWall}
                    roomDimensions={safeRoomDimensions}
                    selectedTextureUrl={selectedBedTextureUrl}
                    thumbnails={wallBedThumbnails}
                    useStackedLayout={false}
                  />
                </div>

                <PricePaySection
                  beds={beds}
                  roomDimensions={safeRoomDimensions}
                />
              </div>
            </aside>
  );
}
