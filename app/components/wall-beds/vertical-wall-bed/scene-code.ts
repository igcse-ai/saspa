import type {
  HorizontalOverbedCabinetType,
  SimpleHorizontalOverbedShelfType,
  SimpleVerticalSideAccessoryType,
  SimpleWallBedSize,
  VerticalWallBedSize,
  WallBedOrientation,
} from "./constants";
import { DEFAULT_SIMPLE_WALL_BED_SIZE } from "./constants";
import type { CabinetDoorStyle, CabinetVariant } from "./add-ons";

export const SCENE_CODE_CABINET_WIDTHS_CM = [
  30, 40, 50, 60, 70, 80, 90, 100,
] as const;

export type SceneCodeMode = "empty" | "beds" | "cabinets";
export type SceneCodeWallId = "wall-a" | "wall-b" | "wall-c";
export type SceneCodeSideCabinetHeight = "tall" | "short";
export type SceneCodeStandaloneCabinetHeight = "normal" | "tall";
export type SceneCodeTopCompartmentCount = 1 | 2 | 3 | 4 | 6 | 7 | 9;

export type SceneCodeSideCabinet = {
  doorStyle: CabinetDoorStyle;
  height: SceneCodeSideCabinetHeight;
  kind: "side-cabinet";
  placement: "left" | "right";
  type: CabinetVariant;
  widthCm: number;
};

export type SceneCodeSimpleVerticalAccessory = {
  kind: "simple-vertical-accessory";
  placement: "left" | "right";
  variant: SimpleVerticalSideAccessoryType;
};

export type SceneCodeTopAttachment = {
  compartmentCount: SceneCodeTopCompartmentCount;
  doorStyle: Exclude<CabinetDoorStyle, "half">;
  kind: "top";
  type: HorizontalOverbedCabinetType;
};

export type SceneCodeAttachment =
  | SceneCodeSideCabinet
  | SceneCodeSimpleVerticalAccessory
  | SceneCodeTopAttachment;

export type SceneCodeBedGroup = {
  attachments: SceneCodeAttachment[];
  kind: "bed";
  offsetCm: number;
  orientation: WallBedOrientation;
  simpleSize: SimpleWallBedSize;
  size: VerticalWallBedSize;
  wallId: SceneCodeWallId;
};

export type SceneCodeStandaloneCabinetGroup = {
  attachments: SceneCodeAttachment[];
  doorStyle: CabinetDoorStyle;
  height: SceneCodeStandaloneCabinetHeight;
  kind: "standalone-cabinet";
  offsetCm: number;
  type: CabinetVariant;
  wallId: SceneCodeWallId;
  widthCm: number;
};

export type SceneCodeGroup =
  | SceneCodeBedGroup
  | SceneCodeStandaloneCabinetGroup;

export type SceneCodeState = {
  groups: SceneCodeGroup[];
  mode: SceneCodeMode;
  roomDimensions: {
    depth: number;
    height: number;
    width: number;
  };
  textureId: string;
};

const SCENE_CODE_ALPHABET =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const SCENE_CODE_MAGIC = 0x5742;
const SCENE_CODE_VERSION = 2;
const LEGACY_SCENE_CODE_VERSION = 1;
const MAX_ROOM_DIMENSION_TENTHS_CM = 10_000;
const OFFSET_BITS = 14;
const OFFSET_BIAS = 1 << (OFFSET_BITS - 1);
const MAX_COLLECTION_LENGTH = 128;
const MAX_TEXTURE_ID_BYTES = 160;

const MODE_VALUES = ["empty", "beds", "cabinets"] as const;
const WALL_VALUES = ["wall-a", "wall-b", "wall-c"] as const;
const ORIENTATION_VALUES = ["vertical", "horizontal"] as const;
const SIZE_VALUES = ["single", "twin", "queen", "simple"] as const;
const SIMPLE_SIZE_VALUES = ["70x170", "80x180", "90x190"] as const satisfies
  readonly SimpleWallBedSize[];
