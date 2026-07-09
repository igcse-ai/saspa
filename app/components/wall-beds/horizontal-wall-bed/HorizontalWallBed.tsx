"use client";

import type { ComponentProps } from "react";
import { VerticalWallBed } from "../vertical-wall-bed/VerticalWallBed";
import {
  HORIZONTAL_WALL_BED_DIMENSIONS,
  type HorizontalWallBedDimensions,
} from "./constants";

type HorizontalWallBedProps = Omit<
  ComponentProps<typeof VerticalWallBed>,
  "dimensions"
> & {
  dimensions?: HorizontalWallBedDimensions;
};

export function HorizontalWallBed({
  dimensions = HORIZONTAL_WALL_BED_DIMENSIONS,
  ...props
}: HorizontalWallBedProps) {
  return <VerticalWallBed {...props} dimensions={dimensions} />;
}
