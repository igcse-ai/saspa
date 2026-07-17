import { BED_FOOTPRINT_CLEARANCE, BED_INTERVAL_EPSILON, BED_ROOM_CLEARANCE, BED_ROOM_PROJECTION_CLEARANCE, CABINET_BACK_WALL_GAP, CABINET_ONE_HEIGHT, CABINET_TOP_LEVEL, OPEN_BED_CAMERA_FOREGROUND_CLEARANCE, SHORT_SIDE_CABINET_COMPARTMENT_COUNT_BY_SIZE, SHOWCASE_SCENE_LAYOUT, SIDE_CABINET_DOOR_CLEARANCE, SIMPLE_OVERBED_SHELF_DESIGN, STANDALONE_CABINET_DEPTH_METERS, STANDALONE_CABINET_NORMAL_HEIGHT_METERS, STANDALONE_CABINET_TALL_HEIGHT_METERS, TALL_SIDE_CABINET_COMPARTMENT_COUNT, TOP_CABINET_CEILING_CLEARANCE, VERTICAL_TOP_CABINET_HEIGHT } from "./constants";
import { isSideCabinet, isTopCabinet } from "./model";
import { type BedFootprint, type BedFootprintPart, type BedInterval, type BedMeasurementMode, type BedType, type CenterRange, type SideCabinetPlacement, type WallBedConfig, type WallBedDimensions, type WallBedRoomDimensions, type WallBedSideCabinetConfig, type WallBedTransform, type WallId } from "./types";
import { HORIZONTAL_WALL_BED_DIMENSIONS_BY_SIZE, SIMPLE_HORIZONTAL_WALL_BED_DIMENSIONS_BY_SIZE } from "@/app/components/wall-beds/horizontal-wall-bed/constants";
import { isSimpleHorizontalOverbedShelfType, SIMPLE_VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE, VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE } from "@/app/components/wall-beds/vertical-wall-bed/constants";

function getCabinetDoorCount(width: number) {
  return width >= 0.7 ? 2 : 1;
}

function getSimpleOverbedShelfTopY(bedTopY: number) {
  const {
    shelfClearanceAboveBed,
    shelfClearGap,
    shelfCount,
    shelfThickness,
  } = SIMPLE_OVERBED_SHELF_DESIGN;

  return (
    bedTopY +
    shelfClearanceAboveBed +
    shelfCount * shelfThickness +
    (shelfCount - 1) * shelfClearGap
  );
}

export function getWallBedZ(dimensions: WallBedDimensions) {
  return (
    SHOWCASE_SCENE_LAYOUT.wallSurfaceZ +
    getCabinetCenterWallOffset(dimensions)
  );
}

export function getCabinetCenterWallOffset(dimensions: WallBedDimensions) {
  return (
    dimensions.cabinet.wallOffset ??
    dimensions.cabinet.depth / 2 + CABINET_BACK_WALL_GAP
  );
}

export function getCabinetBackProjection(dimensions: WallBedDimensions) {
  return getCabinetCenterWallOffset(dimensions) - dimensions.cabinet.depth / 2;
}

export function getCabinetFrontProjection(dimensions: WallBedDimensions) {
  return getCabinetCenterWallOffset(dimensions) + dimensions.cabinet.depth / 2;
}

export function getOpenBedForegroundZ(
  dimensions: WallBedDimensions,
  wallBedZ: number,
) {
  const { bed, hinge } = dimensions;
  const bedPivotZ = wallBedZ + hinge.z;

  return (
    bedPivotZ +
    bed.length -
    bed.pivotOffsetY +
    OPEN_BED_CAMERA_FOREGROUND_CLEARANCE
  );
}

export function getBedFootprintProjection(dimensions: WallBedDimensions) {
  const { bed, hinge } = dimensions;

  return (
    getCabinetCenterWallOffset(dimensions) +
    hinge.z +
    bed.length -
    bed.pivotOffsetY
  );
}

export function getBedRequiredProjection(dimensions: WallBedDimensions) {
  return getBedFootprintProjection(dimensions) + BED_ROOM_PROJECTION_CLEARANCE;
}

export function getBedTypeDimensions(bedType: BedType): WallBedDimensions {
  return bedType.orientation === "horizontal"
    ? HORIZONTAL_WALL_BED_DIMENSIONS_BY_SIZE[bedType.size]
    : VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE[bedType.size];
}

