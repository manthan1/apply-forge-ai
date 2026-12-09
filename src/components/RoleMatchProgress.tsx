import { cn } from "@/lib/utils";

interface RoleMatchProgressProps {
  percentage: number;
  className?: string;
  /** Hide the numeric readout when the number is already shown nearby. */
  showValue?: boolean;
}

/** Match score. Color encodes the band so a row scans without reading the number. */
export function RoleMatchProgress({ percentage, className, showValue = true }: RoleMatchProgressProps) {
  const value = Math.max(0, Math.min(100, Math.round(percentage || 0)));
  const band = value >= 75 ? "bg-success" : value >= 50 ? "bg-warning" : "bg-destructive";
  const text = value >= 75 ? "text-success" : value >= 50 ? "text-warning" : "text-destructive";

  return (
    <div className={cn("flex w-full max-w-[180px] items-center gap-2.5", className)}>
      <div
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Role match"
      >
        <div className={cn("h-full rounded-full transition-[width] duration-500 ease-out-quint", band)} style={{ width: `${value}%` }} />
      </div>
      {showValue && <span className={cn("tabular w-9 shrink-0 text-right text-xs font-semibold", text)}>{value}%</span>}
    </div>
  );
}
