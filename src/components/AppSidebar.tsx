import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { LayoutDashboard, Briefcase, Users, Plus, LogOut, HelpCircle } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navItems = [
  { title: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { title: "Jobs", path: "/jobs", icon: Briefcase },
  { title: "Candidates", path: "/candidates", icon: Users },
];

/** Icon-only dark rail. Every control is labelled by a tooltip and an aria-label. */
export function AppSidebar() {
  const { user, signOut } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;
  const initials = user?.email ? user.email.slice(0, 2).toUpperCase() : "PA";
  const name = user?.email?.split("@")[0] ?? "HR User";

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-[76px] flex-col items-center gap-2 rounded-r-2xl bg-sidebar py-4">
      {/* Mark */}
      <Link
        to="/dashboard"
        aria-label="Phaze AI home"
        className="mb-2 flex size-10 items-center justify-center rounded-xl bg-sidebar-accent-foreground"
      >
        <span className="text-md font-bold leading-none text-sidebar">P</span>
      </Link>

      {/* Primary action */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            to="/"
            aria-label="Create new job form"
            className={cn(
              "flex size-10 items-center justify-center rounded-xl transition-colors",
              isActive("/")
                ? "bg-brand text-brand-foreground"
                : "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-brand hover:text-brand-foreground",
            )}
          >
            <Plus className="size-5" />
          </Link>
        </TooltipTrigger>
        <TooltipContent side="right">New job form</TooltipContent>
      </Tooltip>

      <span className="my-1 h-px w-8 bg-sidebar-border" />

      {/* Navigation */}
      <nav className="flex flex-1 flex-col items-center gap-1.5">
        {navItems.map((item) => (
          <Tooltip key={item.path}>
            <TooltipTrigger asChild>
              <Link
                to={item.path}
                aria-label={item.title}
                aria-current={isActive(item.path) ? "page" : undefined}
                className={cn("rail-item", isActive(item.path) && "rail-item-active")}
              >
                <item.icon className="size-5" />
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right">{item.title}</TooltipContent>
          </Tooltip>
        ))}
      </nav>

      {/* Support */}
      <Tooltip>
        <TooltipTrigger asChild>
          <a
            href="https://www.phazeai.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Help and support"
            className="rail-item"
          >
            <HelpCircle className="size-5" />
          </a>
        </TooltipTrigger>
        <TooltipContent side="right">Help &amp; support</TooltipContent>
      </Tooltip>

      {/* Account */}
      <Popover>
        <PopoverTrigger asChild>
          <button aria-label="Account menu" className="mt-1 rounded-full focus-visible:ring-offset-sidebar">
            <Avatar className="size-9">
              <AvatarFallback className="bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-56 p-2" align="end" side="right" sideOffset={10}>
          <div className="px-2 pb-2 pt-1">
            <p className="truncate text-base font-semibold text-foreground">{name}</p>
            <p className="truncate text-sm text-muted-foreground">{user?.email ?? "HR Manager"}</p>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start rounded-xl text-destructive hover:bg-destructive-subtle hover:text-destructive"
            onClick={signOut}
          >
            <LogOut />
            Sign out
          </Button>
        </PopoverContent>
      </Popover>
    </aside>
  );
}