export function getBedDimensions(bed: WallBedConfig): WallBedDimensions {
  if (bed.standaloneCabinet) {
    const baseDimensions = VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE.single;
    const width = bed.standaloneCabinet.widthCm / 100;
    const height =
      bed.standaloneCabinet.height === "tall"
        ? STANDALONE_CABINET_TALL_HEIGHT_METERS
        : STANDALONE_CABINET_NORMAL_HEIGHT_METERS;

    return {
      ...baseDimensions,
      cabinet: {
        ...baseDimensions.cabinet,
        depth: STANDALONE_CABINET_DEPTH_METERS,
        height,
        width,
      },
      hinge: {
        ...baseDimensions.hinge,
        y: 0,
        z: STANDALONE_CABINET_DEPTH_METERS / 2,
      },
      bed: {
        ...baseDimensions.bed,
        length: 0,
        pivotOffsetY: 0,
        width,
      },
      leg: {
        ...baseDimensions.leg,
        length: 0,
        width: 0,
      },
    };
  }

  if (bed.size === "simple") {
    return bed.orientation === "horizontal"
      ? SIMPLE_HORIZONTAL_WALL_BED_DIMENSIONS_BY_SIZE[bed.simpleSize]
      : SIMPLE_VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE[bed.simpleSize];
  }

  return getBedTypeDimensions(bed);
}

export function getBedAssemblyHeight(bed: WallBedConfig) {
  const bedCabinetHeight = getBedDimensions(bed).cabinet.height;
  const sideCabinetHeight = bed.cabinets
    .filter(isSideCabinet)
    .reduce(
      (maximumHeight, cabinet) =>
        Math.max(maximumHeight, getSideCabinetHeight(bed, cabinet)),
      0,
    );
  const baseAssemblyHeight = Math.max(
    bedCabinetHeight,
    sideCabinetHeight,
  );

  const topCabinet = bed.cabinets.find(isTopCabinet);

  if (!topCabinet) {
    return baseAssemblyHeight;
  }

  if (isSimpleHorizontalOverbedShelfType(topCabinet.type)) {
    return Math.max(
      baseAssemblyHeight,
      getSimpleOverbedShelfTopY(bedCabinetHeight),
    );
  }

  const topCabinetHeight =
    bed.orientation === "horizontal"
      ? CABINET_TOP_LEVEL - bedCabinetHeight
      : VERTICAL_TOP_CABINET_HEIGHT;
  const topCabinetBaseY =
    bed.orientation === "horizontal"
      ? bedCabinetHeight
      : Math.max(bedCabinetHeight, sideCabinetHeight);

  return Math.max(baseAssemblyHeight, topCabinetBaseY + topCabinetHeight);
}

export function getBedRequiredHeight(bed: WallBedConfig) {
  return (
    getBedAssemblyHeight(bed) +
    (bed.cabinets.some(isTopCabinet)
      ? TOP_CABINET_CEILING_CLEARANCE
      : BED_ROOM_CLEARANCE)
  );
}

export function getCabinetWidthMeters(cabinet: WallBedSideCabinetConfig) {
  return cabinet.widthCm / 100;
}

export function isSideCabinetHeightAdjustable(
  bed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
) {
  return (
    Boolean(bed.standaloneCabinet) ||
    (bed.orientation === "horizontal" &&
    (cabinet.type === "cabinet-1" || cabinet.type === "cabinet-2")
    )
  );
}

export function isSideCabinetSplitDoorAvailable(
  bed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
) {
  return (
    (cabinet.type === "cabinet-1" || cabinet.type === "cabinet-3") &&
    !(
      bed.orientation === "horizontal" &&
      cabinet.type === "cabinet-1" &&
      cabinet.height === "short"
    )
  );
}

export function getSideCabinetHeight(
  bed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
) {
  if (cabinet.simpleAccessory) {
    return getBedDimensions(bed).cabinet.height;
  }

  if (bed.standaloneCabinet) {
    return cabinet.height === "tall"
      ? STANDALONE_CABINET_TALL_HEIGHT_METERS
      : STANDALONE_CABINET_NORMAL_HEIGHT_METERS;
  }

  return isSideCabinetHeightAdjustable(bed, cabinet) &&
    cabinet.height === "short"
    ? getBedDimensions(bed).cabinet.height
    : CABINET_ONE_HEIGHT;
}

export function getSideCabinetCompartmentCount(
  bed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
) {
  if (bed.standaloneCabinet) {
    return cabinet.height === "tall"
      ? TALL_SIDE_CABINET_COMPARTMENT_COUNT
      : 4;
  }

  return isSideCabinetHeightAdjustable(bed, cabinet) &&
    cabinet.height === "short"
    ? SHORT_SIDE_CABINET_COMPARTMENT_COUNT_BY_SIZE[bed.size]
    : TALL_SIDE_CABINET_COMPARTMENT_COUNT;
}

