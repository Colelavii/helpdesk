import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import * as Sentry from "@sentry/react";
import NavBar from "./components/NavBar";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import DashboardPage from "./pages/DashboardPage";
import TicketsPage from "./pages/TicketsPage";
import TicketDetailPage from "./pages/TicketDetailPage";
import UsersPage from "./pages/UsersPage";
import LoginPage from "./pages/LoginPage";
import { useSession } from "./lib/auth-client";

// Lets the tracing integration see the matched route pattern on each navigation.
const SentryRoutes = Sentry.withSentryReactRouterV7Routing(Routes);

function AppLayout() {
  return (
    <div className="min-h-screen bg-muted">
      <NavBar />
      <main className="px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}

function LoginRoute() {
  const { data: session, isPending } = useSession();
  if (isPending) return null;
  if (session) return <Navigate to="/" replace />;
  return <LoginPage />;
}

export default function App() {
  return (
    <SentryRoutes>
      <Route path="/login" element={<LoginRoute />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/tickets/:id" element={<TicketDetailPage />} />
          <Route element={<AdminRoute />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </SentryRoutes>
  );
}
