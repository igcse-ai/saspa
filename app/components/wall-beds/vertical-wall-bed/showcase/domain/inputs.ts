import { ROOM_DIMENSION_MAX_METERS } from "./constants";
import { type RoomDimensionValidation } from "./types";

export function formatRoomDimensionInputValue(value: number) {
  const centimeters = value * 100;

  return Number.isInteger(centimeters)
    ? String(centimeters)
    : String(Number(centimeters.toFixed(1)));
}

export function normalizeRoomDimensionMeters(value: number) {
  return Math.round(value * 1_000) / 1_000;
}

export function formatMinimumRoomDimension(value: number) {
  return `${formatRoomDimensionInputValue(value)} cm`;
}

export function createRoomDimensionMinimumMessage(value: number) {
  return `Needs at least ${formatMinimumRoomDimension(value)}.`;
}

export function createRoomDimensionMaximumMessage(value: number) {
  return `Maximum ${formatMinimumRoomDimension(value)}.`;
}

export function roundRoomDimensionMinimum(value: number) {
  return Math.ceil(value * 100) / 100;
}

export function roundOffsetCentimeters(value: number) {
  return Number(value.toFixed(1));
}

export function formatOffsetCentimeters(value: number) {
  return String(Math.round(value));
}

export function evaluateArithmeticExpression(input: string) {
  const expression = input.trim().replace(/,/g, ".").replace(/[xX]/g, "*");
  let index = 0;

  const skipWhitespace = () => {
    while (/\s/.test(expression[index] ?? "")) {
      index += 1;
    }
  };

  const parseNumber = () => {
    skipWhitespace();

    const startIndex = index;
    let hasDigit = false;

    while (/\d/.test(expression[index] ?? "")) {
      hasDigit = true;
      index += 1;
    }

    if (expression[index] === ".") {
      index += 1;

      while (/\d/.test(expression[index] ?? "")) {
        hasDigit = true;
        index += 1;
      }
    }

    if (!hasDigit) {
      return null;
    }

    const value = Number(expression.slice(startIndex, index));

    return Number.isFinite(value) ? value : null;
  };

  const parseExpression = (): number | null => {
    let value = parseTerm();

    if (value === null) {
      return null;
    }

    while (true) {
      skipWhitespace();

      const operator = expression[index];

      if (operator !== "+" && operator !== "-") {
        return value;
      }

      index += 1;

      const nextValue = parseTerm();

      if (nextValue === null) {
        return null;
      }

      value = operator === "+" ? value + nextValue : value - nextValue;
    }
  };

  const parseFactor = (): number | null => {
    skipWhitespace();

    const operator = expression[index];

    if (operator === "+" || operator === "-") {
      index += 1;

      const value = parseFactor();

      return value === null ? null : operator === "-" ? -value : value;
    }

    if (operator === "(") {
      index += 1;

      const value = parseExpression();

      skipWhitespace();

      if (value === null || expression[index] !== ")") {
        return null;
      }

      index += 1;

      return value;
    }

    return parseNumber();
  };

  function parseTerm(): number | null {
    let value = parseFactor();

    if (value === null) {
      return null;
    }

    while (true) {
      skipWhitespace();

      const operator = expression[index];

      if (operator !== "*" && operator !== "/") {
        return value;
      }

      index += 1;

      const nextValue = parseFactor();

      if (nextValue === null || (operator === "/" && nextValue === 0)) {
        return null;
      }

      value = operator === "*" ? value * nextValue : value / nextValue;
    }
  }

  if (!expression) {
    return null;
  }

  const value = parseExpression();

  skipWhitespace();

  return value !== null && index === expression.length && Number.isFinite(value)
    ? value
    : null;
}

export function parseRoomDimensionInput(
  input: string,
  minimumValue: number,
): RoomDimensionValidation {
  const normalizedInput = input.trim();
  const invalidValue = {
    isValid: false,
    isEmpty: false,
    message: "Enter a number.",
    value: 0,
  };

  if (!normalizedInput) {
    return {
      isValid: false,
      isEmpty: false,
      message: createRoomDimensionMinimumMessage(minimumValue),
      value: 0,
    };
  }

  const centimeters = evaluateArithmeticExpression(normalizedInput);

  if (centimeters === null) {
    return invalidValue;
  }

  const value = centimeters / 100;

  if (!Number.isFinite(value) || value <= 0) {
    return invalidValue;
  }

  if (value < minimumValue) {
    return {
      isValid: false,
      isEmpty: false,
      message: createRoomDimensionMinimumMessage(minimumValue),
      value: 0,
    };
  }

  if (value > ROOM_DIMENSION_MAX_METERS) {
    return {
      isValid: false,
      isEmpty: false,
      message: createRoomDimensionMaximumMessage(ROOM_DIMENSION_MAX_METERS),
      value: 0,
    };
  }

  return {
    isValid: true,
    isEmpty: false,
    message: "",
    value,
  };
}

export function parseOffsetInput(input: string) {
  const normalizedInput = input.trim();

  if (!normalizedInput) {
    return 0;
  }

  const value = evaluateArithmeticExpression(normalizedInput);

  return value;
}

