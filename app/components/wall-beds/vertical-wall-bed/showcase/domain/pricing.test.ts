import { describe, expect, it } from "vitest";
import { createCabinetConfig, createDefaultBed, createStandaloneCabinetGroup } from "./model";
import { createOrderReviewSummary, formatKwdPrice } from "./pricing";

describe("showcase pricing characterization", () => {
  it("preserves base prices, descriptions, children, and totals", () => {
    const single = {
      ...createDefaultBed(1, 0, "single", "wall-a"),
      cabinets: [createCabinetConfig(1, "cabinet-1", "left")],
    };
    const queen = createDefaultBed(2, 0, "queen", "wall-b");
    const standalone = createStandaloneCabinetGroup(3, "cabinet-2", 0, "wall-c");
    const summary = createOrderReviewSummary([single, queen, standalone]);

    expect(summary.totalKwd).toBe(555);
    expect(summary.bedItems[0]).toEqual(
      expect.objectContaining({
        id: "bed-1",
        name: "Bed 1",
        description: "Wall A - Vertical Single",
        basePriceKwd: 225,
        subtotalKwd: 225,
        childItems: [{ id: "cabinet-1", label: "Shelf" }],
      }),
    );
    expect(summary.bedItems[2]).toEqual(
      expect.objectContaining({
        id: "cabinet-3",
        name: "Cabinet 3",
        basePriceKwd: 0,
        subtotalKwd: 0,
      }),
    );
    expect(formatKwdPrice(summary.totalKwd)).toBe("555 KWD");
  });
});
