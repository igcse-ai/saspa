import { WALL_BED_BASE_PRICE_BY_SIZE_KWD } from "./constants";
import { getCabinetLabel, getOrientationLabel, getSizeLabel, getWallLabel } from "./model";
import { type OrderReviewBedItem, type OrderReviewChildItem, type OrderReviewSummary, type WallBedConfig } from "./types";

export function formatKwdPrice(value: number) {
  return `${value.toLocaleString("en-US")} KWD`;
}

export function getWallBedBasePriceKwd(bed: WallBedConfig) {
  if (bed.standaloneCabinet) {
    return 0;
  }

  return WALL_BED_BASE_PRICE_BY_SIZE_KWD[bed.size];
}

export function createOrderReviewBedItem(bed: WallBedConfig): OrderReviewBedItem {
  const childItems = bed.cabinets.map((cabinet) => ({
    id: `cabinet-${cabinet.id}`,
    label: cabinet.name,
  })) satisfies OrderReviewChildItem[];
  const basePriceKwd = getWallBedBasePriceKwd(bed);
  const description = bed.standaloneCabinet
    ? `${getWallLabel(bed.wallId)} - ${getCabinetLabel(
        bed.standaloneCabinet.type,
      )}, ${bed.standaloneCabinet.height === "tall" ? "240" : "200"} cm high`
    : `${getWallLabel(bed.wallId)} - ${getOrientationLabel(
        bed.orientation,
      )} ${getSizeLabel(bed.size)}`;

  return {
    id: `${bed.standaloneCabinet ? "cabinet" : "bed"}-${bed.id}`,
    name: bed.name,
    description,
    basePriceKwd,
    childItems,
    subtotalKwd: basePriceKwd,
  };
}

export function createOrderReviewSummary(beds: WallBedConfig[]): OrderReviewSummary {
  const bedItems = beds.map(createOrderReviewBedItem);

  return {
    bedItems,
    totalKwd: bedItems.reduce((total, item) => total + item.subtotalKwd, 0),
  };
}

