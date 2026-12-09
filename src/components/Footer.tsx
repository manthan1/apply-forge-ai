import { ArrowUpRight } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col items-center gap-2 px-6 py-4 text-xs text-muted-foreground sm:flex-row sm:justify-between lg:px-8">
        <p>Built by Phaze AI to automate your business.</p>
        <div className="flex items-center gap-4">
          <a
            href="https://www.phazeai.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded text-foreground transition-colors hover:text-primary"
          >
            phazeai.com
            <ArrowUpRight className="size-3" />
          </a>
          <span className="hidden h-3 w-px bg-border sm:block" />
          <span>
            Manthan Jethwani ·{" "}
            <a href="tel:7990700545" className="rounded text-foreground transition-colors hover:text-primary">
              7990700545
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