export function getSideCabinetWidth(
  bed: WallBedConfig,
  placement: SideCabinetPlacement,
) {
  return bed.cabinets
    .filter(isSideCabinet)
    .filter((cabinet) => cabinet.placement === placement)
    .reduce((total, cabinet) => total + getCabinetWidthMeters(cabinet), 0);
}

export function getBedAssemblyMetrics(bed: WallBedConfig) {
  const bedWidth = getBedDimensions(bed).cabinet.width;
  const leftCabinetWidth = getSideCabinetWidth(bed, "left");
  const rightCabinetWidth = getSideCabinetWidth(bed, "right");

  return {
    bedCenterOffset: (leftCabinetWidth - rightCabinetWidth) / 2,
    bedWidth,
    leftCabinetWidth,
    rightCabinetWidth,
    width: bedWidth + leftCabinetWidth + rightCabinetWidth,
  };
}

export function getPhysicalBedCenter(bed: WallBedConfig) {
  return bed.offsetCm / 100 + getBedAssemblyMetrics(bed).bedCenterOffset;
}

export function getPositionedCabinets(bed: WallBedConfig) {
  const bedHalfWidth = getBedAssemblyMetrics(bed).bedWidth / 2;
  let leftWidth = 0;
  let rightWidth = 0;

  return bed.cabinets.filter(isSideCabinet).map((cabinet) => {
    const width = getCabinetWidthMeters(cabinet);

    if (cabinet.placement === "left") {
      const positionX = -(bedHalfWidth + leftWidth + width / 2);

      leftWidth += width;

      return { cabinet, positionX, width };
    }

    const positionX = bedHalfWidth + rightWidth + width / 2;

    rightWidth += width;

    return { cabinet, positionX, width };
  });
}

export function getBedMeasurementMode(
  bed: WallBedConfig,
  beds: WallBedConfig[],
): BedMeasurementMode {
  if (bed.size === "simple") {
    return "full";
  }

  const firstStandardBedOfOrientation = beds.find(
    (candidateBed) =>
      candidateBed.orientation === bed.orientation &&
      candidateBed.size !== "simple",
  );

  if (firstStandardBedOfOrientation?.id === bed.id) {
    return "full";
  }

  return "width";
}

export function getWallLength(
  wallId: WallId,
  roomDimensions: WallBedRoomDimensions,
) {
  return wallId === "wall-a" ? roomDimensions.width : roomDimensions.depth;
}

export function getBedsForWall(beds: WallBedConfig[], wallId: WallId) {
  return beds.filter((bed) => bed.wallId === wallId);
}

export function getWallBedTransform(
  bed: WallBedConfig,
  dimensions: WallBedDimensions,
  roomDimensions: WallBedRoomDimensions,
): WallBedTransform {
  const cabinetWallOffset = getCabinetCenterWallOffset(dimensions);
  const wallOffset = getPhysicalBedCenter(bed);
  const roomCenterZ =
    SHOWCASE_SCENE_LAYOUT.wallSurfaceZ + roomDimensions.depth / 2;

  if (bed.wallId === "wall-b") {
    return {
      position: [
        roomDimensions.width / 2 - cabinetWallOffset,
        0,
        roomCenterZ + wallOffset,
      ],
      rotation: [0, -Math.PI / 2, 0],
    };
  }

  if (bed.wallId === "wall-c") {
    return {
      position: [
        -roomDimensions.width / 2 + cabinetWallOffset,
        0,
        roomCenterZ - wallOffset,
      ],
      rotation: [0, Math.PI / 2, 0],
    };
  }

  return {
    position: [
      wallOffset,
      0,
      SHOWCASE_SCENE_LAYOUT.wallSurfaceZ + cabinetWallOffset,
    ],
    rotation: [0, 0, 0],
  };
}

export function getOccupiedBedWidth(bed: WallBedConfig) {
  return getBedAssemblyMetrics(bed).width;
}

export function getVisualBedWidth(dimensions: WallBedDimensions) {
  return Math.max(
    dimensions.cabinet.width,
    dimensions.bed.width + dimensions.leg.width * 2,
  );
}

export function getBedIntervalForWidth(
  bed: WallBedConfig,
  width: number,
): BedInterval {
  const center = bed.offsetCm / 100;

  return {
    center,
    left: center - width / 2,
    right: center + width / 2,
    width,
  };
}

