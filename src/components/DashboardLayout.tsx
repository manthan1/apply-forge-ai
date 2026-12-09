import { ReactNode } from "react";
import { AppSidebar } from "./AppSidebar";
import { Footer } from "./Footer";

interface DashboardLayoutProps {
  children: ReactNode;
  /** Page heading shown in the sticky top bar. */
  title?: string;
  description?: string;
  /** Primary / secondary page actions, right-aligned in the top bar. */
  actions?: ReactNode;
}

export function DashboardLayout({ children, title, description, actions }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen w-full bg-canvas">
      <AppSidebar />
      <div className="ml-[244px] flex min-h-screen flex-col">
        {/* Top bar: page identity on the left, actions on the right. */}
        <header className="sticky top-0 z-10 flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-background/85 px-6 py-3 backdrop-blur-sm lg:px-8">
          <div className="min-w-0 flex-1">
            {title && <h1 className="page-title truncate">{title}</h1>}
            {description && <p className="page-subtitle truncate">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>

        <main className="flex-1 px-6 py-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1400px] animate-fade-in">{children}</div>
        </main>

        <Footer />
      </div>
    </div>
  );
}
