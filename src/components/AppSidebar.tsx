import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { LayoutDashboard, Briefcase, Users, Plus, LogOut, ChevronsUpDown } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const navItems = [
  { title: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { title: "Jobs", path: "/jobs", icon: Briefcase },
  { title: "Candidates", path: "/candidates", icon: Users },
];

export function AppSidebar() {
  const { user, signOut } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;
  const initials = user?.email ? user.email.slice(0, 2).toUpperCase() : "PA";
  const name = user?.email?.split("@")[0] ?? "HR User";

  return (
    <aside className="fixed left-0 top-0 z-20 flex h-screen w-[244px] flex-col border-r border-border bg-sidebar">
      {/* Wordmark */}
      <div className="flex h-14 items-center gap-2.5 px-5">
        <div className="flex size-7 items-center justify-center rounded-md bg-primary">
          <span className="text-xs font-bold leading-none text-primary-foreground">P</span>
        </div>
        <span className="text-base font-semibold tracking-[-0.015em] text-foreground">Phaze AI</span>
      </div>

      {/* Primary action */}
      <div className="px-3 pb-4 pt-1">
        <Button asChild className="w-full justify-center">
          <Link to="/">
            <Plus />
            New job form
          </Link>
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3">
        <p className="section-label px-3 pb-1.5 pt-2">Workspace</p>
        <div className="space-y-0.5">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive(item.path) ? "page" : undefined}
              className={cn("nav-item", isActive(item.path) && "nav-item-active")}
            >
              <item.icon className="size-4 shrink-0" />
              {item.title}
            </Link>
          ))}
        </div>
      </nav>

      {/* Account */}
      <div className="border-t border-border p-2">
        <Popover>
          <PopoverTrigger asChild>
            <button className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent">
              <Avatar className="size-7 rounded-md">
                <AvatarFallback className="rounded-md bg-primary-subtle text-2xs font-semibold text-primary">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">{name}</span>
                <span className="block truncate text-xs text-muted-foreground">{user?.email ?? "HR Manager"}</span>
              </span>
              <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-[228px] p-1" align="start" side="top" sideOffset={6}>
            <div className="border-b border-border px-2 py-1.5">
              <p className="truncate text-sm font-medium text-foreground">{name}</p>
              <p className="truncate text-xs text-muted-foreground">HR Manager</p>
            </div>
            <Button
              variant="ghost"
              className="mt-1 w-full justify-start text-destructive hover:bg-destructive-subtle hover:text-destructive"
              onClick={signOut}
            >
              <LogOut />
              Sign out
            </Button>
          </PopoverContent>
        </Popover>
      </div>
    </aside>
  );
}
