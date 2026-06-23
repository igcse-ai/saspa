"use client";

import { useCallback, useState } from "react";

export function useVerticalWallBedControls(initialOpen = false) {
  const [isOpen, setIsOpen] = useState(initialOpen);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((current) => !current), []);

  return {
    isOpen,
    setIsOpen,
    open,
    close,
    toggle,
  };
}
