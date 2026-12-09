import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  className?: string;
  /** Show a leading dot — useful in dense tables where color alone is too subtle. */
  withDot?: boolean;
}

type StatusConfig = { variant: BadgeProps["variant"]; label: string; dot: string };

const STATUS: Record<string, StatusConfig> = {
  new:          { variant: "info",        label: "New",          dot: "bg-info" },
  shortlisted:  { variant: "brand",       label: "Shortlisted",  dot: "bg-primary" },
  interviewing: { variant: "warning",     label: "Interviewing", dot: "bg-warning" },
  offered:      { variant: "success",     label: "Offered",      dot: "bg-success" },
  hired:        { variant: "success",     label: "Hired",        dot: "bg-success" },
  rejected:     { variant: "destructive", label: "Rejected",     dot: "bg-destructive" },
  active:       { variant: "success",     label: "Active",       dot: "bg-success" },
  closed:       { variant: "muted",       label: "Closed",       dot: "bg-muted-foreground" },
  draft:        { variant: "muted",       label: "Draft",        dot: "bg-muted-foreground" },
};

export function StatusBadge({ status, className, withDot = true }: StatusBadgeProps) {
  const key = status?.toLowerCase() ?? "new";
  const config = STATUS[key] ?? { variant: "muted" as const, label: status || "Unknown", dot: "bg-muted-foreground" };

  return (
    <Badge variant={config.variant} className={cn("whitespace-nowrap", className)}>
      {withDot && <span className={cn("size-1.5 shrink-0 rounded-full", config.dot)} aria-hidden="true" />}
      {config.label}
    </Badge>
  );
}