const CABINET_TYPE_VALUES = [
  "cabinet-1",
  "cabinet-2",
  "cabinet-3",
] as const;
const DOOR_STYLE_VALUES = ["none", "half", "full"] as const;
const TOP_TYPE_VALUES = [
  "top-cabinet",
  "bookshelf-overbed",
  "split-overbed",
  "bridge-overbed",
  "wall-shelf",
  "split-wall-shelf",
] as const satisfies readonly HorizontalOverbedCabinetType[];
const TOP_COMPARTMENT_COUNT_VALUES = [1, 2, 3, 4, 6, 7, 9] as const;
const SIMPLE_VERTICAL_ACCESSORY_VALUES = [
  "three-side-shelves",
  "single-side-hanger",
] as const satisfies readonly SimpleVerticalSideAccessoryType[];
const KNOWN_TEXTURE_IDS_V1 = ["White wood.webp"] as const;

class SceneCodeError extends Error {}

class BitWriter {
  private readonly bytes: number[] = [];
  private currentByte = 0;
  private currentBitCount = 0;

  write(value: number, bitCount: number) {
    if (
      !Number.isInteger(value) ||
      bitCount < 1 ||
      bitCount > 24 ||
      value < 0 ||
      value >= 2 ** bitCount
    ) {
      throw new SceneCodeError("Scene value cannot be represented.");
    }

    for (let bit = bitCount - 1; bit >= 0; bit -= 1) {
      this.currentByte = (this.currentByte << 1) | ((value >> bit) & 1);
      this.currentBitCount += 1;

      if (this.currentBitCount === 8) {
        this.bytes.push(this.currentByte);
        this.currentByte = 0;
        this.currentBitCount = 0;
      }
    }
  }

  writeVarUint(value: number) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new SceneCodeError("Scene count is invalid.");
    }

    let remaining = value;

    do {
      let byte = remaining % 128;
      remaining = Math.floor(remaining / 128);

      if (remaining > 0) {
        byte |= 0x80;
      }

      this.write(byte, 8);
    } while (remaining > 0);
  }

  writeString(value: string) {
    const bytes = new TextEncoder().encode(value);

    if (bytes.length === 0 || bytes.length > MAX_TEXTURE_ID_BYTES) {
      throw new SceneCodeError("Scene texture identifier is invalid.");
    }

    this.writeVarUint(bytes.length);
    bytes.forEach((byte) => this.write(byte, 8));
  }

  finish() {
    if (this.currentBitCount > 0) {
      this.bytes.push(this.currentByte << (8 - this.currentBitCount));
    }

    return Uint8Array.from(this.bytes);
  }
}

class BitReader {
  private bitOffset = 0;

  constructor(private readonly bytes: Uint8Array) {}

  read(bitCount: number) {
    if (
      bitCount < 1 ||
      bitCount > 24 ||
      this.bitOffset + bitCount > this.bytes.length * 8
    ) {
      throw new SceneCodeError("Scene code ended unexpectedly.");
    }

    let value = 0;

    for (let bit = 0; bit < bitCount; bit += 1) {
      const absoluteBit = this.bitOffset + bit;
      const byte = this.bytes[Math.floor(absoluteBit / 8)];
      const bitInByte = 7 - (absoluteBit % 8);
      value = value * 2 + ((byte >> bitInByte) & 1);
    }

    this.bitOffset += bitCount;
    return value;
  }

  readVarUint() {
    let result = 0;
    let multiplier = 1;

    for (let byteIndex = 0; byteIndex < 5; byteIndex += 1) {
      const byte = this.read(8);
      result += (byte & 0x7f) * multiplier;

      if ((byte & 0x80) === 0) {
        if (!Number.isSafeInteger(result)) {
          throw new SceneCodeError("Scene count is too large.");
        }

        return result;
      }

      multiplier *= 128;
    }

    throw new SceneCodeError("Scene count is malformed.");
  }

  readString() {
    const length = this.readVarUint();

    if (length < 1 || length > MAX_TEXTURE_ID_BYTES) {
      throw new SceneCodeError("Scene texture identifier is invalid.");
    }

    const bytes = new Uint8Array(length);

    for (let index = 0; index < length; index += 1) {
      bytes[index] = this.read(8);
    }

    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }

