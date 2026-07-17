import { describe, expect, it } from "vitest";
import { encodeSceneCode } from "../../scene-code";
import { DEFAULT_BED_TEXTURE_OPTION } from "./constants";
import { createCabinetConfig, createDefaultBed } from "./model";
import {
  createDefaultBuildSceneState,
  createInitialBuildSceneState,
  createSceneCodeState,
} from "./scene-state";

const ROOM = { width: 3.2, depth: 3.5, height: 2.7 };

describe("showcase scene-state adapters", () => {
  it("preserves the default and invalid-code fallback", () => {
    const expected = {
      beds: [],
      configurationMode: null,
      roomDimensions: ROOM,
      textureId: DEFAULT_BED_TEXTURE_OPTION.id,
    };

    expect(createDefaultBuildSceneState()).toEqual(expected);
    expect(createInitialBuildSceneState()).toEqual(expected);
    expect(createInitialBuildSceneState("not-a-scene")).toEqual(expected);
  });

  it("round-trips a configured bed through the route code", () => {
    const bed = {
      ...createDefaultBed(1, 12.5, "single", "wall-a"),
      cabinets: [createCabinetConfig(1, "cabinet-1", "left", 50)],
    };
    const state = createSceneCodeState([bed], "beds", ROOM, "white-oak.jpg");
    const restored = createInitialBuildSceneState(encodeSceneCode(state));

    expect(restored).toEqual({
      beds: [
        {
          ...bed,
          cabinets: [{ ...bed.cabinets[0], name: "Shelf 1" }],
        },
      ],
      configurationMode: "beds",
      roomDimensions: ROOM,
      textureId: "white-oak.jpg",
    });
  });

  it("falls back when an encoded room cannot contain its furniture", () => {
    const bed = createDefaultBed(1, 0, "queen", "wall-a");
    const impossible = createSceneCodeState(
      [bed],
      "beds",
      { width: 0.5, depth: 0.5, height: 0.5 },
      DEFAULT_BED_TEXTURE_OPTION.id,
    );

    expect(createInitialBuildSceneState(encodeSceneCode(impossible))).toEqual(
      createDefaultBuildSceneState(),
    );
  });
});
