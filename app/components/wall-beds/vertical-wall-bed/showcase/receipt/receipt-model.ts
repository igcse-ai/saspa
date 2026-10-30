import { getBedAssemblyMetrics, getBedDimensions, getBedFootprintProjection, getCabinetBackProjection, getCabinetCenterWallOffset, getCabinetFrontProjection, getPhysicalBedCenter, getPositionedCabinets, getSideCabinetHeight, getWallLength } from "../domain/geometry";
import { getCabinetLabel, getOrientationLabel, getSizeLabel, getWallLabel, isTopCabinet } from "../domain/model";
import { getBedPositionCentimeters } from "../domain/placement";
import { type ConfigurationMode, type WallBedConfig, type WallBedDimensions } from "../domain/types";
import { CABINET_TOP_LEVEL, VERTICAL_TOP_CABINET_HEIGHT } from "@/app/components/wall-beds/vertical-wall-bed/add-ons";
import { WALL_BED_SCENE_LAYOUT, type WallBedRoomDimensions } from "@/app/components/wall-beds/WallBedScene";
import { type CSSProperties } from "react";

export const BUILD_RECEIPT_IMAGE_WIDTH = 980;

export const BUILD_RECEIPT_IMAGE_PADDING = 64;

export const BUILD_RECEIPT_BLUEPRINT_TITLE_GAP = 58;

export const BUILD_RECEIPT_BLUEPRINT_MAX_DEPTH = 720;

export const BUILD_RECEIPT_ROOM_DIMENSION_TABLE_HEIGHT = 124;

export const BUILD_RECEIPT_BED_TABLE_HEADER_HEIGHT = 48;

export const BUILD_RECEIPT_BED_TABLE_ROW_HEIGHT = 50;

export const BUILD_RECEIPT_EXPORT_SCALE = 2;

export const BUILD_RECEIPT_GRID_SQUARE_METERS = 0.2;

export const BUILD_RECEIPT_GRID_LABEL = "20 cm²";

export const BUILD_RECEIPT_BED_ROW_TINT_SATURATION = 45;

export const BUILD_RECEIPT_BED_CABINET_TINT_SATURATION =
  BUILD_RECEIPT_BED_ROW_TINT_SATURATION;

export const BUILD_RECEIPT_BED_TINT_LIGHTNESS = 94;

export const BUILD_RECEIPT_BEVEL_STYLE = {
  borderRadius: "28px",
} satisfies CSSProperties;

export type BuildReceiptFurnitureRow = {
  depth: string;
  height: string;
  id: string;
  name: string;
  position: string;
  projection: string;
  tint?: string;
  width: string;
};

export type BuildReceiptBedPosition = "closed" | "open";

export type BuildReceiptPlanRect = {
  fill?: string;
  fitLabel?: boolean;
  id: string;
  label?: string;
  stroke?: string;
  strokeWidth?: number;
  x1: number;
  x2: number;
  z1: number;
  z2: number;
};

export type BuildReceiptSvg = {
  aspectRatio: number;
  dataUrl: string;
  height: number;
  markup: string;
  width: number;
};