export function getBedInterval(bed: WallBedConfig): BedInterval {
  return getBedIntervalForWidth(bed, getOccupiedBedWidth(bed));
}

export function expandFootprint(
  footprint: BedFootprint,
  clearance = BED_FOOTPRINT_CLEARANCE,
): BedFootprint {
  return {
    maxX: footprint.maxX + clearance,
    maxZ: footprint.maxZ + clearance,
    minX: footprint.minX - clearance,
    minZ: footprint.minZ - clearance,
  };
}

export function getBedFootprintParts(bed: WallBedConfig): BedFootprintPart[] {
  const dimensions = getBedDimensions(bed);
  const metrics = getBedAssemblyMetrics(bed);
  const cabinetProjection =
    dimensions.cabinet.depth + CABINET_BACK_WALL_GAP;
  const positionedCabinets = getPositionedCabinets(bed);
  const standaloneCabinetDoorParts: BedFootprintPart[] = (() => {
    if (
      !bed.standaloneCabinet ||
      bed.standaloneCabinet.doorStyle === "none"
    ) {
      return [];
    }

    const width = dimensions.cabinet.width;
    const doorCount = getCabinetDoorCount(width);
    const doorWidth = width / doorCount;
    const hingeOffsets =
      doorCount === 2 ? [-width / 2, width / 2] : [width / 2];

    return hingeOffsets.map((hingeOffset) => ({
      centerOffset: metrics.bedCenterOffset + hingeOffset,
      clearance: SIDE_CABINET_DOOR_CLEARANCE,
      projection: cabinetProjection + doorWidth,
      width: 0,
    }));
  })();

  return [
    {
      centerOffset: metrics.bedCenterOffset,
      projection: getBedFootprintProjection(dimensions),
      width: getVisualBedWidth(dimensions),
    },
    ...standaloneCabinetDoorParts,
    ...positionedCabinets.map(({ positionX, width }) => ({
      centerOffset: metrics.bedCenterOffset + positionX,
      projection: cabinetProjection,
      width,
    })),
    ...positionedCabinets.flatMap(({ cabinet, positionX, width }) => {
      if (cabinet.doorStyle === "none") {
        return [];
      }

      const doorCount = getCabinetDoorCount(width);
      const doorWidth = width / doorCount;
      const hingeOffsets =
        doorCount === 2
          ? [-width / 2, width / 2]
          : [cabinet.placement === "left" ? -width / 2 : width / 2];

      return hingeOffsets.map((hingeOffset) => ({
        centerOffset: metrics.bedCenterOffset + positionX + hingeOffset,
        clearance: SIDE_CABINET_DOOR_CLEARANCE,
        projection: cabinetProjection + doorWidth,
        width: 0,
      }));
    }),
  ];
}

export function getBedFootprints(
  bed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
): BedFootprint[] {
  const assemblyCenter = bed.offsetCm / 100;
  const roomLeft = -roomDimensions.width / 2;
  const roomRight = roomDimensions.width / 2;
  const roomCenterZ =
    SHOWCASE_SCENE_LAYOUT.wallSurfaceZ + roomDimensions.depth / 2;

  return getBedFootprintParts(bed).map((part) => {
    const halfWidth = part.width / 2;
    const wallOffset = assemblyCenter + part.centerOffset;

    if (bed.wallId === "wall-b") {
      const centerZ = roomCenterZ + wallOffset;

      return expandFootprint(
        {
          maxX: roomRight,
          maxZ: centerZ + halfWidth,
          minX: roomRight - part.projection,
          minZ: centerZ - halfWidth,
        },
        part.clearance,
      );
    }

    if (bed.wallId === "wall-c") {
      const centerZ = roomCenterZ - wallOffset;

      return expandFootprint(
        {
          maxX: roomLeft + part.projection,
          maxZ: centerZ + halfWidth,
          minX: roomLeft,
          minZ: centerZ - halfWidth,
        },
        part.clearance,
      );
    }

    return expandFootprint(
      {
        maxX: wallOffset + halfWidth,
        maxZ: SHOWCASE_SCENE_LAYOUT.wallSurfaceZ + part.projection,
        minX: wallOffset - halfWidth,
        minZ: SHOWCASE_SCENE_LAYOUT.wallSurfaceZ,
      },
      part.clearance,
    );
  });
}

export function isCenterInRanges(center: number, ranges: CenterRange[]) {
  return ranges.some(
    (range) =>
      center >= range.min - BED_INTERVAL_EPSILON &&
      center <= range.max + BED_INTERVAL_EPSILON,
  );
}
