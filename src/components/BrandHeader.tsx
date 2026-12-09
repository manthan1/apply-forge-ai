import { Link } from "react-router-dom";

interface BrandHeaderProps {
  /** Right-hand slot — sign-in links, a step counter, etc. */
  actions?: React.ReactNode;
}

/** Header for unauthenticated / public pages (apply form, auth). */
export function BrandHeader({ actions }: BrandHeaderProps) {
  return (
    <header className="w-full border-b border-border bg-background">
      <div className="mx-auto flex h-14 w-full max-w-[1400px] items-center justify-between px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 rounded-md">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary">
            <span className="text-xs font-bold leading-none text-primary-foreground">P</span>
          </span>
          <span className="text-base font-semibold tracking-[-0.015em] text-foreground">Phaze AI</span>
        </Link>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
