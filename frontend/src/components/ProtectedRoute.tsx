import { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import * as Sentry from "@sentry/react";
import { useSession } from "../lib/auth-client";

export default function ProtectedRoute() {
  const { data: session, isPending } = useSession();
  const userId = session?.user.id;

  // The id alone: enough to find the account, without shipping an email address.
  useEffect(() => {
    if (!isPending) Sentry.setUser(userId ? { id: userId } : null);
  }, [isPending, userId]);

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />; // if user selects the back button they don't end up in a loop
  }

  return <Outlet />;
}