  assertOnlyPaddingRemains() {
    while (this.bitOffset < this.bytes.length * 8) {
      if (this.read(1) !== 0) {
        throw new SceneCodeError("Scene code has trailing data.");
      }
    }
  }
}

function getValueIndex<TValue>(
  values: readonly TValue[],
  value: TValue,
  label: string,
) {
  const index = values.indexOf(value);

  if (index < 0) {
    throw new SceneCodeError(`${label} is unsupported.`);
  }

  return index;
}

function getIndexedValue<TValue>(
  values: readonly TValue[],
  index: number,
  label: string,
) {
  const value = values[index];

  if (value === undefined) {
    throw new SceneCodeError(`${label} is invalid.`);
  }

  return value;
}

function writeIndexedValue<TValue>(
  writer: BitWriter,
  values: readonly TValue[],
  value: TValue,
  bitCount: number,
  label: string,
) {
  writer.write(getValueIndex(values, value, label), bitCount);
}

function toTenthsCentimeter(valueMeters: number) {
  const value = Math.round(valueMeters * 1_000);

  if (
    !Number.isFinite(valueMeters) ||
    value < 1 ||
    value > MAX_ROOM_DIMENSION_TENTHS_CM
  ) {
    throw new SceneCodeError("Room dimension is outside the supported range.");
  }

  return value;
}

function writeOffset(writer: BitWriter, offsetCm: number) {
  const tenthsCentimeter = Math.round(offsetCm * 10);
  const encoded = tenthsCentimeter + OFFSET_BIAS;

  if (
    !Number.isFinite(offsetCm) ||
    encoded < 0 ||
    encoded >= 2 ** OFFSET_BITS
  ) {
    throw new SceneCodeError("Furniture position is outside the supported range.");
  }

  writer.write(encoded, OFFSET_BITS);
}

function readOffset(reader: BitReader) {
  return (reader.read(OFFSET_BITS) - OFFSET_BIAS) / 10;
}

function isSafeTextureId(textureId: string) {
  return (
    textureId.length <= MAX_TEXTURE_ID_BYTES &&
    /^[^/\\\0]{1,128}\.(?:jpe?g|png|webp)$/i.test(textureId)
  );
}

function writeTextureId(writer: BitWriter, textureId: string) {
  if (!isSafeTextureId(textureId)) {
    throw new SceneCodeError("Texture identifier is invalid.");
  }

  const knownIndex = KNOWN_TEXTURE_IDS_V1.indexOf(
    textureId as (typeof KNOWN_TEXTURE_IDS_V1)[number],
  );

  if (knownIndex >= 0) {
    writer.writeVarUint(knownIndex + 1);
    return;
  }

  writer.writeVarUint(0);
  writer.writeString(textureId);
}

function readTextureId(reader: BitReader) {
  const knownId = reader.readVarUint();
  const textureId =
    knownId === 0
      ? reader.readString()
      : getIndexedValue(KNOWN_TEXTURE_IDS_V1, knownId - 1, "Texture");

  if (!isSafeTextureId(textureId)) {
    throw new SceneCodeError("Texture identifier is invalid.");
  }

  return textureId;
}

function writeAttachment(writer: BitWriter, attachment: SceneCodeAttachment) {
  if (attachment.kind === "side-cabinet") {
    writer.write(0, 2);
    writer.write(attachment.placement === "right" ? 1 : 0, 1);
    writeIndexedValue(
      writer,
      CABINET_TYPE_VALUES,
      attachment.type,
      2,
      "Cabinet type",
    );
    writeIndexedValue(
      writer,
      SCENE_CODE_CABINET_WIDTHS_CM,
      attachment.widthCm,
      3,
      "Cabinet width",
    );
    writer.write(attachment.height === "short" ? 1 : 0, 1);
    writeIndexedValue(
      writer,
      DOOR_STYLE_VALUES,
      attachment.doorStyle,
      2,
      "Door style",
    );
    return;
  }

  if (attachment.kind === "simple-vertical-accessory") {
    writer.write(1, 2);
    writer.write(attachment.placement === "right" ? 1 : 0, 1);
    writeIndexedValue(
      writer,
      SIMPLE_VERTICAL_ACCESSORY_VALUES,
      attachment.variant,
      1,
      "Side accessory",
    );
    return;
  }

  writer.write(2, 2);
  writeIndexedValue(writer, TOP_TYPE_VALUES, attachment.type, 3, "Top type");
  writeIndexedValue(
    writer,
    DOOR_STYLE_VALUES,
    attachment.doorStyle,
    2,
    "Top door style",
  );
  writeIndexedValue(
    writer,
    TOP_COMPARTMENT_COUNT_VALUES,
    attachment.compartmentCount,
    3,
    "Top compartment count",
  );
}

