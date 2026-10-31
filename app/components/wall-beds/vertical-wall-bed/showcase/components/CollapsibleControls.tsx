import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { AdaptivePillLabel, ChevronIcon, CloseIcon } from "./ControlPrimitives";
import styles from "./ShowcaseLayout.module.css";

export type CollapseControlProps = {
  isExpanded: boolean;
  onExpandedChange: () => void;
};

// Keep cabinet preferences with the owning bed when its whole card is folded.
export function useCollapsibleItems(ids: number[]) {
  const [state, setState] = useState(() => ({
    ids,
    expandedIds: ids.slice(-1),
  }));
  let current = state;
  if (ids.length !== state.ids.length || ids.some((id, index) => id !== state.ids[index])) {
    const added = ids.filter((id) => !state.ids.includes(id));
    current = {
      ids,
      expandedIds: added.length ? added.slice(-1) : state.expandedIds.filter((id) => ids.includes(id)),
    };
    setState(current);
  }

  return {
    isExpanded: (id: number) => current.expandedIds.includes(id),
    toggle: (id: number) => setState((previous) => ({
      ...previous,
      expandedIds: previous.expandedIds.includes(id)
        ? previous.expandedIds.filter((expandedId) => expandedId !== id)
        : [...previous.expandedIds, id],
    })),
  };
}

type CollapsibleTitleProps = CollapseControlProps & {
  name: string;
  className: string;
};

export function CollapsibleTitle({ name, isExpanded, onExpandedChange, className }: CollapsibleTitleProps) {
  return (
    <div className={`flex min-w-0 items-center justify-center ${className}`} data-control-header>
      <button className="flex min-h-7 min-w-0 max-w-full items-center justify-center gap-1 hover:text-[#22352b] [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0" type="button" aria-label={`${isExpanded ? "Collapse" : "Expand"} ${name}`} aria-expanded={isExpanded} onClick={onExpandedChange}>
        <AdaptivePillLabel text={name} />
        <ChevronIcon direction={isExpanded ? "up" : "down"} />
      </button>
    </div>
  );
}

type RemoveControlProps = {
  name: string;
  onRemove: () => void;
  cabinet?: boolean;
  isExpanded?: boolean;
  // TEMPORARY: lets bed and wardrobe headers use the color dropdown's space for their X.
  inline?: boolean;
};

export function RemoveControl({ name, onRemove, cabinet = false, isExpanded = true, inline = false }: RemoveControlProps) {
  return (
    <button
      data-remove-control
      className={`z-40 flex h-8 w-8 items-center justify-center border-0 bg-transparent text-[#6d5f58] transition-colors hover:text-[#8c4b3f] focus-visible:outline-none [&_svg]:h-4.5 [&_svg]:w-4.5 ${inline ? "relative font-sans text-[0.9rem] leading-[1.2]" : `absolute ${cabinet
        ? `top-[1.125rem] ${isExpanded ? "-right-1" : "right-0"}`
        : isExpanded
          ? "-right-1 -top-1 translate-x-1/2 -translate-y-1/2 desktop-landscape:-right-2 desktop-landscape:-top-2"
          : "right-2 top-1/2 -translate-y-1/2"}`}`}
      type="button"
      aria-label={`Remove ${name}`}
      onClick={onRemove}
    >
      {inline ? (
        // Align the X with the text's capital height while retaining its icon and hit-area sizes.
        <span className="relative h-[1cap] w-4.5">
          <span className="absolute inset-0 flex items-center justify-center">
            <CloseIcon />
          </span>
        </span>
      ) : (
        <CloseIcon />
      )}
    </button>
  );
}

export function AnimatedCollapse({ isExpanded, children }: { isExpanded: boolean; children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    let cancelled = false;
    const root = rootRef.current;
    const animations = root?.getAnimations() ?? [];
    if (root && animations.length) root.dataset.animating = "true";
    Promise.all(animations.map((animation) => animation.finished.catch(() => { }))).then(() => {
      if (cancelled) return;
      if (root) delete root.dataset.animating;
    });
    return () => {
      cancelled = true;
      if (root) delete root.dataset.animating;
    };
  }, [isExpanded]);

  return (
    <div ref={rootRef} className={styles.collapse} data-expanded={isExpanded} inert={!isExpanded} aria-hidden={!isExpanded}>
      {/* Retain natural content height so folding never changes the sheet stops. */}
      <div className={styles.collapseInner}>{children}</div>
    </div>
  );
}
