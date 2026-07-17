import { describe, expect, it } from "vitest";
import {
  HORIZONTAL_WALL_BED_DIMENSIONS,
  SIMPLE_HORIZONTAL_WALL_BED_DIMENSIONS_BY_SIZE,
} from "./horizontal-wall-bed/constants";
import {
  SIMPLE_VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE,
  SIMPLE_WALL_BED_SIZE_OPTIONS,
  VERTICAL_WALL_BED_DIMENSIONS,
} from "./vertical-wall-bed/constants";

describe("wall-bed dimensions", () => {
  it.each([
    ["vertical", VERTICAL_WALL_BED_DIMENSIONS],
    ["horizontal", HORIZONTAL_WALL_BED_DIMENSIONS],
  ])("keeps the standard %s bed aligned when closed", (_name, dimensions) => {
    const closedPanelFrontZ =
      dimensions.hinge.z +
      dimensions.bed.panelCenterZ +
      dimensions.bed.panelThickness / 2;
    const cabinetFrontZ = dimensions.cabinet.depth / 2;

    expect(cabinetFrontZ - closedPanelFrontZ).toBeCloseTo(0.012, 10);
    expect(dimensions.bed.supportThickness).toBeCloseTo(0.024, 10);
  });

  it.each(SIMPLE_WALL_BED_SIZE_OPTIONS)(
    "sizes the $id simple bed frame and legs proportionally",
    ({ id, lengthCm, widthCm }) => {
      const vertical = SIMPLE_VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE[id];
      const horizontal = SIMPLE_HORIZONTAL_WALL_BED_DIMENSIONS_BY_SIZE[id];

      expect(vertical.bed.width).toBeCloseTo(widthCm / 100, 10);
      expect(vertical.bed.length).toBeCloseTo(lengthCm / 100, 10);
      expect(vertical.cabinet.width).toBeCloseTo(vertical.bed.width, 10);
      expect(vertical.leg.width).toBeCloseTo(vertical.bed.width - 0.1, 10);

      expect(horizontal.bed.width).toBeCloseTo(lengthCm / 100, 10);
      expect(horizontal.bed.length).toBeCloseTo(widthCm / 100, 10);
      expect(horizontal.cabinet.width).toBeCloseTo(horizontal.bed.width, 10);
      expect(horizontal.leg.width).toBeCloseTo(horizontal.bed.width - 0.1, 10);
    },
  );
});
