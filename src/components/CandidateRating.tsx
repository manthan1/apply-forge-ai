import { CheckCircle2, CircleDashed, HelpCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface CandidateRatingProps {
  vote: string | null;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * A recruiter verdict is three-state (yes / maybe / no), not a 5-point scale —
 * stars implied a precision the data never had. An explicit icon + label reads
 * faster and doesn't lie about granularity.
 */
const VERDICTS = {
  yes:   { label: "Shortlisted",  icon: CheckCircle2,  cls: "text-success" },
  maybe: { label: "Under review", icon: HelpCircle,    cls: "text-warning" },
  no:    { label: "Rejected",     icon: XCircle,       cls: "text-destructive" },
  none:  { label: "Not rated",    icon: CircleDashed,  cls: "text-muted-foreground" },
} as const;

const SIZES = {
  sm: { icon: "size-3.5", text: "text-xs" },
  md: { icon: "size-4", text: "text-sm" },
  lg: { icon: "size-[1.125rem]", text: "text-base" },
} as const;

export function CandidateRating({ vote, showLabel = false, size = "md", className }: CandidateRatingProps) {
  const key = (vote === "yes" || vote === "maybe" || vote === "no" ? vote : "none") as keyof typeof VERDICTS;
  const verdict = VERDICTS[key];
  const Icon = verdict.icon;
  const s = SIZES[size];

  return (
    <span className={cn("inline-flex items-center gap-1.5", verdict.cls, className)} title={verdict.label}>
      <Icon className={cn(s.icon, "shrink-0")} aria-hidden="true" />
      {showLabel ? (
        <span className={cn(s.text, "font-medium")}>{verdict.label}</span>
      ) : (
        <span className="sr-only">{verdict.label}</span>
      )}
    </span>
  );
}