function readAttachment(reader: BitReader): SceneCodeAttachment {
  const attachmentKind = reader.read(2);

  if (attachmentKind === 0) {
    const placement = reader.read(1) === 1 ? "right" : "left";
    const type = getIndexedValue(
      CABINET_TYPE_VALUES,
      reader.read(2),
      "Cabinet type",
    );
    const widthCm = getIndexedValue(
      SCENE_CODE_CABINET_WIDTHS_CM,
      reader.read(3),
      "Cabinet width",
    );
    const height = reader.read(1) === 1 ? "short" : "tall";
    const doorStyle = getIndexedValue(
      DOOR_STYLE_VALUES,
      reader.read(2),
      "Door style",
    );

    return {
      doorStyle,
      height,
      kind: "side-cabinet",
      placement,
      type,
      widthCm,
    };
  }

  if (attachmentKind === 1) {
    return {
      kind: "simple-vertical-accessory",
      placement: reader.read(1) === 1 ? "right" : "left",
      variant: getIndexedValue(
        SIMPLE_VERTICAL_ACCESSORY_VALUES,
        reader.read(1),
        "Side accessory",
      ),
    };
  }

  if (attachmentKind === 2) {
    const type = getIndexedValue(TOP_TYPE_VALUES, reader.read(3), "Top type");
    const doorStyle = getIndexedValue(
      DOOR_STYLE_VALUES,
      reader.read(2),
      "Top door style",
    );

    if (doorStyle === "half") {
      throw new SceneCodeError("Top cabinet cannot have a half door.");
    }

    return {
      compartmentCount: getIndexedValue(
        TOP_COMPARTMENT_COUNT_VALUES,
        reader.read(3),
        "Top compartment count",
      ),
      doorStyle,
      kind: "top",
      type,
    };
  }

  throw new SceneCodeError("Attachment type is invalid.");
}

function getDefaultTopCompartmentCount(
  group: SceneCodeGroup,
  type: HorizontalOverbedCabinetType,
): SceneCodeTopCompartmentCount {
  if (type === "wall-shelf" || type === "split-wall-shelf") {
    return 3;
  }

  if (type === "bookshelf-overbed") {
    return 9;
  }

  if (type === "bridge-overbed") {
    return 7;
  }

  if (type === "split-overbed") {
    return 4;
  }

  if (group.kind === "standalone-cabinet") {
    return group.widthCm >= 60 ? 2 : 1;
  }

  if (group.orientation === "horizontal") {
    return group.size === "queen" ? 3 : group.size === "single" ? 6 : 4;
  }

  return group.size === "queen" ? 4 : group.size === "single" ? 2 : 3;
}

function isTopTypeAllowed(
  group: SceneCodeGroup,
  type: HorizontalOverbedCabinetType,
) {
  if (group.kind === "standalone-cabinet") {
    return type === "top-cabinet";
  }

  if (group.size === "simple") {
    return (
      group.orientation === "horizontal" &&
      (type === "wall-shelf" || type === "split-wall-shelf")
    );
  }

  if (type === "wall-shelf" || type === "split-wall-shelf") {
    return false;
  }

  if (type === "top-cabinet") {
    return true;
  }

  if (group.orientation !== "horizontal") {
    return false;
  }

  return (
    group.size === "single" ||
    (group.size === "twin" && type === "bookshelf-overbed")
  );
}

