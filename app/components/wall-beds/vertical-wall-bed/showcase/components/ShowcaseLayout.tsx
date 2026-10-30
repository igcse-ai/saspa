import { useState } from "react";
import type { ShowcaseController } from "../hooks/useShowcaseController";
import { ShowcaseSidebar } from "./ShowcaseSidebar";
import { ShowcaseViewer } from "./ShowcaseViewer";
import styles from "./ShowcaseLayout.module.css";

type ShowcaseLayoutProps = {
  controller: ShowcaseController;
};

export function ShowcaseLayout({ controller }: ShowcaseLayoutProps) {
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false);
  return (
    <div data-showcase-layout data-has-furniture={controller.beds.length > 0} data-sheet-collapsed={isSheetCollapsed} className={styles.layout} data-stacked-controls={controller.configurationMode === "beds" && controller.hasCabinetDoors}>
      <ShowcaseViewer controller={controller} isSheetCollapsed={isSheetCollapsed} />
      <ShowcaseSidebar controller={controller} onCollapsedChange={setIsSheetCollapsed} />
    </div>
  );
}
