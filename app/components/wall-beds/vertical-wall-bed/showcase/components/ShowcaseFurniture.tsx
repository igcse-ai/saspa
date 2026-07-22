import { getPositionedCabinets, getSideCabinetCompartmentCount, getSideCabinetHeight } from "../domain/geometry";
import { isSimpleVerticalSideAccessory, isTopCabinet } from "../domain/model";
import { type WallBedConfig } from "../domain/types";
import { Cabinet, CABINET_TOP_LEVEL, OverbedShelf, SideShelf, TopCabinet, VERTICAL_TOP_CABINET_HEIGHT, type VerticalWallBedAddOn } from "@/app/components/wall-beds/vertical-wall-bed/add-ons";
import { isSimpleHorizontalOverbedShelfType, type SimpleHorizontalOverbedShelfType, TOP_WALL_BED_CABINET_OPTION } from "@/app/components/wall-beds/vertical-wall-bed/constants";

export function createCabinetAddOns(
  bed: WallBedConfig,
  areDoorsOpen: boolean,
  showMeasurements: boolean,
  showNames: boolean,
  woodTextureUrl: string,
): VerticalWallBedAddOn[] {
  if (bed.size === "simple" && bed.orientation === "vertical") {
    return bed.cabinets
      .filter(isSimpleVerticalSideAccessory)
      .map((sideAccessory) => ({
        id: `cabinet-${sideAccessory.id}`,
        render: ({ dimensions }) => (
          <SideShelf
            dimensions={dimensions}
            placement={sideAccessory.placement}
            showMeasurements={showMeasurements}
            variant={sideAccessory.simpleAccessory}
            woodTextureUrl={woodTextureUrl}
          />
        ),
      }));
  }

  const sideCabinetAddOns: VerticalWallBedAddOn[] =
    bed.size === "simple"
      ? []
      : getPositionedCabinets(bed).map(
          ({ cabinet, positionX, width }) => ({
            id: `cabinet-${cabinet.id}`,
            render: ({ dimensions }) => (
              <Cabinet
                compartmentCount={getSideCabinetCompartmentCount(bed, cabinet)}
                dimensions={dimensions}
                doorStyle={cabinet.doorStyle}
                doorHinge={cabinet.placement}
                height={getSideCabinetHeight(bed, cabinet)}
                isOpen={areDoorsOpen}
                label={showNames ? cabinet.name : undefined}
                positionX={positionX}
                showMeasurements={showMeasurements}
                standalone={Boolean(bed.standaloneCabinet)}
                variant={cabinet.type}
                width={width}
                woodTextureUrl={woodTextureUrl}
              />
            ),
          }),
        );

  const topCabinet = bed.cabinets.find(isTopCabinet);

  if (!topCabinet) {
    return sideCabinetAddOns;
  }

  if (isSimpleHorizontalOverbedShelfType(topCabinet.type)) {
    const shelfType: SimpleHorizontalOverbedShelfType = topCabinet.type;

    return [
      ...sideCabinetAddOns,
      {
        id: `top-cabinet-${bed.id}`,
        render: ({ dimensions }) => (
          <OverbedShelf
            dimensions={dimensions}
            showMeasurements={showMeasurements}
            variant={shelfType}
            woodTextureUrl={woodTextureUrl}
          />
        ),
      },
    ];
  }

  const topCabinetAddOn: VerticalWallBedAddOn = {
    id: `top-cabinet-${bed.id}`,
    render: ({ dimensions }) => {
      const isStandardOverbed =
        topCabinet.type === TOP_WALL_BED_CABINET_OPTION.id;
      const isHorizontalSingleStandard =
        isStandardOverbed &&
        bed.orientation === "horizontal" &&
        bed.size === "single";
      const isHorizontalBookshelf =
        topCabinet.type === "bookshelf-overbed" &&
        bed.orientation === "horizontal";
      const isHorizontalQueenStandard =
        isStandardOverbed &&
        bed.orientation === "horizontal" &&
        bed.size === "queen";
      const topCabinetHeight =
        bed.orientation === "horizontal"
          ? CABINET_TOP_LEVEL - dimensions.cabinet.height
          : VERTICAL_TOP_CABINET_HEIGHT;
      const outerSeparatorMode =
        !isStandardOverbed ||
        isHorizontalSingleStandard ||
        isHorizontalQueenStandard ||
        bed.orientation !== "horizontal"
          ? undefined
          : bed.size === "single" || bed.size === "twin"
              ? "horizontal"
              : undefined;
      const topCabinetSpans = [
        {
          baseY: dimensions.cabinet.height,
          preferredDoorHinge: undefined,
          positionX: 0,
          width: dimensions.cabinet.width,
        },
        ...(bed.orientation === "vertical"
          ? getPositionedCabinets(bed).map(
              ({ cabinet, positionX, width }) => ({
                baseY: getSideCabinetHeight(bed, cabinet),
                preferredDoorHinge: cabinet.placement,
                positionX,
                width,
              }),
            )
          : []),
      ];

      return (
        <>
          {topCabinetSpans.map((span, index) => (
            <TopCabinet
              key={`top-cabinet-span-${index}`}
              baseY={span.baseY}
              dimensions={dimensions}
              doorCount={
                topCabinet.type === "split-overbed" ||
                isHorizontalSingleStandard
                  ? 4
                  : isHorizontalQueenStandard
                    ? 3
                    : undefined
              }
              hasDoor={topCabinet.doorStyle === "full"}
              height={topCabinetHeight}
              horizontalSeparatorCount={
                isHorizontalBookshelf
                  ? bed.size === "twin"
                    ? 1
                    : 2
                  : isHorizontalSingleStandard
                    ? 2
                    : undefined
              }
              isOpen={areDoorsOpen}
              label={showNames && index === 0 ? topCabinet.name : undefined}
              layout={
                topCabinet.type === "split-overbed"
                  ? "split"
                  : topCabinet.type === "bridge-overbed"
                    ? "bridge"
                    : "standard"
              }
              outerSeparatorMode={outerSeparatorMode}
              positionX={span.positionX}
              preferredDoorHinge={span.preferredDoorHinge}
              separatorCount={
                bed.standaloneCabinet
                  ? span.width >= 0.6
                    ? 1
                    : 0
                  : isHorizontalBookshelf
                  ? 2
                  : isHorizontalSingleStandard
                    ? 1
                  : isHorizontalQueenStandard
                    ? 2
                  : bed.orientation === "horizontal"
                    ? 3
                    : index === 0
                      ? bed.size === "queen"
                        ? 3
                        : bed.size === "twin" || bed.size === "simple"
                          ? 2
                          : 1
                      : undefined
              }
              showHeightMeasurement
              showMeasurements={showMeasurements && index === 0}
              splitCompartmentCount={bed.size === "single" ? 3 : 2}
              width={span.width}
              woodTextureUrl={woodTextureUrl}
            />
          ))}
        </>
      );
    },
  };

  return [...sideCabinetAddOns, topCabinetAddOn];
}
