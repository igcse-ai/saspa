import { describe, expect, it } from "vitest";
import {
  createOffsetMaximumMessage,
  createOffsetMinimumMessage,
} from "./placement";

describe("bed placement messages", () => {
  it("separates position values from the centimeter unit", () => {
    expect(createOffsetMinimumMessage(25)).toBe("At least 25 cm");
    expect(createOffsetMaximumMessage(175)).toBe("Max 175 cm");
  });
});
