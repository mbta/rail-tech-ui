import { SVGProps, memo, useId } from "react";
import { className } from "src/util/dom";
interface SVGRProps {
  title?: string;
}

export const SvgComponent = ({
  title,
  direction,
  fill,
  ...props
}: SVGProps<SVGSVGElement> &
  SVGRProps & { direction: "Eastbound" | "Westbound"; fill?: string }) => {
  const id = useId();
  return (
    <svg
      width="18"
      height="25"
      viewBox="0.5 1.25 18 25"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
      className={className([
        direction === "Westbound" ? "rotate-180" : "",
        fill ? "fill-" + fill : "none",
      ])}
    >
      {title ? <title id={id}>{title}</title> : null}
      <path
        d="M5.42808 21.4698H3.29396L3.29396 9.80106C3.29396 8.59632 3.57794 7.52065 4.14589 6.57407C4.7081 5.63322 5.50266 4.8903 6.52956 4.3453C7.55646 3.80603 8.7612 3.5364 10.1438 3.5364C11.5264 3.5364 12.7311 3.80603 13.758 4.3453C14.7849 4.8903 15.5823 5.63322 16.1503 6.57407C16.7125 7.52065 16.9936 8.59632 16.9936 9.80106L16.9936 21.4698H14.8595L14.8595 9.97316C14.8595 9.11264 14.6702 8.34676 14.2915 7.67555C13.9129 7.01007 13.3736 6.48515 12.6737 6.10078C11.9681 5.72215 11.1248 5.53283 10.1438 5.53283C9.16278 5.53283 8.31946 5.72215 7.61382 6.10078C6.90819 6.48515 6.36892 7.01007 5.99603 7.67555C5.61739 8.34676 5.42808 9.11264 5.42808 9.97316L5.42808 21.4698Z"
        fill={fill ?? "black"}
      />
      <path
        d="M4.5 24.0002L0.602886 17.2502H8.39711L4.5 24.0002Z"
        fill={fill ?? "black"}
      />
    </svg>
  );
};
const Memo = memo(SvgComponent);
export { Memo as ShortTurnArrow };
