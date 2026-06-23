import type { ReactNode } from "react";
import type { VerticalWallBedDimensions } from "../constants";

export type VerticalWallBedAddOnContext = {
  isOpen: boolean;
  dimensions: VerticalWallBedDimensions;
};

export type VerticalWallBedAddOn = {
  id: string;
  render: (context: VerticalWallBedAddOnContext) => ReactNode;
};
