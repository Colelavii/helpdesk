import type { TicketStats } from "@helpdesk/core";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const numberFormatter = new Intl.NumberFormat();

function tickets(count: number) {
  return `${numberFormatter.format(count)} ticket${count === 1 ? "" : "s"}`;
}

// Who has the work: answered by the AI, answered by an agent, or waiting on
// one. Tickets still inside the auto-resolve window (`new`/`processing`) are
// left out — nobody has acted on them yet, and they leave that window within
// seconds.
export function workSplit(stats: TicketStats) {
  return {
    ai: stats.aiResolved,
    agents: Math.max(0, stats.concluded - stats.aiResolved),
    waiting: stats.open,
  };
}

// The dashboard's heading: the split said in a sentence, so the page answers
// "how is support going" before anyone reads a number.
export function WorkSplitHeadline({
  stats,
  isPending,
}: {
  stats?: TicketStats;
  isPending: boolean;
}) {
  if (isPending || !stats) {
    return (
      <div className="space-y-3">
        <h1 className="sr-only">Dashboard</h1>
        <Skeleton className="h-9 w-full max-w-2xl" />
        <Skeleton className="h-5 w-64" />
      </div>
    );
  }

  if (stats.total === 0) {
    return (
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">
          No tickets have arrived yet.
        </h1>
        <p className="text-muted-foreground">
          Student emails appear here once they reach the support inbox.
        </p>
      </div>
    );
  }

  const split = workSplit(stats);
  return (
    <div className="space-y-2">
      <h1 className="max-w-3xl text-3xl leading-tight font-extrabold tracking-tight text-balance">
        {`The AI has answered ${tickets(split.ai)}. Agents have answered ${numberFormatter.format(split.agents)}.`}
      </h1>
      <p className="text-muted-foreground">
        {split.waiting === 0
          ? "Nothing is waiting on an agent right now."
          : `${tickets(split.waiting)} waiting on an agent.`}
      </p>
    </div>
  );
}

const segments = [
  { key: "ai", label: "answered by AI", swatch: "bg-primary" },
  { key: "agents", label: "answered by agents", swatch: "bg-chart-2" },
  { key: "waiting", label: "waiting on an agent", swatch: "bg-destructive" },
] as const;

export function WorkSplitBar({
  stats,
  isPending,
}: {
  stats?: TicketStats;
  isPending: boolean;
}) {
  if (isPending || !stats) return <Skeleton className="h-12 w-full" />;

  const split = workSplit(stats);
  const sum = split.ai + split.agents + split.waiting;
  const description = segments
    .map((s) => `${numberFormatter.format(split[s.key])} ${s.label}`)
    .join(", ");

  return (
    <figure className="space-y-3">
      <div
        role="img"
        aria-label={description}
        className="bg-muted flex h-12 gap-0.5 overflow-hidden rounded-lg"
      >
        {sum > 0 &&
          segments.map(
            (s) =>
              split[s.key] > 0 && (
                <div
                  key={s.key}
                  className={s.swatch}
                  style={{ flexGrow: split[s.key], flexBasis: 0 }}
                />
              ),
          )}
      </div>
      <figcaption aria-hidden className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {segments.map((s) => (
          <span key={s.key} className="flex items-center gap-2">
            <span className={cn("size-3 rounded-sm", s.swatch)} />
            {`${numberFormatter.format(split[s.key])} ${s.label}`}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
