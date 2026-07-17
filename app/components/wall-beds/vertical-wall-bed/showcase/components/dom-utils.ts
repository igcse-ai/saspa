import { OPEN_DROPDOWN_SCROLL_PADDING_PX, PARAMETER_DRAG_SCROLL_IGNORE_SELECTOR } from "../domain/constants";

export function shouldIgnoreParameterDragScroll(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest(PARAMETER_DRAG_SCROLL_IGNORE_SELECTOR))
  );
}

export function getNearestVerticalScrollContainer(element: HTMLElement) {
  let parent = element.parentElement;

  while (parent) {
    const overflowY = window.getComputedStyle(parent).overflowY;

    if (
      overflowY === "auto" ||
      overflowY === "scroll" ||
      overflowY === "overlay"
    ) {
      return parent;
    }

    parent = parent.parentElement;
  }

  return null;
}

export function smoothlyScrollContainerBy(
  scrollContainer: HTMLElement,
  scrollDistance: number,
) {
  const currentScrollTop = scrollContainer.scrollTop;

  // Cancel any completed or interrupted native smooth-scroll operation so a
  // repeated dropdown opening always starts a fresh animation.
  scrollContainer.scrollTo({
    behavior: "auto",
    top: currentScrollTop,
  });

  requestAnimationFrame(() => {
    if (!scrollContainer.isConnected) {
      return;
    }

    scrollContainer.scrollBy({
      behavior: "smooth",
      top: scrollDistance,
    });
  });
}

export function scrollOpenDropdownIntoView(dropdown: HTMLElement | null) {
  if (!dropdown || typeof window === "undefined") {
    return;
  }

  requestAnimationFrame(() => {
    if (!dropdown.isConnected) {
      return;
    }

    const scrollContainer = getNearestVerticalScrollContainer(dropdown);

    if (!scrollContainer) {
      dropdown.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "nearest",
      });

      return;
    }

    const dropdownBounds = dropdown.getBoundingClientRect();
    const containerBounds = scrollContainer.getBoundingClientRect();
    const bottomOverflow =
      dropdownBounds.bottom -
      containerBounds.bottom +
      OPEN_DROPDOWN_SCROLL_PADDING_PX;
    const topOverflow =
      containerBounds.top +
      OPEN_DROPDOWN_SCROLL_PADDING_PX -
      dropdownBounds.top;

    if (bottomOverflow > 0) {
      smoothlyScrollContainerBy(
        scrollContainer,
        Math.ceil(bottomOverflow),
      );

      return;
    }

    if (topOverflow > 0) {
      smoothlyScrollContainerBy(scrollContainer, -Math.ceil(topOverflow));
    }
  });
}

export function scrollOpenFloatingDropdownAboveIntoView(
  trigger: HTMLElement | null,
  dropdown: HTMLElement | null,
  maximumDropdownHeight: number,
) {
  if (!trigger || !dropdown || typeof window === "undefined") {
    return;
  }

  requestAnimationFrame(() => {
    if (!trigger.isConnected || !dropdown.isConnected) {
      return;
    }

    const scrollContainer = getNearestVerticalScrollContainer(trigger);

    if (!scrollContainer) {
      return;
    }

    const triggerBounds = trigger.getBoundingClientRect();
    const containerBounds = scrollContainer.getBoundingClientRect();
    const dropdownHeight = Math.min(
      dropdown.scrollHeight,
      maximumDropdownHeight,
    );
    const intendedDropdownTop = triggerBounds.top - dropdownHeight - 8;
    const topOverflow =
      containerBounds.top +
      OPEN_DROPDOWN_SCROLL_PADDING_PX -
      intendedDropdownTop;

    if (topOverflow > 0) {
      smoothlyScrollContainerBy(scrollContainer, -Math.ceil(topOverflow));
    }
  });
}

