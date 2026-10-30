import { type CSSProperties, type PointerEvent, type ReactNode, type RefObject, type SetStateAction, useId, useRef, useState } from "react";
import { useControlSheetSizing } from "../hooks/useControlSheetSizing";
import styles from "./ShowcaseLayout.module.css";

type SheetDrag = {
  pointerId: number;
  startY: number;
  startProgress: number;
  range: number;
};

type ShowcaseControlSheetProps = {
  children: ReactNode;
  scrollRef: RefObject<HTMLDivElement | null>;
  furnitureIds: number[];
};

export function ShowcaseControlSheet({ children, scrollRef, furnitureIds }: ShowcaseControlSheetProps) {
  const contentId = useId();
  const boundsRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);
  const sizesRef = useControlSheetSizing({ boundsRef, sidebarRef, scrollRef, handleRef });
  const dragRef = useRef<SheetDrag | null>(null);
  const didDragRef = useRef(false);
  const [sheetState, setSheetState] = useState(() => ({ furnitureIds, progress: 0 }));
  let progress = sheetState.progress;
  if (furnitureIds.length !== sheetState.furnitureIds.length ||
      furnitureIds.some((id, index) => id !== sheetState.furnitureIds[index])) {
    if (furnitureIds.some((id) => !sheetState.furnitureIds.includes(id))) progress = 0;
    setSheetState({ furnitureIds, progress });
  }
  const setProgress = (next: SetStateAction<number>) => setSheetState((previous) => ({
    ...previous,
    progress: typeof next === "function" ? next(previous.progress) : next,
  }));
  const [isDragging, setIsDragging] = useState(false);

  const finishDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const distance = drag.startY - event.clientY;
    setProgress(
      event.type === "pointercancel"
        ? Math.round(drag.startProgress)
        : Math.abs(distance) > 32
          ? Number(distance > 0)
          : Math.round(progress),
    );
  };

  return (
    <div className={styles.sheetLayer}>
      <div ref={boundsRef} className={styles.sheetBounds}>
        <aside
          className={styles.sheet}
          data-dragging={isDragging}
          style={{ "--sheet-progress": progress } as CSSProperties}
          aria-label="Furniture configuration"
        >
          <button
            ref={handleRef}
            className={styles.handle}
            type="button"
            aria-label={progress > 0.5 ? "Collapse configuration panel" : "Expand configuration panel"}
            aria-expanded={progress > 0.5}
            aria-controls={contentId}
            onClick={(event) => {
              if (!didDragRef.current || event.detail === 0) {
                setProgress((value) => Number(value < 0.5));
              }
              didDragRef.current = false;
            }}
            onKeyDown={(event) => {
              didDragRef.current = false;
              if (["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
                event.preventDefault();
                setProgress(Number(event.key === "ArrowUp" || event.key === "End"));
              }
            }}
            onPointerDown={(event) => {
              if (event.pointerType === "mouse" && event.button !== 0) return;
              didDragRef.current = false;
              dragRef.current = {
                pointerId: event.pointerId,
                startY: event.clientY,
                startProgress: progress,
                range: Math.max(1, sizesRef.current.maximum - sizesRef.current.minimum),
              };
              event.currentTarget.setPointerCapture(event.pointerId);
              setIsDragging(true);
            }}
            onPointerMove={(event) => {
              const drag = dragRef.current;
              if (!drag || drag.pointerId !== event.pointerId) return;
              const distance = drag.startY - event.clientY;
              if (Math.abs(distance) > 5) didDragRef.current = true;
              setProgress(Math.max(0, Math.min(1, drag.startProgress + distance / drag.range)));
            }}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onLostPointerCapture={finishDrag}
          />
          <div ref={sidebarRef} id={contentId} className={styles.sidebar}>{children}</div>
        </aside>
      </div>
    </div>
  );
}