function validateSideCabinet(
  group: SceneCodeGroup,
  cabinet: SceneCodeSideCabinet,
) {
  if (
    group.kind === "bed" &&
    (group.size === "simple" ||
      (cabinet.type !== "cabinet-1" &&
        cabinet.widthCm !== 50 &&
        cabinet.widthCm !== 100))
  ) {
    throw new SceneCodeError("Side cabinet combination is invalid.");
  }

  if (
    group.kind === "bed" &&
    (group.orientation === "vertical" || cabinet.type === "cabinet-3") &&
    cabinet.height !== "tall"
  ) {
    throw new SceneCodeError("Side cabinet height is invalid.");
  }

  if (
    cabinet.doorStyle === "half" &&
    (cabinet.type === "cabinet-2" ||
      (group.kind === "bed" &&
        group.orientation === "horizontal" &&
        cabinet.type === "cabinet-1" &&
        cabinet.height === "short"))
  ) {
    throw new SceneCodeError("Side cabinet door style is invalid.");
  }
}

function validateGroup(group: SceneCodeGroup, mode: SceneCodeMode) {
  if (
    (mode === "beds" && group.kind !== "bed") ||
    (mode === "cabinets" && group.kind !== "standalone-cabinet")
  ) {
    throw new SceneCodeError("Scene mode and furniture do not match.");
  }

  if (
    group.kind === "standalone-cabinet" &&
    group.doorStyle === "half" &&
    group.type === "cabinet-2"
  ) {
    throw new SceneCodeError("Standalone cabinet door style is invalid.");
  }

  if (group.attachments.length > MAX_COLLECTION_LENGTH) {
    throw new SceneCodeError("Scene has too many attachments.");
  }

  let topCount = 0;
  const simpleAccessoryPlacements = new Set<string>();

  group.attachments.forEach((attachment) => {
    if (attachment.kind === "side-cabinet") {
      validateSideCabinet(group, attachment);
      return;
    }

    if (attachment.kind === "simple-vertical-accessory") {
      if (
        group.kind !== "bed" ||
        group.orientation !== "vertical" ||
        group.size !== "simple" ||
        simpleAccessoryPlacements.has(attachment.placement)
      ) {
        throw new SceneCodeError("Simple bed accessory is invalid.");
      }

      simpleAccessoryPlacements.add(attachment.placement);
      return;
    }

    topCount += 1;

    if (
      topCount > 1 ||
      !isTopTypeAllowed(group, attachment.type) ||
      attachment.compartmentCount !==
        getDefaultTopCompartmentCount(group, attachment.type) ||
      ((attachment.type === "bookshelf-overbed" ||
        attachment.type === "wall-shelf" ||
        attachment.type === "split-wall-shelf") &&
        attachment.doorStyle !== "none")
    ) {
      throw new SceneCodeError("Top attachment combination is invalid.");
    }
  });
}

function validateSceneState(state: SceneCodeState) {
  if (
    state.groups.length > MAX_COLLECTION_LENGTH ||
    (state.mode === "empty" && state.groups.length !== 0) ||
    (state.mode !== "empty" && state.groups.length === 0)
  ) {
    throw new SceneCodeError("Scene furniture count is invalid.");
  }

  toTenthsCentimeter(state.roomDimensions.width);
  toTenthsCentimeter(state.roomDimensions.depth);
  toTenthsCentimeter(state.roomDimensions.height);

  if (!isSafeTextureId(state.textureId)) {
    throw new SceneCodeError("Texture identifier is invalid.");
  }

  state.groups.forEach((group) => validateGroup(group, state.mode));
}

function crc16Ccitt(bytes: Uint8Array) {
  let crc = 0xffff;

  bytes.forEach((byte) => {
    crc ^= byte << 8;

    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 0x8000) !== 0 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  });

  return crc;
}

function appendChecksum(payload: Uint8Array) {
  const checksum = crc16Ccitt(payload);
  const result = new Uint8Array(payload.length + 2);
  result.set(payload);
  result[payload.length] = checksum >> 8;
  result[payload.length + 1] = checksum & 0xff;
  return result;
}

