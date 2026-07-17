import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useRef,
  useState,
} from "react";
import { shouldIgnoreParameterDragScroll } from "../components/dom-utils";
import type { ParameterDragScrollState } from "../domain/types";

export function useParameterDragScroll() {
  const parameterPanelRef = useRef<HTMLDivElement>(null);
  const parameterDragScrollRef = useRef<ParameterDragScrollState | null>(null);
  const [isParameterDragScrolling, setIsParameterDragScrolling] =
    useState(false);

  const startParameterDragScroll = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (
        event.button !== 0 ||
        event.pointerType === "touch" ||
        shouldIgnoreParameterDragScroll(event.target)
      ) {
        return;
      }

      parameterDragScrollRef.current = {
        pointerId: event.pointerId,
        scrollTop: event.currentTarget.scrollTop,
        startY: event.clientY,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsParameterDragScrolling(true);
    },
    [],
  );

  const moveParameterDragScroll = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const dragScroll = parameterDragScrollRef.current;

      if (!dragScroll || dragScroll.pointerId !== event.pointerId) {
        return;
      }

      const deltaY = event.clientY - dragScroll.startY;

      if (Math.abs(deltaY) > 1) {
        event.preventDefault();
      }

      event.currentTarget.scrollTop = dragScroll.scrollTop - deltaY;
    },
    [],
  );

  const endParameterDragScroll = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const dragScroll = parameterDragScrollRef.current;

      if (!dragScroll || dragScroll.pointerId !== event.pointerId) {
        return;
      }

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      parameterDragScrollRef.current = null;
      setIsParameterDragScrolling(false);
    },
    [],
  );

  return {
    endParameterDragScroll,
    isParameterDragScrolling,
    moveParameterDragScroll,
    parameterPanelRef,
    startParameterDragScroll,
  };
}
