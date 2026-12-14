import * as Sentry from "@sentry/bun";
import type { Event } from "@sentry/bun";

// Loaded with `bun --preload` (see package.json), never imported: Sentry has to
// patch express, pg and Prisma before anything else imports them, or their
// spans and errors are silently missed. Without SENTRY_DSN the SDK is inert, so
// dev and the test suite need nothing.

// Query strings are dropped wholesale rather than filtered: the Postmark webhook
// authenticates with `?secret=`, and ticket-list searches can carry a student's
// name. Nothing about a query string is worth that risk in an error report.
const URL_ATTRIBUTES = ["url", "url.full", "url.query", "http.url", "http.target", "http.query"];

function stripQuery(value: unknown): unknown {
  return typeof value === "string" ? value.replace(/\?.*$/, "") : value;
}

function scrubAttributes(data: Record<string, unknown> | undefined): void {
  if (!data) return;
  for (const key of URL_ATTRIBUTES) {
    if (key in data) data[key] = stripQuery(data[key]);
  }
}

function scrubEvent<T extends Event>(event: T): T {
  if (event.request) {
    event.request.url = stripQuery(event.request.url) as string | undefined;
    delete event.request.query_string;
    delete event.request.data;
    delete event.request.cookies;
  }
  scrubAttributes(event.contexts?.trace?.data);
  for (const span of event.spans ?? []) scrubAttributes(span.data);
  for (const crumb of event.breadcrumbs ?? []) scrubAttributes(crumb.data);
  return event;
}

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment:
    process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? "development",
  release: process.env.SENTRY_RELEASE,
  tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0),
  // Ticket bodies, inbound emails and model prompts are all student PII, so
  // every default that would ship request content is turned off explicitly.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: {
      request: { allow: ["content-type", "content-length", "user-agent"] },
      response: false,
    },
    httpBodies: [],
    urlQueryParams: false,
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    stackFrameVariables: false,
  },
  integrations: [Sentry.prismaIntegration()],
  beforeSend: scrubEvent,
  beforeSendTransaction: scrubEvent,
});
