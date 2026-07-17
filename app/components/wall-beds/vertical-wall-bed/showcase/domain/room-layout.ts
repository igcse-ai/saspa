import { VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { BED_INTERVAL_EPSILON, BED_ROOM_CLEARANCE, BED_WALL_END_CLEARANCE, EMPTY_ROOM_MINIMUM_BED_TYPES, OFFSET_CENTER_PRECISION, ROOM_DIMENSION_MAX_METERS, ROOM_LAYOUT_CENTER_FRACTIONS, ROOM_LAYOUT_MAX_CENTER_CANDIDATES, WALL_OPTIONS } from "./constants";
import { getBedDimensions, getBedFootprints, getBedInterval, getBedRequiredHeight, getBedRequiredProjection, getBedsForWall, getBedTypeDimensions, getOccupiedBedWidth, getWallLength, isCenterInRanges } from "./geometry";
import { roundOffsetCentimeters, roundRoomDimensionMinimum } from "./inputs";
import { createBedWithType } from "./model";
import { areBedPlacementsValid, findFixedNewBedPlacement, getAllowedBedCenterRanges, getBedWithCenter, getClosestAllowedCenter, getForbiddenCenterRangesFromFootprints, getUniqueCenterCandidates, getWallUsableBounds, subtractCenterRange } from "./placement";
import { type BedType, type CenterRange, type NewBedPlacement, type RoomDimensionMinimums, type WallBedConfig, type WallBedDimensions, type WallBedRoomDimensions, type WallId } from "./types";

export function getMinimumWallLengthForBeds(beds: WallBedConfig[]) {
  return beds.length > 0
    ? roundRoomDimensionMinimum(
        beds.reduce(
          (totalWidth, bed) => totalWidth + getOccupiedBedWidth(bed),
          0,
        ) +
          BED_WALL_END_CLEARANCE * 2,
      )
    : 0;
}

export function getMinimumWallLengthForBedDimensions(dimensions: WallBedDimensions) {
  return roundRoomDimensionMinimum(
    dimensions.cabinet.width + BED_WALL_END_CLEARANCE * 2,
  );
}

export function getMaximumBedProjectionRequirement(beds: WallBedConfig[]) {
  return beds.length > 0
    ? Math.max(
        ...beds.map((bed) => getBedRequiredProjection(getBedDimensions(bed))),
      )
    : 0;
}

export function getProjectionMinimumForSingleWall(beds: WallBedConfig[]) {
  return getMaximumBedProjectionRequirement(beds);
}

export function getProjectionMinimumForOpposingWalls(
  firstWallBeds: WallBedConfig[],
  secondWallBeds: WallBedConfig[],
) {
  return Math.max(
    getMaximumBedProjectionRequirement(firstWallBeds),
    getMaximumBedProjectionRequirement(secondWallBeds),
  );
}

export function normalizeBedOffsetsForRoom(
  beds: WallBedConfig[],
  roomWidth: number,
) {
  const sortedBeds = [...beds].sort((first, second) => {
    const offsetDifference = first.offsetCm - second.offsetCm;

    return offsetDifference === 0 ? first.id - second.id : offsetDifference;
  });
  const adjustedCenters = new Map<number, number>();
  const { left: roomLeft, right: roomRight } =
    getWallUsableBounds(roomWidth);
  let nextLeft = roomLeft;

  sortedBeds.forEach((bed) => {
    const width = getOccupiedBedWidth(bed);
    const center = Math.max(bed.offsetCm / 100, nextLeft + width / 2);

    adjustedCenters.set(bed.id, center);
    nextLeft = center + width / 2;
  });

  let nextRight = roomRight;

  sortedBeds
    .slice()
    .reverse()
    .forEach((bed) => {
      const width = getOccupiedBedWidth(bed);
      const currentCenter = adjustedCenters.get(bed.id) ?? bed.offsetCm / 100;
      const center = Math.min(currentCenter, nextRight - width / 2);

      adjustedCenters.set(bed.id, center);
      nextRight = center - width / 2;
    });

  return beds.map((bed) => {
    const center = adjustedCenters.get(bed.id);

    return center === undefined
      ? bed
      : {
          ...bed,
          offsetCm: roundOffsetCentimeters(center * 100),
        };
  });
}

export function normalizeBedOffsetsForWalls(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
) {
  const normalizedBedsById = new Map<number, WallBedConfig>();

  WALL_OPTIONS.forEach((wall) => {
    normalizeBedOffsetsForRoom(
      getBedsForWall(beds, wall.id),
      getWallLength(wall.id, roomDimensions),
    ).forEach((bed) => {
      normalizedBedsById.set(bed.id, bed);
    });
  });

  return beds.map((bed) => normalizedBedsById.get(bed.id) ?? bed);
}

export function normalizeBedPlacementsForRoom(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  wallOrder: WallId[] = WALL_OPTIONS.map((wall) => wall.id),
) {
  let nextBeds = normalizeBedOffsetsForWalls(beds, roomDimensions);

  for (let passIndex = 0; passIndex < nextBeds.length; passIndex += 1) {
    let didMoveBed = false;
    const orderedBeds = wallOrder.flatMap((wallId) =>
      getBedsForWall(nextBeds, wallId),
    );

    orderedBeds.forEach((bed) => {
      const targetBed =
        nextBeds.find((nextBed) => nextBed.id === bed.id) ?? bed;
      const allowedRanges = getAllowedBedCenterRanges(
        nextBeds,
        targetBed,
        roomDimensions,
      );
      const center = getClosestAllowedCenter(
        nextBeds,
        targetBed,
        allowedRanges,
        targetBed.offsetCm / 100,
        roomDimensions,
      );

      if (
        center === undefined ||
        Math.abs(center - targetBed.offsetCm / 100) <= BED_INTERVAL_EPSILON
      ) {
        return;
      }

      nextBeds = nextBeds.map((nextBed) =>
        nextBed.id === targetBed.id
          ? {
              ...nextBed,
              offsetCm: roundOffsetCentimeters(center * 100),
            }
          : nextBed,
      );
      didMoveBed = true;
    });

    if (!didMoveBed) {
      break;
    }
  }

  return nextBeds;
}

export function getWallLayoutOrder(beds: WallBedConfig[], wallId: WallId) {
  return getBedsForWall(beds, wallId).sort((first, second) => {
    const offsetDifference = first.offsetCm - second.offsetCm;

    return offsetDifference === 0 ? first.id - second.id : offsetDifference;
  });
}

export function getRoomLayoutSearchOrder(beds: WallBedConfig[], wallOrder: WallId[]) {
  return wallOrder.flatMap((wallId) => getWallLayoutOrder(beds, wallId));
}

export function getRoomLayoutWallOrders(preferredWallOrder?: WallId[]) {
  const wallOrderPermutations: WallId[][] = [
    ["wall-a", "wall-b", "wall-c"],
    ["wall-a", "wall-c", "wall-b"],
    ["wall-b", "wall-a", "wall-c"],
    ["wall-b", "wall-c", "wall-a"],
    ["wall-c", "wall-a", "wall-b"],
    ["wall-c", "wall-b", "wall-a"],
  ];
  const preferredKey = preferredWallOrder?.join("|");

  return [
    ...(preferredWallOrder ? [preferredWallOrder] : []),
    ...wallOrderPermutations.filter(
      (wallOrder) => wallOrder.join("|") !== preferredKey,
    ),
  ];
}

export function getOrderedSameWallCenterRanges(
  placedBeds: WallBedConfig[],
  targetBed: WallBedConfig,
  remainingSameWallBeds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
) {
  const targetWidth = getOccupiedBedWidth(targetBed);
  const wallLength = getWallLength(targetBed.wallId, roomDimensions);
  const { left: roomLeft, right: roomRight } =
    getWallUsableBounds(wallLength);
  const placedSameWallBeds = getBedsForWall(placedBeds, targetBed.wallId);
  const previousRight =
    placedSameWallBeds.length > 0
      ? Math.max(
          ...placedSameWallBeds.map((bed) => getBedInterval(bed).right),
        )
      : roomLeft;
  const remainingWidth = remainingSameWallBeds.reduce(
    (totalWidth, bed) => totalWidth + getOccupiedBedWidth(bed),
    0,
  );
  const min = previousRight + targetWidth / 2;
  const max = roomRight - remainingWidth - targetWidth / 2;

  return max >= min - BED_INTERVAL_EPSILON ? [{ min, max }] : [];
}

export function getLayoutCenterRanges(
  placedBeds: WallBedConfig[],
  targetBed: WallBedConfig,
  remainingSameWallBeds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
) {
  let ranges = getOrderedSameWallCenterRanges(
    placedBeds,
    targetBed,
    remainingSameWallBeds,
    roomDimensions,
  );

  placedBeds
    .filter((bed) => bed.wallId !== targetBed.wallId)
    .forEach((bed) => {
      const forbiddenRanges = getForbiddenCenterRangesFromFootprints(
        targetBed,
        getBedFootprints(bed, roomDimensions),
        roomDimensions,
      );

      forbiddenRanges.forEach((forbiddenRange) => {
        ranges = subtractCenterRange(ranges, forbiddenRange);
      });
    });

  return ranges;
}

export function getRoomLayoutCenterCandidates(
  ranges: CenterRange[],
  preferredCenter: number,
) {
  return getUniqueCenterCandidates(
    ranges.flatMap((range) => {
      const width = range.max - range.min;
      const clampedPreferredCenter = Math.min(
        range.max,
        Math.max(range.min, preferredCenter),
      );

      return [
        clampedPreferredCenter,
        range.min,
        range.max,
        range.min + OFFSET_CENTER_PRECISION,
        range.max - OFFSET_CENTER_PRECISION,
        ...ROOM_LAYOUT_CENTER_FRACTIONS.map(
          (fraction) => range.min + width * fraction,
        ),
      ];
    }),
  )
    .filter((center) => isCenterInRanges(center, ranges))
    .sort(
      (firstCenter, secondCenter) =>
        Math.abs(firstCenter - preferredCenter) -
        Math.abs(secondCenter - preferredCenter),
    )
    .slice(0, ROOM_LAYOUT_MAX_CENTER_CANDIDATES);
}

export function solveOrderedBedLayout(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  wallOrder: WallId[],
) {
  const orderedBeds = getRoomLayoutSearchOrder(beds, wallOrder);

  function placeBed(
    bedIndex: number,
    placedBeds: WallBedConfig[],
  ): WallBedConfig[] | null {
    if (bedIndex >= orderedBeds.length) {
      const placedBedsById = new Map(
        placedBeds.map((bed) => [bed.id, bed] as const),
      );
      const nextBeds = beds.map((bed) => placedBedsById.get(bed.id) ?? bed);

      return areBedPlacementsValid(nextBeds, roomDimensions) ? nextBeds : null;
    }

    const targetBed = orderedBeds[bedIndex];
    const remainingSameWallBeds = orderedBeds
      .slice(bedIndex + 1)
      .filter((bed) => bed.wallId === targetBed.wallId);
    const ranges = getLayoutCenterRanges(
      placedBeds,
      targetBed,
      remainingSameWallBeds,
      roomDimensions,
    );
    const candidates = getRoomLayoutCenterCandidates(
      ranges,
      targetBed.offsetCm / 100,
    );

    for (const center of candidates) {
      const candidateBed = getBedWithCenter(targetBed, center);
      const nextPlacedBeds = [...placedBeds, candidateBed];

      if (!areBedPlacementsValid(nextPlacedBeds, roomDimensions)) {
        continue;
      }

      const result = placeBed(bedIndex + 1, nextPlacedBeds);

      if (result) {
        return result;
      }
    }

    return null;
  }

  return placeBed(0, []);
}

export function findValidBedLayout(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  preferredWallOrder?: WallId[],
) {
  if (areBedPlacementsValid(beds, roomDimensions)) {
    return beds;
  }

  const wallOrders = getRoomLayoutWallOrders(preferredWallOrder);

  for (const wallOrder of wallOrders) {
    const solvedBeds = solveOrderedBedLayout(
      beds,
      roomDimensions,
      wallOrder,
    );

    if (solvedBeds) {
      return solvedBeds;
    }

    const normalizedBeds = normalizeBedPlacementsForRoom(
      beds,
      roomDimensions,
      wallOrder,
    );

    if (areBedPlacementsValid(normalizedBeds, roomDimensions)) {
      return normalizedBeds;
    }

    const solvedNormalizedBeds = solveOrderedBedLayout(
      normalizedBeds,
      roomDimensions,
      wallOrder,
    );

    if (solvedNormalizedBeds) {
      return solvedNormalizedBeds;
    }
  }

  return null;
}

export function getRoomDimensionLowerBounds(beds: WallBedConfig[]) {
  const verticalSingleDimensions = VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE.single;
  const emptyRoomDimensions = EMPTY_ROOM_MINIMUM_BED_TYPES.map(
    getBedTypeDimensions,
  );
  const wallABeds = getBedsForWall(beds, "wall-a");
  const wallBBeds = getBedsForWall(beds, "wall-b");
  const wallCBeds = getBedsForWall(beds, "wall-c");
  const wallAWidthMinimum =
    wallABeds.length > 0
      ? getMinimumWallLengthForBeds(wallABeds)
      : 0;
  const wallBDepthMinimum =
    wallBBeds.length > 0
      ? getMinimumWallLengthForBeds(wallBBeds)
      : 0;
  const wallCDepthMinimum =
    wallCBeds.length > 0
      ? getMinimumWallLengthForBeds(wallCBeds)
      : 0;
  const wallAProjectionMinimum = getProjectionMinimumForSingleWall(wallABeds);
  const sideWallProjectionMinimum = getProjectionMinimumForOpposingWalls(
    wallBBeds,
    wallCBeds,
  );
  const widthMinimum =
    beds.length > 0
      ? Math.max(wallAWidthMinimum, sideWallProjectionMinimum)
      : Math.min(
          ...emptyRoomDimensions.map(getMinimumWallLengthForBedDimensions),
        );
  const heightMinimum =
    beds.length > 0
      ? Math.max(
          ...beds.map(getBedRequiredHeight),
        )
      : verticalSingleDimensions.cabinet.height + BED_ROOM_CLEARANCE;
  const depthMinimum =
    beds.length > 0
      ? Math.max(
          wallAProjectionMinimum,
          wallBDepthMinimum,
          wallCDepthMinimum,
        )
      : Math.min(...emptyRoomDimensions.map(getBedRequiredProjection));

  return {
    width: roundRoomDimensionMinimum(widthMinimum),
    height: roundRoomDimensionMinimum(heightMinimum),
    depth: roundRoomDimensionMinimum(depthMinimum),
  };
}

export function findMinimumSolvableRoomDimension(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  dimension: "width" | "depth",
  lowerBounds: RoomDimensionMinimums,
) {
  const otherDimension = dimension === "width" ? "depth" : "width";
  const searchDimensions = {
    ...roomDimensions,
    [otherDimension]: Math.max(
      roomDimensions[otherDimension],
      lowerBounds[otherDimension],
    ),
    height: Math.max(roomDimensions.height, lowerBounds.height),
  };
  const lowerBoundCentimeters = Math.ceil(lowerBounds[dimension] * 100);
  const maxCentimeters = ROOM_DIMENSION_MAX_METERS * 100;
  const canSolveAtCentimeters = (centimeters: number) => {
    const candidateRoomDimensions = {
      ...searchDimensions,
      [dimension]: centimeters / 100,
    };

    if (beds.length > 0) {
      return findValidBedLayout(beds, candidateRoomDimensions) !== null;
    }

    return WALL_OPTIONS.some((wallOption) =>
      EMPTY_ROOM_MINIMUM_BED_TYPES.some(
        (bedType) =>
          findNextBedPlacementForWallAndType(
            [],
            candidateRoomDimensions,
            wallOption.id,
            bedType,
          ) !== null,
      ),
    );
  };

  if (canSolveAtCentimeters(lowerBoundCentimeters)) {
    return lowerBoundCentimeters / 100;
  }

  let lowCentimeters = lowerBoundCentimeters;
  let highCentimeters = Math.max(
    lowerBoundCentimeters,
    Math.ceil(searchDimensions[dimension] * 100),
  );

  if (!canSolveAtCentimeters(highCentimeters)) {
    highCentimeters = lowerBoundCentimeters;

    while (
      highCentimeters < maxCentimeters &&
      !canSolveAtCentimeters(highCentimeters)
    ) {
      highCentimeters = Math.min(
        maxCentimeters,
        Math.max(highCentimeters + 1, Math.ceil(highCentimeters * 1.2)),
      );
    }
  }

  if (!canSolveAtCentimeters(highCentimeters)) {
    return ROOM_DIMENSION_MAX_METERS;
  }

  while (lowCentimeters < highCentimeters) {
    const middleCentimeters = Math.floor(
      (lowCentimeters + highCentimeters) / 2,
    );

    if (canSolveAtCentimeters(middleCentimeters)) {
      highCentimeters = middleCentimeters;
    } else {
      lowCentimeters = middleCentimeters + 1;
    }
  }

  return lowCentimeters / 100;
}

export function getRoomDimensionMinimums(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
): RoomDimensionMinimums {
  const lowerBounds = getRoomDimensionLowerBounds(beds);

  return {
    width: findMinimumSolvableRoomDimension(
      beds,
      roomDimensions,
      "width",
      lowerBounds,
    ),
    height: lowerBounds.height,
    depth: findMinimumSolvableRoomDimension(
      beds,
      roomDimensions,
      "depth",
      lowerBounds,
    ),
  };
}

export function findNextBedPlacementForWallAndType(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  wallId: WallId,
  bedType: BedType,
): NewBedPlacement | null {
  const candidateBed = createBedWithType(-1, 0, bedType, wallId);
  const placement = findFixedNewBedPlacement(
    beds,
    candidateBed,
    roomDimensions,
  );

  if (!placement) {
    return null;
  }

  return {
    beds: placement.beds,
  };
}
