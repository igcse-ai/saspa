import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createCabinetConfig, createDefaultBed, createStandaloneCabinetGroup } from "../domain/model";
import { createBuildReceiptSvg } from "./receipt-model";

const ROOM = { width: 3.2, depth: 3.5, height: 2.7 };

describe("build receipt model", () => {
  it("keeps deterministic dimensions, labels, and SVG output", () => {
    const bed = {
      ...createDefaultBed(1, 12.5, "single", "wall-a"),
      cabinets: [createCabinetConfig(1, "cabinet-1", "left", 50)],
    };
    const receipt = createBuildReceiptSvg([bed], ROOM, "closed");
    const hash = createHash("sha256").update(receipt.markup).digest("hex");

    expect(receipt.width).toBe(980);
    expect(receipt.height).toBeGreaterThan(900);
    expect(receipt.aspectRatio).toBe(receipt.width / receipt.height);
    expect(receipt.dataUrl.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(
      true,
    );
    expect(receipt.markup).toContain("Room blueprint - bed closed");
    expect(receipt.markup).toContain("Bed 1");
    expect(receipt.markup).toContain("Shelf");
    expect(hash).toBe(
      "583ba0800151a6cf780f1c521068b4a10f230f214cad4e390a4fc94ecb16ff30",
    );
  });

  it.each([
    [1, "Wardrobe"],
    [2, "Wardrobes"],
  ])("uses the wardrobe title for %i cabinet groups", (count, title) => {
    const wardrobes = Array.from({ length: count }, (_, index) =>
      createStandaloneCabinetGroup(index + 1, "cabinet-1"),
    );
    const receipt = createBuildReceiptSvg(
      wardrobes,
      ROOM,
      "closed",
      "cabinets",
    );

    expect(receipt.markup).toContain(`Room blueprint - ${title}`);
    expect(receipt.markup).not.toContain("bed closed");
    expect(receipt.markup).not.toContain("bed opened");
  });
});
