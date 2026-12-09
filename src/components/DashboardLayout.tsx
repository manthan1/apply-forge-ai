import { ReactNode } from "react";
import { AppSidebar } from "./AppSidebar";
import { Footer } from "./Footer";

interface DashboardLayoutProps {
  children: ReactNode;
  /** Page heading. Rendered large at the top of the content column. */
  title?: string;
  description?: string;
  /** Page-level actions, right-aligned beside the heading. */
  actions?: ReactNode;
}

export function DashboardLayout({ children, title, description, actions }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen w-full bg-canvas">
      <AppSidebar />
      <div className="ml-[76px] flex min-h-screen flex-col">
        <main className="flex-1 px-6 py-7 lg:px-8">
          <div className="mx-auto w-full max-w-[1500px] animate-fade-in">
            {(title || actions) && (
              <div className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div className="min-w-0">
                  {title && <h1 className="page-title">{title}</h1>}
                  {description && <p className="page-subtitle">{description}</p>}
                </div>
                {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
              </div>
            )}
            {children}
          </div>
        </main>

        <Footer />
      </div>
    </div>
  );
}
