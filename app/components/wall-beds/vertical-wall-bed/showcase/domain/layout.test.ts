import { describe, expect, it } from "vitest";
import { WALL_BED_CABINET_OPTIONS } from "../../constants";
import { createDefaultBed } from "./model";
import { areBedPlacementsValid, getBedPositionBoundsCentimeters } from "./placement";
import { getRoomDimensionLowerBounds } from "./room-layout";
import {
  findNextBedPlacement,
  getBedSizeAvailabilityByOrientation,
  getCabinetPlacementAvailability,
} from "./transitions";
import type { WallBedConfig } from "./types";

const ROOM = { width: 3.2, depth: 3.5, height: 2.7 };

describe("showcase layout characterization", () => {
  it("places sequential beds without producing an invalid layout", () => {
    const first = findNextBedPlacement([], ROOM);
    expect(first).not.toBeNull();

    const firstBed = { ...first!.beds[0], id: 1, name: "Bed 1" };
    const second = findNextBedPlacement([firstBed], ROOM);

    expect(second).not.toBeNull();
    expect(areBedPlacementsValid(second!.beds, ROOM)).toBe(true);
    expect(second!.beds).toHaveLength(2);
    expect(second!.beds[0].wallId).toBe("wall-a");
  });

  it("rejects colliding beds and exposes valid position bounds", () => {
    const first = createDefaultBed(1, 0, "single", "wall-a");
    const colliding = createDefaultBed(2, 0, "single", "wall-a");

    expect(areBedPlacementsValid([first, colliding], ROOM)).toBe(false);
    expect(getBedPositionBoundsCentimeters([first], first, ROOM)).toEqual(
      expect.objectContaining({ min: expect.any(Number), max: expect.any(Number) }),
    );
  });

  it("keeps cabinet and bed-type availability deterministic", () => {
    const bed = createDefaultBed(1, 0, "single", "wall-a");
    const beds: WallBedConfig[] = [bed];
    const cabinetType = WALL_BED_CABINET_OPTIONS[0].id;

    expect(getCabinetPlacementAvailability(beds, bed, ROOM, cabinetType)).toEqual({
      left: true,
      right: true,
      top: true,
    });
    expect(getBedSizeAvailabilityByOrientation(beds, bed, ROOM).vertical.single).toEqual({
      available: true,
      unavailableReason: null,
    });
  });

  it("preserves lower-bound calculations for empty and occupied rooms", () => {
    expect(getRoomDimensionLowerBounds([])).toEqual({
      width: expect.any(Number),
      depth: expect.any(Number),
      height: expect.any(Number),
    });
    const occupied = getRoomDimensionLowerBounds([
      createDefaultBed(1, 0, "queen", "wall-a"),
    ]);
    expect(occupied.width).toBeGreaterThan(1);
    expect(occupied.height).toBeGreaterThan(2);
    expect(occupied.depth).toBeGreaterThan(1);
  });

  it("returns no placement for a physically impossible room", () => {
    expect(
      findNextBedPlacement([], { width: 0.5, depth: 0.5, height: 0.5 }),
    ).toBeNull();
  });
});
