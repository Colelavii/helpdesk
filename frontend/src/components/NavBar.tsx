import { NavLink, useNavigate } from "react-router-dom";
import { Role } from "@helpdesk/core";
import { signOut, useSession } from "../lib/auth-client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import ThemeMenu from "@/components/ThemeMenu";

function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    "rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    isActive
      ? "bg-secondary text-secondary-foreground font-semibold"
      : "text-muted-foreground hover:text-foreground",
  );
}

export default function NavBar() {
  const navigate = useNavigate();
  const { data: session } = useSession();

  async function handleSignOut() {
    await signOut();
    navigate("/login");
  }

  return (
    <header className="bg-background border-b">
      <div aria-hidden className="airmail-stripe h-1.5" />
      <nav className="flex flex-wrap items-center justify-between gap-4 px-6 py-3">
        <div className="flex flex-wrap items-center gap-6">
          <span className="text-lg font-extrabold tracking-tight">
            Student support
          </span>
          <div className="flex gap-1">
            {/* `end` so the dashboard isn't also active on every other page. */}
            <NavLink to="/" end className={navLinkClass}>
              Dashboard
            </NavLink>
            <NavLink to="/tickets" className={navLinkClass}>
              Tickets
            </NavLink>
            {session?.user.role === Role.admin && (
              <NavLink to="/users" className={navLinkClass}>
                Users
              </NavLink>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ThemeMenu />
          {session && (
            <>
              <span className="text-muted-foreground text-sm">
                {session.user.name}
              </span>
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                Sign out
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
