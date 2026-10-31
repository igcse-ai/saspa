import { type RefObject, useLayoutEffect, useRef } from "react";

type ControlSheetSizingRefs = {
  boundsRef: RefObject<HTMLDivElement | null>;
  sidebarRef: RefObject<HTMLDivElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
  handleRef: RefObject<HTMLButtonElement | null>;
};

export function useControlSheetSizing({
  boundsRef,
  sidebarRef,
  scrollRef,
  handleRef,
}: ControlSheetSizingRefs) {
  const sizesRef = useRef({ collapsed: 0, minimum: 0, maximum: 0 });

  useLayoutEffect(() => {
    const bounds = boundsRef.current;
    const layout = bounds?.closest<HTMLElement>("[data-showcase-layout]");
    const sidebar = sidebarRef.current;
    const scroll = scrollRef.current;
    const handle = handleRef.current;
    if (!layout || !bounds || !sidebar || !scroll || !handle) return;

    let frame: number | null = null;
    let restoreTransitionFrame: number | null = null;
    let knownCards = new Set<HTMLElement>();
    let featuredCard: HTMLElement | null = null;
    let expandedCards = new Set<HTMLElement>();
    let knownCabinets = new Set<string>();
    let hasMeasured = false;
    let focusVersion = 0;
    const baseCardHeights = new Map<string, number>();
    const verticalPadding = (element: HTMLElement) => {
      const style = getComputedStyle(element);
      return parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    };
    const measure = () => {
      const room = scroll.querySelector<HTMLElement>("[data-showcase-room-controls]");
      const furniture = scroll.querySelector<HTMLElement>("[data-showcase-furniture]");
      const actions = sidebar.querySelector<HTMLElement>("[data-showcase-actions]");
      if (!room || !furniture || !actions) return;

      const cards = Array.from(furniture.querySelectorAll<HTMLElement>("[data-showcase-card]"));
      const addedCards = cards.filter((card) => !knownCards.has(card));
      const openCards = cards.filter((card) => card.dataset.collapsed !== "true");
      const newlyExpanded = openCards.filter((card) => !expandedCards.has(card));
      const nextFeatured = addedCards.at(-1) ?? newlyExpanded.at(-1) ??
        (featuredCard && cards.includes(featuredCard) ? featuredCard : cards.at(-1) ?? null);
      const shouldFocusCard = nextFeatured !== featuredCard;
      featuredCard = nextFeatured;
      knownCards = new Set(cards);
      expandedCards = new Set(openCards);

      // Read all attachment IDs, even when a parent bed's body is folded away.
      const cabinetKeys = new Set(cards.flatMap((card) =>
        (card.dataset.cabinetIds ?? "").split(",").filter(Boolean).map((id) => `${card.dataset.showcaseCard}:${id}`),
      ));
      const addedCabinets = new Set([...cabinetKeys].filter((id) => !knownCabinets.has(id)));
      knownCabinets = cabinetKeys;
      const newCabinet = Array.from(furniture.querySelectorAll<HTMLElement>("[data-showcase-cabinet]")).findLast((cabinet) => {
        const owner = cabinet.closest<HTMLElement>("[data-showcase-card]");
        return addedCabinets.has(`${owner?.dataset.showcaseCard}:${cabinet.dataset.showcaseCabinet}`);
      });
      const focusTarget = shouldFocusCard ? featuredCard : newCabinet;
      const shouldSettle = !hasMeasured;
      hasMeasured = true;
      const sheet = handle.parentElement;
      if (shouldSettle && sheet) sheet.dataset.focusingCard = "true";

      const borderHeight = (element: HTMLElement) => {
        const style = getComputedStyle(element);
        return parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      };
      // Cache natural heights so folding cards never moves the sheet stops.
      // Both furniture modes use the same header and first settings row as
      // their sizing baseline; extra options only contribute to the maximum.
      const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const coreHeight = (card: HTMLElement, extent: "full" | "preview" = "full") => {
        const style = getComputedStyle(card);
        const expandedPadding = Number(style.getPropertyValue("--card-expanded-padding-rem")) * rootFontSize;
        const key = `${extent}:${Math.round(card.getBoundingClientRect().width)}:${style.paddingLeft}:${expandedPadding}:${card.dataset.sizingKey}`;
        const cached = baseCardHeights.get(key);
        if (cached !== undefined) return cached;
        const core = card.querySelector<HTMLElement>("[data-showcase-core]");
        const header = core?.querySelector<HTMLElement>("[data-control-header]");
        const primary = core?.querySelector<HTMLElement>("[data-showcase-primary]");
        const addition = card.querySelector<HTMLElement>("[data-showcase-addition]");
        const addButton = addition?.querySelector<HTMLButtonElement>("button");
        const previewFields = Array.from(primary?.querySelectorAll<HTMLElement>("[data-showcase-preview-field]") ?? []);
        const primaryHeight = extent === "full"
          ? primary?.getBoundingClientRect().height ?? 0
          : primary
            ? verticalPadding(primary) + Math.max(0, ...previewFields.map((field) => field.getBoundingClientRect().height))
            : 0;
        const additionHeight = (addButton?.getBoundingClientRect().height ?? 0) + (addition ? verticalPadding(addition) : 0);
        const height = (header?.getBoundingClientRect().height ?? 0) + primaryHeight + additionHeight +
          expandedPadding * 2 + borderHeight(card);
        baseCardHeights.set(key, height);
        return height;
      };
      const scrollGap = parseFloat(getComputedStyle(scroll).rowGap) || 0;
      const cardGap = cards[0]?.parentElement
        ? parseFloat(getComputedStyle(cards[0].parentElement).rowGap) || 0
        : 0;
      const fullCardHeight = (card: HTMLElement) => {
        const cabinets = Array.from(card.querySelectorAll<HTMLElement>("[data-showcase-cabinet]"));
        const cabinetContainer = cabinets[0]?.parentElement;
        const cabinetGap = cabinetContainer ? parseFloat(getComputedStyle(cabinetContainer).rowGap) || 0 : 0;
        return coreHeight(card) + (cabinetContainer ? verticalPadding(cabinetContainer) : 0) +
          cabinets.reduce((height, cabinet) => {
            const header = cabinet.querySelector<HTMLElement>("[data-control-header]");
            const body = cabinet.querySelector<HTMLElement>("[data-showcase-cabinet-body]");
            const style = getComputedStyle(cabinet);
            return height + (header?.getBoundingClientRect().height ?? 0) +
              (body?.getBoundingClientRect().height ?? 0) + verticalPadding(cabinet) +
              borderHeight(cabinet) + (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0);
          }, 0) + Math.max(0, cabinets.length - 1) * cabinetGap;
      };
      const addFurniture = furniture.querySelector<HTMLElement>("[data-showcase-add-furniture]");
      const furnitureGap = parseFloat(getComputedStyle(furniture).rowGap) || 0;
      const emptyExtent = furniture.getBoundingClientRect().bottom - room.getBoundingClientRect().top;
      // Keep room for one and a half cards at the default sheet stop.
      const minimumContent = featuredCard
        ? coreHeight(featuredCard, "preview") * 1.5
        : emptyExtent;
      const expandedContent = cards.length
        ? room.getBoundingClientRect().height + scrollGap +
          cards.reduce((height, card) => height + fullCardHeight(card), 0) +
          Math.max(0, cards.length - 1) * cardGap + furnitureGap +
          (addFurniture?.getBoundingClientRect().height ?? 0)
        : emptyExtent;
      const chrome = handle.getBoundingClientRect().height + verticalPadding(sidebar) +
        verticalPadding(scroll) + actions.getBoundingClientRect().height +
        (sheet ? borderHeight(sheet) : 0);
      const availableHeight = bounds.clientHeight;
      const minimum = Math.min(availableHeight, Math.ceil(chrome + minimumContent));
      // Collapse only the settings viewport; checkout keeps its full height.
      const collapsed = Math.min(minimum, Math.ceil(chrome - verticalPadding(scroll)));
      const maximum = Math.max(minimum, Math.min(availableHeight, Math.ceil(chrome + expandedContent)));
      const previous = sizesRef.current;

      if (collapsed !== previous.collapsed || minimum !== previous.minimum || maximum !== previous.maximum ||
          layout.style.getPropertyValue("--sheet-peek") !== `${minimum}px`) {
        sizesRef.current = { collapsed, minimum, maximum };
        layout.style.setProperty("--sheet-collapsed", `${collapsed}px`);
        layout.style.setProperty("--sheet-peek", `${minimum}px`);
        layout.style.setProperty("--sheet-expanded", `${maximum}px`);
      }
      handle.disabled = maximum - collapsed < 1;
      if (focusTarget) {
        const version = ++focusVersion;
        const animations = [...scroll.getAnimations({ subtree: true }), ...(sheet?.getAnimations() ?? [])]
          .filter((animation) => animation instanceof CSSTransition &&
            ["grid-template-rows", "height"].includes(animation.transitionProperty));
        Promise.all(animations.map((animation) => animation.finished.catch(() => {}))).then(() => {
          if (version !== focusVersion || !focusTarget.isConnected) return;
          scroll.scrollTo({
            top: scroll.scrollTop + focusTarget.getBoundingClientRect().top -
              scroll.getBoundingClientRect().top - parseFloat(getComputedStyle(scroll).paddingTop),
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          });
        });
      } else if (!cards.length) {
        focusVersion += 1;
        scroll.scrollTop = 0;
      }
      if (shouldSettle) {
        if (restoreTransitionFrame !== null) cancelAnimationFrame(restoreTransitionFrame);
        restoreTransitionFrame = requestAnimationFrame(() => {
          restoreTransitionFrame = null;
          if (sheet) delete sheet.dataset.focusingCard;
        });
      }
    };
    const scheduleMeasure = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = null;
        measure();
      });
    };
    const resizeObserver = new ResizeObserver(scheduleMeasure);
    const observeContent = () => {
      resizeObserver.disconnect();
      [bounds, handle, ...sidebar.querySelectorAll<HTMLElement>(
        "[data-showcase-room-controls], [data-showcase-furniture], [data-showcase-card], [data-showcase-core], [data-showcase-actions]",
      )].forEach((element) => resizeObserver.observe(element));
    };
    const mutationObserver = new MutationObserver(() => {
      observeContent();
      scheduleMeasure();
    });

    observeContent();
    mutationObserver.observe(scroll, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-collapsed", "data-cabinet-ids", "data-sizing-key"] });
    const cancelPendingFocus = () => { focusVersion += 1; };
    scroll.addEventListener("pointerdown", cancelPendingFocus);
    scroll.addEventListener("wheel", cancelPendingFocus, { passive: true });
    measure();

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      focusVersion += 1;
      scroll.removeEventListener("pointerdown", cancelPendingFocus);
      scroll.removeEventListener("wheel", cancelPendingFocus);
      if (frame !== null) cancelAnimationFrame(frame);
      if (restoreTransitionFrame !== null) cancelAnimationFrame(restoreTransitionFrame);
      if (handle.parentElement) delete handle.parentElement.dataset.focusingCard;
      layout.style.removeProperty("--sheet-peek");
      layout.style.removeProperty("--sheet-expanded");
      layout.style.removeProperty("--sheet-collapsed");
    };
  }, [boundsRef, handleRef, scrollRef, sidebarRef]);

  return sizesRef;
}