function verifyAndRemoveChecksum(bytes: Uint8Array) {
  if (bytes.length < 4) {
    throw new SceneCodeError("Scene code is too short.");
  }

  const payload = bytes.slice(0, -2);
  const expected = (bytes[bytes.length - 2] << 8) | bytes[bytes.length - 1];

  if (crc16Ccitt(payload) !== expected) {
    throw new SceneCodeError("Scene checksum does not match.");
  }

  return payload;
}

function bytesToBase62(bytes: Uint8Array) {
  let leadingZeroCount = 0;

  while (leadingZeroCount < bytes.length && bytes[leadingZeroCount] === 0) {
    leadingZeroCount += 1;
  }

  const digits: number[] = [];

  for (let byteIndex = leadingZeroCount; byteIndex < bytes.length; byteIndex += 1) {
    let carry = bytes[byteIndex];

    for (let digitIndex = 0; digitIndex < digits.length; digitIndex += 1) {
      const value = digits[digitIndex] * 256 + carry;
      digits[digitIndex] = value % 62;
      carry = Math.floor(value / 62);
    }

    while (carry > 0) {
      digits.push(carry % 62);
      carry = Math.floor(carry / 62);
    }
  }

  let result = SCENE_CODE_ALPHABET[0].repeat(leadingZeroCount);

  for (let index = digits.length - 1; index >= 0; index -= 1) {
    result += SCENE_CODE_ALPHABET[digits[index]];
  }

  return result;
}

function base62ToBytes(value: string) {
  if (!value || value.length > 2_048) {
    throw new SceneCodeError("Scene code length is invalid.");
  }

  let leadingZeroCount = 0;

  while (
    leadingZeroCount < value.length &&
    value[leadingZeroCount] === SCENE_CODE_ALPHABET[0]
  ) {
    leadingZeroCount += 1;
  }

  const bytes: number[] = [];

  for (let charIndex = leadingZeroCount; charIndex < value.length; charIndex += 1) {
    const digit = SCENE_CODE_ALPHABET.indexOf(value[charIndex]);

    if (digit < 0) {
      throw new SceneCodeError("Scene code contains unsupported characters.");
    }

    let carry = digit;

    for (let byteIndex = 0; byteIndex < bytes.length; byteIndex += 1) {
      const current = bytes[byteIndex] * 62 + carry;
      bytes[byteIndex] = current % 256;
      carry = Math.floor(current / 256);
    }

    while (carry > 0) {
      bytes.push(carry % 256);
      carry = Math.floor(carry / 256);
    }
  }

  const result = new Uint8Array(leadingZeroCount + bytes.length);

  for (let index = 0; index < bytes.length; index += 1) {
    result[result.length - 1 - index] = bytes[index];
  }

  return result;
}

export function encodeSceneCode(state: SceneCodeState) {
  validateSceneState(state);

  const writer = new BitWriter();
  writer.write(SCENE_CODE_MAGIC, 16);
  writer.write(SCENE_CODE_VERSION, 4);
  writeIndexedValue(writer, MODE_VALUES, state.mode, 2, "Scene mode");
  writer.write(toTenthsCentimeter(state.roomDimensions.width), 14);
  writer.write(toTenthsCentimeter(state.roomDimensions.depth), 14);
  writer.write(toTenthsCentimeter(state.roomDimensions.height), 14);
  writeTextureId(writer, state.textureId);
  writer.writeVarUint(state.groups.length);

  state.groups.forEach((group) => {
    writeIndexedValue(writer, WALL_VALUES, group.wallId, 2, "Wall");
    writeOffset(writer, group.offsetCm);

    if (group.kind === "bed") {
      writeIndexedValue(
        writer,
        ORIENTATION_VALUES,
        group.orientation,
        1,
        "Bed orientation",
      );
      writeIndexedValue(writer, SIZE_VALUES, group.size, 2, "Bed size");
      writeIndexedValue(
        writer,
        SIMPLE_SIZE_VALUES,
        group.simpleSize,
        2,
        "Simple bed size",
      );
    } else {
      writeIndexedValue(
        writer,
        CABINET_TYPE_VALUES,
        group.type,
        2,
        "Cabinet type",
      );
      writeIndexedValue(
        writer,
        SCENE_CODE_CABINET_WIDTHS_CM,
        group.widthCm,
        3,
        "Cabinet width",
      );
      writer.write(group.height === "tall" ? 1 : 0, 1);
      writeIndexedValue(
        writer,
        DOOR_STYLE_VALUES,
        group.doorStyle,
        2,
        "Door style",
      );
    }

    writer.writeVarUint(group.attachments.length);
    group.attachments.forEach((attachment) =>
      writeAttachment(writer, attachment),
    );
  });

  return bytesToBase62(appendChecksum(writer.finish()));
}

