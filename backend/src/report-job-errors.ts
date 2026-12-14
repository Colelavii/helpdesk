import * as Sentry from "@sentry/bun";
import type { Job } from "pg-boss";

// pg-boss catches whatever a handler throws and turns it into a retry, so an
// error that fails a job never reaches Sentry's global handlers on its own. This
// reports it and rethrows, leaving the retry/dead-letter behaviour untouched.
//
// Kept out of queue.ts because the specs mock that module wholesale, and a stub
// without this export would break every register*Worker they call.
export function reportJobErrors<T>(
  queue: string,
  handler: (jobs: Job<T>[]) => Promise<void>,
): (jobs: Job<T>[]) => Promise<void> {
  return async (jobs) => {
    try {
      await handler(jobs);
    } catch (error) {
      Sentry.withScope((scope) => {
        scope.setTag("queue", queue);
        scope.setContext("jobs", { ids: jobs.map((job) => job.id) });
        Sentry.captureException(error);
      });
      throw error;
    }
  };
}
