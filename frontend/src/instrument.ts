import { useEffect } from "react";
import * as Sentry from "@sentry/react";
import {
  createRoutesFromChildren,
  matchRoutes,
  useLocation,
  useNavigationType,
} from "react-router-dom";

// Imported first in main.tsx so it is initialised before anything can throw.
// Without VITE_SENTRY_DSN (dev, tests) the SDK is inert. Same-origin requests —
// every `/api` call, via the Vite proxy — carry trace headers by default, so a
// browser transaction and the backend's join up into one trace.
Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? 0),
  integrations: [
    // Names transactions by route pattern (`/tickets/:id`), not by raw URL, so
    // every ticket's page groups together instead of one entry per id.
    Sentry.reactRouterV7BrowserTracingIntegration({
      useEffect,
      useLocation,
      useNavigationType,
      createRoutesFromChildren,
      matchRoutes,
    }),
  ],
});
