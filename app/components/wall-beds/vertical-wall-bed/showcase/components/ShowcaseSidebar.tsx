import { PricePaySection } from "../receipt/PricePaySection";
import { BedControls } from "./BedControls";
import { RoomDimensionControls } from "./RoomDimensionControls";
import { ShowcaseControlSheet } from "./ShowcaseControlSheet";
import styles from "./ShowcaseLayout.module.css";
import type { ShowcaseController } from "../hooks/useShowcaseController";

type ShowcaseSidebarProps = {
  controller: ShowcaseController;
  onCollapsedChange: (isCollapsed: boolean) => void;
};

export function ShowcaseSidebar({ controller, onCollapsedChange }: ShowcaseSidebarProps) {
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
    wallBedThumbnails,
  } = controller;

  return (
    <ShowcaseControlSheet
      scrollRef={parameterPanelRef}
      furnitureIds={beds.map((bed) => bed.id)}
      onCollapsedChange={onCollapsedChange}
      footer={<PricePaySection beds={beds} configurationMode={configurationMode} roomDimensions={safeRoomDimensions} />}
    >
      <div
        ref={parameterPanelRef}
        className={`${styles.parameters} ${isParameterDragScrolling
            ? "cursor-grabbing select-none"
            : "cursor-grab"
          }`}
        onLostPointerCapture={endParameterDragScroll}
        onPointerCancel={endParameterDragScroll}
        onPointerDown={startParameterDragScroll}
        onPointerMove={moveParameterDragScroll}
        onPointerUp={endParameterDragScroll}
      >
        <section data-showcase-room-controls className="w-full max-w-[32rem] desktop-landscape:max-w-[36rem]" aria-label="Room size">
          <RoomDimensionControls
            inputValues={roomDimensionInputs}
            onInputCommit={commitRoomDimensionInput}
            onInputChange={updateRoomDimensionInput}
            validation={roomDimensionValidation}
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
          onSimpleSizeChange={updateSimpleBedSize}
          onTextureChange={updateBedTexture}
          onTypeChange={updateBedType}
          onWallChange={updateBedWall}
          roomDimensions={safeRoomDimensions}
          selectedTextureUrl={selectedBedTextureUrl}
          thumbnails={wallBedThumbnails}
          useStackedLayout={false}
        />
      </div>

    </ShowcaseControlSheet>
  );
}
