import { LucideIcon, TrendingDown, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Tone = "brand" | "success" | "warning" | "danger" | "neutral";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  tone?: Tone;
  /** Short delta, e.g. "+12%" or "3 this week". */
  trend?: string;
  trendDirection?: "up" | "down" | "flat";
  hint?: string;
  /** @deprecated Styling now comes from `tone`. Kept so old call sites still compile. */
  iconColor?: string;
  /** @deprecated Styling now comes from `trendDirection`. */
  trendColor?: string;
}

const TONES: Record<Tone, string> = {
  brand: "bg-primary-subtle text-primary",
  success: "bg-success-subtle text-success",
  warning: "bg-warning-subtle text-warning",
  danger: "bg-destructive-subtle text-destructive",
  neutral: "bg-muted text-muted-foreground",
};

export function MetricCard({
  title,
  value,
  icon: Icon,
  tone = "brand",
  trend,
  trendDirection = "flat",
  hint,
}: MetricCardProps) {
  const TrendIcon = trendDirection === "up" ? TrendingUp : trendDirection === "down" ? TrendingDown : null;

  return (
    <Card className="p-4 transition-colors hover:border-border-strong">
      {/* Label row: the metric name leads, the icon is a quiet marker. */}
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md", TONES[tone])}>
          <Icon className="size-3.5" />
        </span>
      </div>

      {/* The number is the point — give it the weight. */}
      <div className="mt-2.5 flex items-baseline gap-2">
        <span className="tabular text-2xl font-semibold tracking-[-0.025em] text-foreground">{value}</span>
        {trend && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 text-xs font-medium",
              trendDirection === "up" && "text-success",
              trendDirection === "down" && "text-destructive",
              trendDirection === "flat" && "text-muted-foreground",
            )}
          >
            {TrendIcon && <TrendIcon className="size-3" />}
            {trend}
          </span>
        )}
      </div>

      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
}
