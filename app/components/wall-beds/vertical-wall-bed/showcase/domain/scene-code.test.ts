import { describe, expect, it } from "vitest";
import { decodeSceneCode, encodeSceneCode, type SceneCodeState } from "../../scene-code";
import { getScenePathname } from "../hooks/useSceneUrlSync";

const BED_SCENE: SceneCodeState = {
  mode: "beds",
  roomDimensions: { width: 3.2, depth: 3.5, height: 2.7 },
  textureId: "white-oak.jpg",
  groups: [
    {
      kind: "bed",
      wallId: "wall-a",
      orientation: "vertical",
      simpleSize: "80x180",
      size: "single",
      offsetCm: 12.5,
      attachments: [
        {
          kind: "side-cabinet",
          type: "cabinet-1",
          placement: "left",
          widthCm: 50,
          height: "tall",
          doorStyle: "full",
        },
        {
          kind: "top",
          type: "top-cabinet",
          compartmentCount: 2,
          doorStyle: "full",
        },
      ],
    },
  ],
};

const CABINET_SCENE: SceneCodeState = {
  mode: "cabinets",
  roomDimensions: { width: 4, depth: 3, height: 2.7 },
  textureId: "white-wood.jpg",
  groups: [
    {
      kind: "standalone-cabinet",
      wallId: "wall-c",
      offsetCm: -20,
      type: "cabinet-2",
      widthCm: 100,
      height: "tall",
      doorStyle: "full",
      attachments: [],
    },
  ],
};

describe("scene-code compatibility", () => {
  it("preserves empty and encoded build paths", () => {
    expect(getScenePathname(0, "ignored")).toBe("/design");
    expect(getScenePathname(1, "abc123")).toBe("/design/abc123");
  });

  it.each([
    ["bed", BED_SCENE, "KgsTGqxhQVeDYKYWmOTLPtaoQNbV8mqZ5E8PJjtNsyy"],
    ["cabinet", CABINET_SCENE, "50hEkIMyvHlK4fYdTS12qqoN3svIALFsaCP2ASgQiJ"],
  ])("decodes the legacy %s golden code", (_name, scene, golden) => {
    expect(decodeSceneCode(golden)).toEqual(scene);
  });

  it.each([
    ["bed", BED_SCENE],
    ["cabinet", CABINET_SCENE],
  ])("round trips the current %s scene", (_name, scene) => {
    expect(decodeSceneCode(encodeSceneCode(scene as SceneCodeState))).toEqual(
      scene,
    );
  });

  it.each(["", "not-a-scene", "0", "zzzzzzzzzzzzzzzz"])(
    "rejects invalid code %s",
    (code) => {
      expect(decodeSceneCode(code)).toBeNull();
    },
  );
});
