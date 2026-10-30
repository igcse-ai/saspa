import type { ShowcaseController } from "../hooks/useShowcaseController";
import { ShowcaseSidebar } from "./ShowcaseSidebar";
import { ShowcaseViewer } from "./ShowcaseViewer";
import styles from "./ShowcaseLayout.module.css";

type ShowcaseLayoutProps = {
  controller: ShowcaseController;
};

export function ShowcaseLayout({ controller }: ShowcaseLayoutProps) {
  return (
    <div data-showcase-layout data-has-furniture={controller.beds.length > 0} className={styles.layout} data-stacked-controls={controller.configurationMode === "beds" && controller.hasCabinetDoors}>
      <ShowcaseViewer controller={controller} />
      <ShowcaseSidebar controller={controller} />
    </div>
  );
}
