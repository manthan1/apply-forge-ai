import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BrandHeader } from "@/components/BrandHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Briefcase, Compass, LayoutDashboard, Users } from "lucide-react";

const SUGGESTIONS = [
  { label: "Dashboard", description: "Pipeline overview", to: "/dashboard", icon: LayoutDashboard },
  { label: "Jobs", description: "Your open roles", to: "/jobs", icon: Briefcase },
  { label: "Candidates", description: "Applicants to review", to: "/candidates", icon: Users },
];

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <BrandHeader />

      <main className="flex flex-1 items-center justify-center px-6 py-14 lg:px-8">
        <Card className="w-full max-w-md animate-fade-up">
          <CardContent className="p-6 text-center sm:p-8">
            <span className="mx-auto flex size-10 items-center justify-center rounded-lg bg-primary-subtle text-primary">
              <Compass className="size-5" />
            </span>

            <p className="section-label mt-4">Error 404</p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-foreground">Page not found</h1>
            <p className="mt-2 text-base text-muted-foreground">
              We couldn't find anything at that address. It may have been moved, renamed, or never existed.
            </p>

            <p className="mt-3 truncate rounded-xl bg-surface px-3 py-1.5 font-mono text-xs text-muted-foreground">
              {location.pathname}
            </p>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button asChild>
                <Link to="/dashboard">Go to dashboard</Link>
              </Button>
              <Button variant="outline" onClick={() => navigate(-1)}>
                <ArrowLeft />
                Go back
              </Button>
            </div>

            <div className="mt-6 border-t border-border pt-4 text-left">
              <p className="section-label">Or jump to</p>
              <ul className="mt-2 divide-hairline">
                {SUGGESTIONS.map(({ label, description, to, icon: Icon }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors duration-150 hover:bg-accent"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        <Icon className="size-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-medium text-foreground">{label}</span>
                        <span className="block text-sm text-muted-foreground">{description}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default NotFound;