export function decodeSceneCode(code: string): SceneCodeState | null {
  try {
    const payload = verifyAndRemoveChecksum(base62ToBytes(code));
    const reader = new BitReader(payload);

    if (reader.read(16) !== SCENE_CODE_MAGIC) {
      throw new SceneCodeError("Scene header is invalid.");
    }

    const version = reader.read(4);

    if (
      version !== LEGACY_SCENE_CODE_VERSION &&
      version !== SCENE_CODE_VERSION
    ) {
      throw new SceneCodeError("Scene version is unsupported.");
    }

    const mode = getIndexedValue(MODE_VALUES, reader.read(2), "Scene mode");
    const roomDimensions = {
      width: reader.read(14) / 1_000,
      depth: reader.read(14) / 1_000,
      height: reader.read(14) / 1_000,
    };
    const textureId = readTextureId(reader);
    const groupCount = reader.readVarUint();

    if (groupCount > MAX_COLLECTION_LENGTH) {
      throw new SceneCodeError("Scene has too many furniture groups.");
    }

    const groups: SceneCodeGroup[] = [];

    for (let groupIndex = 0; groupIndex < groupCount; groupIndex += 1) {
      const wallId = getIndexedValue(WALL_VALUES, reader.read(2), "Wall");
      const offsetCm = readOffset(reader);
      let group: SceneCodeGroup;

      if (mode === "beds") {
        const orientation = getIndexedValue(
          ORIENTATION_VALUES,
          reader.read(1),
          "Bed orientation",
        );
        const size = getIndexedValue(SIZE_VALUES, reader.read(2), "Bed size");
        const simpleSize =
          version >= 2
            ? getIndexedValue(
                SIMPLE_SIZE_VALUES,
                reader.read(2),
                "Simple bed size",
              )
            : DEFAULT_SIMPLE_WALL_BED_SIZE;

        group = {
          attachments: [],
          kind: "bed",
          offsetCm,
          orientation,
          simpleSize,
          size,
          wallId,
        };
      } else if (mode === "cabinets") {
        const type = getIndexedValue(
          CABINET_TYPE_VALUES,
          reader.read(2),
          "Cabinet type",
        );
        const widthCm = getIndexedValue(
          SCENE_CODE_CABINET_WIDTHS_CM,
          reader.read(3),
          "Cabinet width",
        );
        const height = reader.read(1) === 1 ? "tall" : "normal";
        const doorStyle = getIndexedValue(
          DOOR_STYLE_VALUES,
          reader.read(2),
          "Door style",
        );

        group = {
          attachments: [],
          doorStyle,
          height,
          kind: "standalone-cabinet",
          offsetCm,
          type,
          wallId,
          widthCm,
        };
      } else {
        throw new SceneCodeError("Empty scenes cannot contain furniture.");
      }

      const attachmentCount = reader.readVarUint();

      if (attachmentCount > MAX_COLLECTION_LENGTH) {
        throw new SceneCodeError("Scene has too many attachments.");
      }

      for (
        let attachmentIndex = 0;
        attachmentIndex < attachmentCount;
        attachmentIndex += 1
      ) {
        group.attachments.push(readAttachment(reader));
      }

      groups.push(group);
    }

    reader.assertOnlyPaddingRemains();

    const state = {
      groups,
      mode,
      roomDimensions,
      textureId,
    } satisfies SceneCodeState;

    validateSceneState(state);
    return state;
  } catch {
    return null;
  }
}
