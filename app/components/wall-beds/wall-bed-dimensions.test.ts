import { describe, expect, it } from "vitest";
import { HORIZONTAL_WALL_BED_DIMENSIONS } from "./horizontal-wall-bed/constants";
import { VERTICAL_WALL_BED_DIMENSIONS } from "./vertical-wall-bed/constants";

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
});