export function escapeSvgText(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function formatBlueprintMeasurement(valueMeters: number) {
  const centimeters = valueMeters * 100;
  const roundedCentimeters =
    Math.abs(centimeters - Math.round(centimeters)) < 0.05
      ? Math.round(centimeters)
      : Number(centimeters.toFixed(1));

  return `${roundedCentimeters} cm`;
}

export function formatBlueprintPositionMeasurement(valueMeters: number) {
  return `${Math.round(valueMeters * 100)} cm`;
}

export function getBuildReceiptBedTintBaseHue(pairIndex: number) {
  if (pairIndex === 0) {
    return 90;
  }

  if (pairIndex === 1) {
    return 0;
  }

  const adjustedPairIndex = pairIndex - 2;
  let levelStartIndex = 0;
  let levelSlotCount = 2;

  while (adjustedPairIndex >= levelStartIndex + levelSlotCount) {
    levelStartIndex += levelSlotCount;
    levelSlotCount *= 2;
  }

  const slotIndex = adjustedPairIndex - levelStartIndex;
  const slotSize = 180 / levelSlotCount;

  return slotSize * (slotIndex + 0.5);
}

export function getBuildReceiptBedTint(
  index: number,
  saturation = BUILD_RECEIPT_BED_ROW_TINT_SATURATION,
) {
  const pairIndex = Math.floor(index / 2);
  const pairOffset = index % 2 === 0 ? 0 : 180;
  const hue = (getBuildReceiptBedTintBaseHue(pairIndex) + pairOffset) % 360;

  return `hsl(${Number(hue.toFixed(3))}, ${saturation}%, ${BUILD_RECEIPT_BED_TINT_LIGHTNESS}%)`;
}

export function getBedMeasurementProjection(dimensions: WallBedDimensions) {
  const { bed, cabinet, hinge } = dimensions;

  if (cabinet.wallOffset !== undefined) {
    return (
      cabinet.wallOffset +
      hinge.z +
      bed.length -
      bed.pivotOffsetY
    );
  }

  return hinge.z + bed.length - bed.pivotOffsetY + cabinet.depth / 2;
}

export function getBuildReceiptBedName(bed: WallBedConfig) {
  const topCabinet = bed.cabinets.find(isTopCabinet);

  return topCabinet ? `${bed.name} & ${topCabinet.name}` : bed.name;
}

export function createBuildReceiptFurnitureRows(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
): BuildReceiptFurnitureRow[] {
  return beds.flatMap((bed, index) => {
    const dimensions = getBedDimensions(bed);
    const wallLength = getWallLength(bed.wallId, roomDimensions);
    const position = getBedPositionCentimeters(bed, wallLength) / 100;
    const bedRow = {
      id: `receipt-${bed.standaloneCabinet ? "cabinet" : "bed"}-${bed.id}`,
      name: bed.standaloneCabinet
        ? `${bed.name} (${getCabinetLabel(bed.standaloneCabinet.type)})`
        : `${bed.name} (${getOrientationLabel(bed.orientation)} ${getSizeLabel(
            bed.size,
          )})`,
      width: formatBlueprintMeasurement(dimensions.cabinet.width),
      height: formatBlueprintMeasurement(dimensions.cabinet.height),
      depth: formatBlueprintMeasurement(dimensions.cabinet.depth),
      projection: bed.standaloneCabinet
        ? "-"
        : formatBlueprintMeasurement(getBedMeasurementProjection(dimensions)),
      tint: getBuildReceiptBedTint(index),
      position: `${getWallLabel(bed.wallId)} ${formatBlueprintPositionMeasurement(
        position,
      )}`,
    } satisfies BuildReceiptFurnitureRow;
    const cabinetRows = getPositionedCabinets(bed).map(
      ({ cabinet, positionX, width }) => {
        const cabinetLeft =
          getPhysicalBedCenter(bed) + positionX - width / 2 + wallLength / 2;

        return {
          id: `receipt-cabinet-${cabinet.id}`,
          name: cabinet.name,
          width: formatBlueprintMeasurement(width),
          height: formatBlueprintMeasurement(
            getSideCabinetHeight(bed, cabinet),
          ),
          depth: formatBlueprintMeasurement(dimensions.cabinet.depth),
          projection: "-",
          tint: getBuildReceiptBedTint(
            index,
            BUILD_RECEIPT_BED_CABINET_TINT_SATURATION,
          ),
          position: `${getWallLabel(bed.wallId)} ${formatBlueprintPositionMeasurement(
            cabinetLeft,
          )}`,
        } satisfies BuildReceiptFurnitureRow;
      },
    );
    const topCabinet = bed.cabinets.find(isTopCabinet);
    const topCabinetRows = topCabinet
      ? (() => {
          const metrics = getBedAssemblyMetrics(bed);
          const width =
            bed.orientation === "horizontal"
              ? dimensions.cabinet.width
              : metrics.width;
          const center =
            bed.orientation === "horizontal"
              ? getPhysicalBedCenter(bed)
              : bed.offsetCm / 100;
          const left = center - width / 2 + wallLength / 2;
          const height =
            bed.orientation === "horizontal"
              ? CABINET_TOP_LEVEL - dimensions.cabinet.height
              : VERTICAL_TOP_CABINET_HEIGHT;

          return [
            {
              id: `receipt-cabinet-${topCabinet.id}`,
              name: topCabinet.name,
              width: formatBlueprintMeasurement(width),
              height: formatBlueprintMeasurement(height),
              depth: formatBlueprintMeasurement(dimensions.cabinet.depth),
              projection: "-",
              tint: getBuildReceiptBedTint(
                index,
                BUILD_RECEIPT_BED_CABINET_TINT_SATURATION,
              ),
              position: `${getWallLabel(bed.wallId)} ${formatBlueprintPositionMeasurement(
                left,
              )}`,
            } satisfies BuildReceiptFurnitureRow,
          ];
        })()
      : [];

    return [bedRow, ...cabinetRows, ...topCabinetRows];
  });
}

export function createPlanRect(
  id: string,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  options: Pick<
    BuildReceiptPlanRect,
    "fill" | "fitLabel" | "label" | "stroke" | "strokeWidth"
  > = {},
): BuildReceiptPlanRect {
  return {
    id,
    x1: Math.min(x1, x2),
    x2: Math.max(x1, x2),
    z1: Math.min(z1, z2),
    z2: Math.max(z1, z2),
    ...options,
  };
}

export function createInsetPlanRect(
  rect: BuildReceiptPlanRect,
  insetX: number,
  insetZ: number,
  id: string,
  options: Pick<
    BuildReceiptPlanRect,
    "fill" | "fitLabel" | "label" | "stroke" | "strokeWidth"
  > = {},
) {
  const width = rect.x2 - rect.x1;
  const depth = rect.z2 - rect.z1;
  const safeInsetX = Math.min(insetX, width * 0.35);
  const safeInsetZ = Math.min(insetZ, depth * 0.35);

  return createPlanRect(
    id,
    rect.x1 + safeInsetX,
    rect.z1 + safeInsetZ,
    rect.x2 - safeInsetX,
    rect.z2 - safeInsetZ,
    options,
  );
}

export function createBuildReceiptPlanRects(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  bedPosition: BuildReceiptBedPosition,
): BuildReceiptPlanRect[] {
  const roomLeft = -roomDimensions.width / 2;
  const roomRight = roomDimensions.width / 2;
  const roomCenterZ =
    WALL_BED_SCENE_LAYOUT.wallSurfaceZ + roomDimensions.depth / 2;
  const rects: BuildReceiptPlanRect[] = [];

  beds.forEach((bed, index) => {
    const dimensions = getBedDimensions(bed);
    const cabinetBackProjection = getCabinetBackProjection(dimensions);
    const cabinetFrontProjection = getCabinetFrontProjection(dimensions);
    const openBedBackProjection =
      dimensions.cabinet.wallOffset === undefined
        ? cabinetFrontProjection
        : getCabinetCenterWallOffset(dimensions) +
          dimensions.hinge.z -
          dimensions.bed.pivotOffsetY;
    const bedCabinetHalfWidth = dimensions.cabinet.width / 2;
    const bedHalfWidth = dimensions.bed.width / 2;
    const projection = getBedFootprintProjection(dimensions);
    const physicalBedOffset = getPhysicalBedCenter(bed);
    const positionedCabinets = getPositionedCabinets(bed);
    const mattressFill = "#dcecf2";
    const cabinetFill = getBuildReceiptBedTint(
      index,
      BUILD_RECEIPT_BED_CABINET_TINT_SATURATION,
    );

    if (bed.wallId === "wall-b") {
      const bedCenterZ = roomCenterZ + physicalBedOffset;
      const bedCabinetRect = createPlanRect(
        `${bed.id}-cabinet`,
        roomRight - cabinetFrontProjection,
        bedCenterZ - bedCabinetHalfWidth,
        roomRight - cabinetBackProjection,
        bedCenterZ + bedCabinetHalfWidth,
        {
          fill: cabinetFill,
          fitLabel: true,
          label: getBuildReceiptBedName(bed),
        },
      );
      const sideCabinetRects = positionedCabinets.map(
        ({ cabinet, positionX, width }) => {
          const cabinetCenterZ = bedCenterZ + positionX;

          return createPlanRect(
            `cabinet-${cabinet.id}`,
            roomRight - cabinetFrontProjection,
            cabinetCenterZ - width / 2,
            roomRight - cabinetBackProjection,
            cabinetCenterZ + width / 2,
            { fill: cabinetFill, fitLabel: true, label: cabinet.name },
          );
        },
      );
      const cabinetRects = [bedCabinetRect, ...sideCabinetRects];

      if (bedPosition === "closed") {
        rects.push(...cabinetRects);

        return;
      }

      const bedRect = createPlanRect(
        `${bed.id}-bed`,
        roomRight - projection,
        bedCenterZ - bedHalfWidth,
        roomRight - openBedBackProjection,
        bedCenterZ + bedHalfWidth,
        { fill: "transparent" },
      );

      rects.push(
        ...cabinetRects,
        bedRect,
        createInsetPlanRect(bedRect, 0.1, 0.08, `${bed.id}-mattress`, {
          fill: mattressFill,
          stroke: "none",
        }),
      );

      return;
    }

    if (bed.wallId === "wall-c") {
      const bedCenterZ = roomCenterZ - physicalBedOffset;
      const bedCabinetRect = createPlanRect(
        `${bed.id}-cabinet`,
        roomLeft + cabinetBackProjection,
        bedCenterZ - bedCabinetHalfWidth,
        roomLeft + cabinetFrontProjection,
        bedCenterZ + bedCabinetHalfWidth,
        {
          fill: cabinetFill,
          fitLabel: true,
          label: getBuildReceiptBedName(bed),
        },
      );
      const sideCabinetRects = positionedCabinets.map(
        ({ cabinet, positionX, width }) => {
          const cabinetCenterZ = bedCenterZ - positionX;

          return createPlanRect(
            `cabinet-${cabinet.id}`,
            roomLeft + cabinetBackProjection,
            cabinetCenterZ - width / 2,
            roomLeft + cabinetFrontProjection,
            cabinetCenterZ + width / 2,
            { fill: cabinetFill, fitLabel: true, label: cabinet.name },
          );
        },
      );
      const cabinetRects = [bedCabinetRect, ...sideCabinetRects];

      if (bedPosition === "closed") {
        rects.push(...cabinetRects);

        return;
      }

      const bedRect = createPlanRect(
        `${bed.id}-bed`,
        roomLeft + openBedBackProjection,
        bedCenterZ - bedHalfWidth,
        roomLeft + projection,
        bedCenterZ + bedHalfWidth,
        { fill: "transparent" },
      );

      rects.push(
        ...cabinetRects,
        bedRect,
        createInsetPlanRect(bedRect, 0.1, 0.08, `${bed.id}-mattress`, {
          fill: mattressFill,
          stroke: "none",
        }),
      );

      return;
    }

    const bedCenterX = physicalBedOffset;
    const bedCabinetRect = createPlanRect(
      `${bed.id}-cabinet`,
      bedCenterX - bedCabinetHalfWidth,
      WALL_BED_SCENE_LAYOUT.wallSurfaceZ + cabinetBackProjection,
      bedCenterX + bedCabinetHalfWidth,
      WALL_BED_SCENE_LAYOUT.wallSurfaceZ + cabinetFrontProjection,
      {
        fill: cabinetFill,
        fitLabel: true,
        label: getBuildReceiptBedName(bed),
      },
    );
    const sideCabinetRects = positionedCabinets.map(
      ({ cabinet, positionX, width }) => {
        const cabinetCenterX = bedCenterX + positionX;

        return createPlanRect(
          `cabinet-${cabinet.id}`,
          cabinetCenterX - width / 2,
          WALL_BED_SCENE_LAYOUT.wallSurfaceZ + cabinetBackProjection,
          cabinetCenterX + width / 2,
          WALL_BED_SCENE_LAYOUT.wallSurfaceZ + cabinetFrontProjection,
          { fill: cabinetFill, fitLabel: true, label: cabinet.name },
        );
      },
    );
    const cabinetRects = [bedCabinetRect, ...sideCabinetRects];

    if (bedPosition === "closed") {
      rects.push(...cabinetRects);

      return;
    }

    const bedRect = createPlanRect(
      `${bed.id}-bed`,
      bedCenterX - bedHalfWidth,
      WALL_BED_SCENE_LAYOUT.wallSurfaceZ + openBedBackProjection,
      bedCenterX + bedHalfWidth,
      WALL_BED_SCENE_LAYOUT.wallSurfaceZ + projection,
      { fill: "transparent" },
    );
    rects.push(
      ...cabinetRects,
      bedRect,
      createInsetPlanRect(bedRect, 0.08, 0.1, `${bed.id}-mattress`, {
        fill: mattressFill,
        stroke: "none",
      }),
    );
  });

  return rects;
}

export function getFittedPlanLabelFontSize(
  text: string,
  width: number,
  height: number,
) {
  const maximumFontSize = 18;
  const availableWidth = Math.max(1, width - 8);
  const availableHeight = Math.max(1, height - 6);
  const estimatedTextWidthAtMaximumSize = Math.max(
    1,
    text.length * maximumFontSize * 0.62,
  );

  return Number(
    Math.max(
      1,
      Math.min(
        maximumFontSize,
        availableHeight,
        (maximumFontSize * availableWidth) /
          estimatedTextWidthAtMaximumSize,
      ),
    ).toFixed(3),
  );
}

export function createBuildReceiptSvg(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  bedPosition: BuildReceiptBedPosition,
  configurationMode: ConfigurationMode = "beds",
): BuildReceiptSvg {
  const imageWidth = BUILD_RECEIPT_IMAGE_WIDTH;
  const contentX = BUILD_RECEIPT_IMAGE_PADDING;
  const contentWidth = imageWidth - BUILD_RECEIPT_IMAGE_PADDING * 2;
  const roomWidth = Math.max(0.01, roomDimensions.width);
  const roomDepth = Math.max(0.01, roomDimensions.depth);
  const blueprintScale = Math.min(
    contentWidth / roomWidth,
    BUILD_RECEIPT_BLUEPRINT_MAX_DEPTH / roomDepth,
  );
  const blueprintWidth = roomWidth * blueprintScale;
  const blueprintHeight = roomDepth * blueprintScale;
  const furnitureRows = createBuildReceiptFurnitureRows(beds, roomDimensions);
  const bedTableHeight =
    42 +
    BUILD_RECEIPT_BED_TABLE_HEADER_HEIGHT +
    Math.max(1, furnitureRows.length) * BUILD_RECEIPT_BED_TABLE_ROW_HEIGHT;
  const blueprintTitleY = BUILD_RECEIPT_IMAGE_PADDING - 34;
  const blueprintY = blueprintTitleY + BUILD_RECEIPT_BLUEPRINT_TITLE_GAP;
  const imageHeight =
    blueprintY +
    blueprintHeight +
    42 +
    BUILD_RECEIPT_ROOM_DIMENSION_TABLE_HEIGHT +
    34 +
    bedTableHeight +
    BUILD_RECEIPT_IMAGE_PADDING;
  const blueprintX = contentX + (contentWidth - blueprintWidth) / 2;
  const roomTableY = blueprintY + blueprintHeight + 42;
  const bedTableY =
    roomTableY + BUILD_RECEIPT_ROOM_DIMENSION_TABLE_HEIGHT + 34;
  const roomWorldLeft = -roomDimensions.width / 2;
  const roomWorldTop = WALL_BED_SCENE_LAYOUT.wallSurfaceZ;
  const mapX = (worldX: number) =>
    blueprintX + ((worldX - roomWorldLeft) / roomWidth) * blueprintWidth;
  const mapZ = (worldZ: number) =>
    blueprintY +
    ((worldZ - roomWorldTop) / roomDepth) * blueprintHeight;
  const planRects = createBuildReceiptPlanRects(
    beds,
    roomDimensions,
    bedPosition,
  );
  const bedTitleNoun = beds.length === 1 ? "bed" : "beds";
  const bedPositionTitle = bedPosition === "open" ? "opened" : "closed";
  const blueprintTitleSubject =
    configurationMode === "cabinets"
      ? beds.length === 1
        ? "Wardrobe"
        : "Wardrobes"
      : `${bedTitleNoun} ${bedPositionTitle}`;
  const gridSquareSize = blueprintScale * BUILD_RECEIPT_GRID_SQUARE_METERS;
  const gridLegendSquareSize = Math.min(Math.max(gridSquareSize, 22), 32);
  const gridLegendEqualsGap = 12;
  const gridLegendEqualsWidth = 18;
  const gridLegendLabelGap = 8;
  const gridLegendLabelWidth = 80;
  const gridLegendEqualsX = gridLegendSquareSize + gridLegendEqualsGap;
  const gridLegendLabelX =
    gridLegendEqualsX +
    gridLegendEqualsWidth +
    gridLegendLabelGap;
  const gridLegendWidth = gridLegendLabelX + gridLegendLabelWidth;
  const gridLegendX = contentX + contentWidth - gridLegendWidth;
  const gridLegendY = blueprintTitleY - gridLegendSquareSize / 2 - 2;
  const gridLegend = `
    <g transform="translate(${gridLegendX} ${gridLegendY})">
      <rect width="${gridLegendSquareSize}" height="${gridLegendSquareSize}" class="grid-legend-square" />
      <text x="${gridLegendEqualsX}" y="${gridLegendSquareSize / 2 + 8}" class="grid-legend-text">=</text>
      <text x="${gridLegendWidth}" y="${gridLegendSquareSize / 2 + 8}" class="grid-legend-text" text-anchor="end">${BUILD_RECEIPT_GRID_LABEL}</text>
    </g>
  `;
  const gridLines = Array.from({
    length:
      Math.floor(roomWidth / BUILD_RECEIPT_GRID_SQUARE_METERS + 0.0001) + 1,
  })
    .map((_, index) => {
      const x = mapX(
        roomWorldLeft + index * BUILD_RECEIPT_GRID_SQUARE_METERS,
      );

      return `<path d="M ${x} ${blueprintY} V ${blueprintY + blueprintHeight}" class="grid-line" />`;
    })
    .join("") +
    Array.from({
      length:
        Math.floor(roomDepth / BUILD_RECEIPT_GRID_SQUARE_METERS + 0.0001) + 1,
    })
      .map((_, index) => {
        const y = mapZ(
          roomWorldTop + index * BUILD_RECEIPT_GRID_SQUARE_METERS,
        );

        return `<path d="M ${blueprintX} ${y} H ${blueprintX + blueprintWidth}" class="grid-line" />`;
      })
      .join("");
  const rectMarkup = planRects
    .map((rect) => {
      const x = mapX(rect.x1);
      const y = mapZ(rect.z1);
      const width = mapX(rect.x2) - x;
      const height = mapZ(rect.z2) - y;
      const stroke = rect.stroke ?? "#111111";
      const fill = rect.fill ?? "transparent";
      const strokeWidth = rect.strokeWidth ?? 2.4;
      const labelCenterX = x + width / 2;
      const labelCenterY = y + height / 2;
      const shouldRotateFittedLabel = Boolean(rect.fitLabel && height > width);
      const fittedLabelWidth = shouldRotateFittedLabel ? height : width;
      const fittedLabelHeight = shouldRotateFittedLabel ? width : height;
      const fittedLabelTransform = shouldRotateFittedLabel
        ? ` transform="rotate(90 ${labelCenterX} ${labelCenterY})"`
        : "";
      const label = rect.label
        ? rect.fitLabel
          ? `<text x="${labelCenterX}" y="${labelCenterY}" class="plan-label" style="font-size:${getFittedPlanLabelFontSize(
              rect.label,
              fittedLabelWidth,
              fittedLabelHeight,
            )}px" text-anchor="middle" dominant-baseline="middle"${fittedLabelTransform}>${escapeSvgText(rect.label)}</text>`
          : `<text x="${x + width / 2}" y="${y + height / 2 + 6}" class="plan-label" text-anchor="middle">${escapeSvgText(
              rect.label,
            )}</text>`
        : "";

      return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />${label}`;
    })
    .join("");
  const roomDimensionHeaders = ["Wall A", "Wall B/C", "Height"];
  const roomDimensionValues = [
    formatBlueprintMeasurement(roomDimensions.width),
    formatBlueprintMeasurement(roomDimensions.depth),
    formatBlueprintMeasurement(roomDimensions.height),
  ];
  const roomColumnWidth = contentWidth / 3;
  const roomDimensionTable = `
    <text x="${contentX}" y="${roomTableY}" class="table-title">Room dimensions</text>
    <g transform="translate(${contentX} ${roomTableY + 18})">
      <rect width="${contentWidth}" height="84" class="table-outer" />
      <path d="M 0 38 H ${contentWidth}" class="table-line" />
      <path d="M ${roomColumnWidth} 0 V 84" class="table-line" />
      <path d="M ${roomColumnWidth * 2} 0 V 84" class="table-line" />
      ${roomDimensionHeaders
        .map(
          (label, index) =>
            `<text x="${roomColumnWidth * index + roomColumnWidth / 2}" y="25" class="table-head" text-anchor="middle">${label}</text>`,
        )
        .join("")}
      ${roomDimensionValues
        .map(
          (value, index) =>
            `<text x="${roomColumnWidth * index + roomColumnWidth / 2}" y="64" class="table-value" text-anchor="middle">${value}</text>`,
        )
        .join("")}
    </g>
  `;
  const bedColumns = [
    { label: "Piece", width: 230 },
    { label: "Width", width: (contentWidth - 230) / 5 },
    { label: "Depth", width: (contentWidth - 230) / 5 },
    { label: "Height", width: (contentWidth - 230) / 5 },
    { label: "Projection", width: (contentWidth - 230) / 5 },
    { label: "Position", width: (contentWidth - 230) / 5 },
  ];
  const bedColumnOffsets = bedColumns.reduce<number[]>((offsets, column) => {
    offsets.push((offsets[offsets.length - 1] ?? 0) + column.width);

    return offsets;
  }, []);
  const bedRowValues =
    furnitureRows.length > 0
      ? furnitureRows
      : [
          {
            id: "receipt-bed-empty",
            name: "No furniture selected",
            width: "-",
            height: "-",
            depth: "-",
            projection: "-",
            position: "-",
          },
        ];
  const bedTableRowFills = bedRowValues
    .map((row, rowIndex) => {
      if (!row.tint) {
        return "";
      }

      const y =
        BUILD_RECEIPT_BED_TABLE_HEADER_HEIGHT +
        rowIndex * BUILD_RECEIPT_BED_TABLE_ROW_HEIGHT;

      return `<rect x="0" y="${y}" width="${contentWidth}" height="${BUILD_RECEIPT_BED_TABLE_ROW_HEIGHT}" fill="${row.tint}" />`;
    })
    .join("");
  const bedTableRows = bedRowValues
    .map((row, rowIndex) => {
      const y =
        BUILD_RECEIPT_BED_TABLE_HEADER_HEIGHT +
        rowIndex * BUILD_RECEIPT_BED_TABLE_ROW_HEIGHT;
      const values = [
        row.name,
        row.width,
        row.depth,
        row.height,
        row.projection,
        row.position,
      ];

      return `
        <path d="M 0 ${y} H ${contentWidth}" class="table-line" />
        ${values
          .map((value, columnIndex) => {
            const previousOffset =
              columnIndex === 0 ? 0 : bedColumnOffsets[columnIndex - 1];
            const column = bedColumns[columnIndex];
            const x =
              columnIndex === 0
                ? previousOffset + 14
                : previousOffset + column.width / 2;
            const anchor = columnIndex === 0 ? "start" : "middle";

            return `<text x="${x}" y="${y + 31}" class="table-value table-small" text-anchor="${anchor}">${escapeSvgText(
              value,
            )}</text>`;
          })
          .join("")}
      `;
    })
    .join("");
  const bedTable = `
    <text x="${contentX}" y="${bedTableY}" class="table-title">Furniture</text>
    <g transform="translate(${contentX} ${bedTableY + 18})">
      <rect width="${contentWidth}" height="${bedTableHeight - 42}" class="table-outer" />
      ${bedTableRowFills}
      <path d="M 0 ${BUILD_RECEIPT_BED_TABLE_HEADER_HEIGHT} H ${contentWidth}" class="table-line" />
      ${bedColumnOffsets
        .slice(0, -1)
        .map((offset) => `<path d="M ${offset} 0 V ${bedTableHeight - 42}" class="table-line" />`)
        .join("")}
      ${bedColumns
        .map((column, index) => {
          const previousOffset = index === 0 ? 0 : bedColumnOffsets[index - 1];
          const x =
            index === 0 ? previousOffset + 14 : previousOffset + column.width / 2;
          const anchor = index === 0 ? "start" : "middle";

          return `<text x="${x}" y="31" class="table-head table-small" text-anchor="${anchor}">${column.label}</text>`;
        })
        .join("")}
      ${bedTableRows}
      <rect width="${contentWidth}" height="${bedTableHeight - 42}" class="table-outline" />
    </g>
  `;
  const markup = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${imageWidth}" height="${imageHeight}" viewBox="0 0 ${imageWidth} ${imageHeight}">
      <style>
        .grid-line { fill: none; stroke: #d7e4e8; stroke-width: 1; }
        .grid-legend-square { fill: #d7e4e8; fill-opacity: 1; stroke: #b9ced4; stroke-width: 1.4; }
        .grid-legend-text { fill: #111111; font-family: Arial, sans-serif; font-size: 25px; font-weight: 700; }
        .plan-label { fill: #111111; font-family: Arial, sans-serif; font-size: 18px; font-weight: 700; }
        .table-title { fill: #111111; font-family: Arial, sans-serif; font-size: 26px; font-weight: 700; }
        .table-head { fill: #111111; font-family: Arial, sans-serif; font-size: 18px; font-weight: 700; }
        .wall-label { font-size: 22px; }
        .table-value { fill: #111111; font-family: Arial, sans-serif; font-size: 20px; font-weight: 600; }
        .table-small { font-size: 17px; }
        .footer-note { fill: #344238; font-family: Arial, sans-serif; font-size: 17px; font-weight: 600; }
        .table-line { fill: none; stroke: #111111; stroke-width: 1.7; }
        .table-outer { fill: rgba(255,255,255,0.5); stroke: #111111; stroke-width: 2; }
        .table-outline { fill: none; stroke: #111111; stroke-width: 2; }
      </style>
      <rect width="${imageWidth}" height="${imageHeight}" fill="#fdfcf8" />
      <rect x="${blueprintX}" y="${blueprintY}" width="${blueprintWidth}" height="${blueprintHeight}" fill="#f7fbfc" stroke="#111111" stroke-width="3" />
      ${gridLines}
      <rect x="${blueprintX}" y="${blueprintY}" width="${blueprintWidth}" height="${blueprintHeight}" fill="none" stroke="#111111" stroke-width="3" />
      <text x="${contentX + contentWidth / 2}" y="${blueprintTitleY}" class="table-title" text-anchor="middle">Room blueprint - ${blueprintTitleSubject}</text>
      ${gridLegend}
      <text x="${blueprintX + blueprintWidth / 2}" y="${blueprintY - 8}" class="table-head wall-label" text-anchor="middle">Wall A</text>
      ${rectMarkup}
      <text x="${blueprintX + blueprintWidth + 18}" y="${blueprintY + blueprintHeight / 2}" class="table-head wall-label" text-anchor="middle" transform="rotate(90 ${blueprintX + blueprintWidth + 18} ${blueprintY + blueprintHeight / 2})">Wall B</text>
      <text x="${blueprintX - 18}" y="${blueprintY + blueprintHeight / 2}" class="table-head wall-label" text-anchor="middle" transform="rotate(-90 ${blueprintX - 18} ${blueprintY + blueprintHeight / 2})">Wall C</text>
      ${roomDimensionTable}
      ${bedTable}
      <text x="${contentX + contentWidth / 2}" y="${imageHeight - 30}" class="footer-note" text-anchor="middle">Position distance is measured from the left side of the wall</text>
    </svg>
  `.trim();

  return {
    aspectRatio: imageWidth / imageHeight,
    dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`,
    height: imageHeight,
    markup,
    width: imageWidth,
  };
}
