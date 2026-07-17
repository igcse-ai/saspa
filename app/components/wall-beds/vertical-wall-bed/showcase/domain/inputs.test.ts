import { describe, expect, it } from "vitest";
import {
  evaluateArithmeticExpression,
  formatOffsetCentimeters,
  normalizeRoomDimensionMeters,
  parseOffsetInput,
  parseRoomDimensionInput,
} from "./inputs";

describe("showcase numeric inputs", () => {
  it.each([
    ["2 + 3 * 4", 14],
    ["(2 + 3) * 4", 20],
    ["1,5x20", 30],
    ["-(-25) + +5", 30],
    [" 90 / 3 ", 30],
  ])("evaluates %s", (expression, expected) => {
    expect(evaluateArithmeticExpression(expression)).toBe(expected);
  });

  it.each(["", "2 +", "1 / 0", "2 ** 3", "hello", "(2 + 3"])(
    "rejects %s",
    (expression) => {
      expect(evaluateArithmeticExpression(expression)).toBeNull();
    },
  );

  it("preserves room and offset normalization behavior", () => {
    expect(normalizeRoomDimensionMeters(3.45678)).toBe(3.457);
    expect(formatOffsetCentimeters(12.3456)).toBe("12");
    expect(parseOffsetInput("")).toBe(0);
    expect(parseOffsetInput("2x25")).toBe(50);
  });

  it("preserves room validation messages and bounds", () => {
    expect(parseRoomDimensionInput("250", 2.5)).toEqual({
      isValid: true,
      isEmpty: false,
      message: "",
      value: 2.5,
    });
    expect(parseRoomDimensionInput("249", 2.5).message).toBe(
      "Needs at least 250 cm.",
    );
    expect(parseRoomDimensionInput("1001", 2.5).message).toBe(
      "Maximum 1000 cm.",
    );
    expect(parseRoomDimensionInput("nope", 2.5).message).toBe(
      "Enter a number.",
    );
  });
});
