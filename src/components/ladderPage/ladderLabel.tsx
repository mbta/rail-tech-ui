import { ReactElement, ReactNode } from "react";
import { CarId, Consist } from "src/data";
import { className } from "src/util/dom";
import { LabelMode } from "./types";
import { BanSvg } from "../icons/Ban";
import { ShortTurnArrow } from "../icons/ShortTurnArrow";

export const LadderLabel = ({
  consist,
  letter,
  color,
  labelMode,
  labelRemap,
  revenue,
  primaryColor = "route",
  routeOnRight,
  highlight = false,
  renderAccessory,
}: {
  consist: Consist;
  letter: string;
  color: string;
  labelMode: LabelMode;
  labelRemap?: (car: CarId) => string;
  revenue: boolean;
  primaryColor?: "route" | "bg";
  routeOnRight?: boolean;
  highlight?: boolean;
  renderAccessory?: () => ReactNode;
}): ReactElement => {
  const direction = routeOnRight ? "Westbound" : "Eastbound";

  return (
    <div
      className={className([
        "flex items-center",
        "h-[2.625rem] p-1.5",
        "rounded-4xl light:border light:border-slate-300 light:shadow-sm",
        revenue
          ? primaryColor === "bg"
            ? "dark:bg-glides-blue-900 light:bg-white"
            : "bg-glides-branch"
          : primaryColor === "bg"
            ? "border-2 border-solid dark:border-glides-gray-400 light:border-glides-gray-500 light:bg-slate-100"
            : "dark:bg-glides-blue-900 light:bg-white",
        color,
        highlight
          ? "ring-glides-branch/50 ring-8 dark:animate-train-label-search-result light:animate-train-label-search-result-light"
          : primaryColor === "route"
            ? "light:ring-1 light:ring-black/30 light:ring-inset"
            : null,
      ])}
    >
      {routeOnRight ? (
        <>
          {renderAccessory !== undefined && renderAccessory()}
          <TrainConsist
            consist={consist}
            n={labelMode === "lead" ? 1 : undefined}
            primaryColor={revenue ? primaryColor : "nonrev"}
            highlight={highlight}
            labelRemap={labelRemap}
          />
          <RouteIcon
            letter={letter}
            revenue={revenue}
            direction={direction}
            primaryColor={primaryColor}
            highlight={highlight}
          />
        </>
      ) : (
        <>
          <RouteIcon
            letter={letter}
            revenue={revenue}
            direction={direction}
            primaryColor={primaryColor}
            highlight={highlight}
          />
          <TrainConsist
            consist={consist}
            n={labelMode === "lead" ? 1 : undefined}
            primaryColor={revenue ? primaryColor : "nonrev"}
            highlight={highlight}
            labelRemap={labelRemap}
          />
          {renderAccessory !== undefined && renderAccessory()}
        </>
      )}
    </div>
  );
};

const RouteIcon = ({
  letter,
  revenue,
  direction,
  primaryColor,
  highlight,
}: {
  letter: string;
  revenue: boolean;
  direction: "Westbound" | "Eastbound";
  primaryColor: "route" | "bg";
  highlight: boolean;
}): ReactElement => {
  if (revenue) {
    if (letter === "short_turn") {
      return (
        <div
          className={className([
            "flex items-center justify-center rounded-full",
            primaryColor === "bg"
              ? "bg-glides-branch dark:text-glides-blue-900 light:text-slate-800"
              : "text-glides-branch dark:bg-glides-blue-700 light:bg-slate-800",
            "h-[1.875rem] w-[1.875rem]",
            highlight
              ? "dark:animate-train-label-search-result-branch light:animate-train-label-search-result-light-branch"
              : null,
          ])}
        >
          <ShortTurnArrow title={"Short Turn Arrow"} direction={direction} />
        </div>
      );
    } else {
      return (
        <p
          className={className([
            "flex items-center justify-center rounded-full text-center font-semibold",
            primaryColor === "bg"
              ? "bg-glides-branch dark:text-glides-blue-900 light:text-slate-800"
              : "text-glides-branch dark:bg-glides-blue-700 light:bg-slate-800",
            "h-[1.875rem] w-[1.875rem]",
            highlight
              ? "dark:animate-train-label-search-result-branch light:animate-train-label-search-result-light-branch"
              : null,
          ])}
        >
          {letter}
        </p>
      );
    }
  } else {
    return (
      <BanSvg
        title={"Non-revenue"}
        className="m-0.5 size-7 fill-glides-gray-300"
      />
    );
  }
};

const TrainConsist = ({
  consist,
  n,
  primaryColor,
  highlight,
  labelRemap,
}: {
  consist: Consist;
  n?: number;
  primaryColor: "route" | "bg" | "nonrev";
  highlight: boolean;
  labelRemap?: (car: CarId) => CarId;
}): ReactElement => (
  <div
    className={className([
      "flex flex-none flex-col items-center justify-center",
      "w-[3.1875rem]",
      primaryColor === "bg"
        ? "dark:text-glides-branch light:text-slate-800"
        : primaryColor === "nonrev"
          ? "dark:text-glides-gray-200 light:text-gray-600"
          : "text-glides-blue-700",
    ])}
  >
    {consist.slice(0, n).map((carId: CarId, index) => (
      <div
        className={className([
          index === 0 ? "font-semibold" : null,
          "leading-none",
          index === 0 ? "text-base" : "text-sm",
          highlight ? "animate-train-label-search-result-car-id" : null,
        ])}
        // TODO: investigate whether we can use car ID here (ensure that
        // duplicate car IDs cannot be passed down)
        /* eslint-disable @eslint-react/no-array-index-key */
        key={index}
      >
        {labelRemap ? labelRemap(carId) : carId}
      </div>
    ))}
  </div>
);
