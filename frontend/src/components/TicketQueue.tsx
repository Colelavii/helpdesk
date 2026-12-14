import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import axios from "axios";
import { TicketStatus, type Ticket, type TicketsQuery } from "@helpdesk/core";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDuration } from "@/lib/format-duration";
import { cn } from "@/lib/utils";

const QUEUE_SIZE = 50;

// Oldest first: the queue is a work list, and the student who has waited
// longest is the next one to answer.
const queueParams: TicketsQuery = {
  status: TicketStatus.open,
  sort: "createdAt",
  order: "asc",
  page: 1,
  pageSize: QUEUE_SIZE,
};

async function fetchQueue(signal: AbortSignal): Promise<Ticket[]> {
  const { data } = await axios.get<{ tickets?: Ticket[] }>("/api/tickets", {
    params: queueParams,
    signal,
  });
  return data.tickets ?? [];
}

function age(createdAt: string) {
  return formatDuration((Date.now() - new Date(createdAt).getTime()) / 60_000);
}

// The left pane of the ticket page: every ticket waiting on an agent, so the
// next one is a click away instead of a trip back to the list.
export default function TicketQueue({ currentId }: { currentId: number }) {
  const { data, isPending, isError } = useQuery({
    queryKey: ["tickets", queueParams],
    queryFn: ({ signal }) => fetchQueue(signal),
  });

  return (
    <nav aria-labelledby="ticket-queue-heading" className="flex flex-col">
      <div className="px-4 pt-4 pb-3">
        <h2 id="ticket-queue-heading" className="font-bold">
          Waiting on an agent
        </h2>
        {data && (
          <p className="text-muted-foreground text-sm">
            {data.length === 0
              ? "Nothing else is waiting."
              : `${data.length}${data.length === QUEUE_SIZE ? "+" : ""} open`}
          </p>
        )}
      </div>

      {isPending ? (
        <div className="space-y-3 px-4 pb-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        // Deliberately not an alert: the queue is a shortcut, the page still
        // works without it, and it sits in a pane hidden on narrow screens.
        <p className="text-muted-foreground px-4 pb-4 text-sm">
          The queue didn&apos;t load. Open tickets are still on the ticket list.
        </p>
      ) : (
        <ul>
          {data.map((ticket) => (
            <li key={ticket.id}>
              <Link
                to={`/tickets/${ticket.id}`}
                aria-current={ticket.id === currentId ? "page" : undefined}
                className={cn(
                  "block border-t px-4 py-3 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
                  ticket.id === currentId
                    ? "bg-secondary"
                    : "hover:bg-muted",
                )}
              >
                <span className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-semibold">
                    {ticket.requesterName}
                  </span>
                  <span className="text-destructive shrink-0 text-xs font-medium">
                    {age(ticket.createdAt)}
                  </span>
                </span>
                <span className="text-muted-foreground mt-0.5 line-clamp-2 text-sm">
                  {ticket.subject}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}
