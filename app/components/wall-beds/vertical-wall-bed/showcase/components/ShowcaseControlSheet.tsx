import { type CSSProperties, type PointerEvent, type ReactNode, type RefObject, type SetStateAction, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useControlSheetSizing } from "../hooks/useControlSheetSizing";
import styles from "./ShowcaseLayout.module.css";

const DESKTOP_QUERY = "(min-width: 56rem) and (orientation: landscape)";
function subscribeDesktop(callback: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
const getDesktopSnapshot = () => window.matchMedia(DESKTOP_QUERY).matches;
const getServerDesktopSnapshot = () => false;

type SheetDrag = {
  pointerId: number;
  startY: number;
  startHeight: number;
  startProgress: number;
};

type ShowcaseControlSheetProps = {
  children: ReactNode;
  footer: ReactNode;
  scrollRef: RefObject<HTMLDivElement | null>;
  furnitureIds: number[];
  onCollapsedChange: (isCollapsed: boolean) => void;
};

export function ShowcaseControlSheet({ children, footer, scrollRef, furnitureIds, onCollapsedChange }: ShowcaseControlSheetProps) {
  const contentId = useId();
  const boundsRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const sizesRef = useControlSheetSizing({ boundsRef, sidebarRef, scrollRef, handleRef });
  const dragRef = useRef<SheetDrag | null>(null);
  const didDragRef = useRef(false);
  const isDesktop = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, getServerDesktopSnapshot);
  const [sheetState, setSheetState] = useState(() => ({ furnitureIds, progress: 0 }));
  let progress = sheetState.progress;
  if (furnitureIds.length !== sheetState.furnitureIds.length ||
    furnitureIds.some((id, index) => id !== sheetState.furnitureIds[index])) {
    // Adding furniture reveals a collapsed sheet while preserving its expanded position.
    if (furnitureIds.some((id) => !sheetState.furnitureIds.includes(id))) progress = Math.max(0, progress);
    setSheetState({ furnitureIds, progress });
  }
  const setProgress = (next: SetStateAction<number>) => setSheetState((previous) => ({
    ...previous,
    progress: typeof next === "function" ? next(previous.progress) : next,
  }));
  const [isDragging, setIsDragging] = useState(false);
  const isCompact = progress < 0 && !isDesktop;
  const isCollapsed = progress === -1 && !isDragging && !isDesktop;

  // Update collapsed framing once the sheet has reached its stop, never during a drag.
  useLayoutEffect(() => {
    if (isDragging) return;
    let cancelled = false;
    const animations = (sheetRef.current?.getAnimations() ?? [])
      .filter((animation) => animation instanceof CSSTransition && animation.transitionProperty === "height");
    Promise.all(animations.map((animation) => animation.finished.catch(() => {}))).then(() => {
      if (!cancelled) onCollapsedChange(progress === -1 && !isDesktop);
    });
    return () => { cancelled = true; };
  }, [isDesktop, isDragging, onCollapsedChange, progress]);

  const progressForHeight = (height: number) => {
    const { collapsed, minimum, maximum } = sizesRef.current;
    const bounded = Math.max(collapsed, Math.min(maximum, height));
    return bounded < minimum
      ? (bounded - minimum) / Math.max(1, minimum - collapsed)
      : (bounded - minimum) / Math.max(1, maximum - minimum);
  };

  const finishDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const distance = drag.startY - event.clientY;
    const { collapsed, minimum, maximum } = sizesRef.current;
    const height = drag.startHeight + distance;
    const stops = [{ progress: -1, height: collapsed }, { progress: 0, height: minimum }, { progress: 1, height: maximum }];
    let next = stops.reduce((nearest, stop) => Math.abs(stop.height - height) < Math.abs(nearest.height - height) ? stop : nearest).progress;
    if (event.type === "pointercancel") next = drag.startProgress;
    else if (Math.abs(distance) > 32) {
      next = distance > 0
        ? Math.max(next, Math.min(1, drag.startProgress + 1))
        : Math.min(next, Math.max(-1, drag.startProgress - 1));
    }
    if (next === -1) event.currentTarget.focus({ preventScroll: true });
    setProgress(next);
  };

  return (
    <div className={styles.sheetLayer} data-sheet-state={isDragging ? "dragging" : progress < 0 ? "collapsed" : progress > 0.5 ? "expanded" : "minimum"}>
      <div ref={boundsRef} className={styles.sheetBounds}>
        <aside
          ref={sheetRef}
          className={styles.sheet}
          data-dragging={isDragging}
          data-compact={isCompact}
          data-fully-collapsed={isCollapsed}
          style={{ "--sheet-progress": progress } as CSSProperties}
          aria-label="Furniture configuration"
        >
          <button
            ref={handleRef}
            className={styles.handle}
            type="button"
            aria-label={progress < 0 ? "Show configuration panel" : progress > 0.5 ? "Collapse configuration panel" : "Expand configuration panel"}
            aria-expanded={!isCompact}
            aria-controls={contentId}
            onClick={(event) => {
              if (!didDragRef.current || event.detail === 0) {
                setProgress((value) => value < 0 ? 0 : Number(value < 0.5));
              }
              didDragRef.current = false;
            }}
            onKeyDown={(event) => {
              didDragRef.current = false;
              if (["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
                event.preventDefault();
                setProgress((value) => event.key === "Home" ? -1 : event.key === "End" ? 1 : Math.max(-1, Math.min(1, Math.round(value) + (event.key === "ArrowUp" ? 1 : -1))));
              }
            }}
            onPointerDown={(event) => {
              if (event.pointerType === "mouse" && event.button !== 0) return;
              didDragRef.current = false;
              dragRef.current = {
                pointerId: event.pointerId,
                startY: event.clientY,
                startHeight: sheetRef.current?.getBoundingClientRect().height ?? sizesRef.current.minimum,
                startProgress: Math.round(progress),
              };
              event.currentTarget.setPointerCapture(event.pointerId);
              setIsDragging(true);
            }}
            onPointerMove={(event) => {
              const drag = dragRef.current;
              if (!drag || drag.pointerId !== event.pointerId) return;
              const distance = drag.startY - event.clientY;
              if (Math.abs(distance) > 5) didDragRef.current = true;
              setProgress(progressForHeight(drag.startHeight + distance));
            }}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onLostPointerCapture={finishDrag}
          />
          <div ref={sidebarRef} className={styles.sidebar}>
            <div id={contentId} className={styles.parameterViewport} inert={isCollapsed} aria-hidden={isCollapsed || undefined}>
              {children}
            </div>
            {footer}
          </div>
        </aside>
      </div>
    </div>
  );
}
