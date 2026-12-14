import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import axios from "axios";
import type { TicketWithThread } from "@helpdesk/core";
import BackLink from "@/components/BackLink";
import TicketDetail from "@/components/TicketDetail";
import TicketDetailSkeleton from "@/components/TicketDetailSkeleton";
import ReplyForm from "@/components/ReplyForm";
import UpdateTicket from "@/components/UpdateTicket";
import ErrorMessage from "@/components/ErrorMessage";
import MessageThread from "@/components/MessageThread";
import TicketSummary from "@/components/TicketSummary";
import TicketQueue from "@/components/TicketQueue";
import { Skeleton } from "@/components/ui/skeleton";
import { ticketQueryKey } from "@/lib/query-keys";

async function fetchTicket(
  id: string,
  signal: AbortSignal,
): Promise<TicketWithThread> {
  const { data } = await axios.get<{ ticket: TicketWithThread }>(
    `/api/tickets/${id}`,
    { signal },
  );
  return data.ticket;
}

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();

  const {
    data: ticket,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: ticketQueryKey(id as string),
    queryFn: ({ signal }) => fetchTicket(id as string, signal),
    enabled: id !== undefined,
  });

  const notFound = axios.isAxiosError(error) && error.response?.status === 404;

  return (
    // Three panes on wide screens: the queue, the conversation, the controls.
    // The queue is a shortcut, not the only way around — below xl it drops out
    // and the back link carries navigation on its own.
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[17rem_minmax(0,1fr)_18rem]">
      <aside className="bg-card hidden self-start overflow-hidden rounded-xl border xl:sticky xl:top-6 xl:block xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto">
        <TicketQueue currentId={Number(id)} />
      </aside>

      <div className="min-w-0 space-y-6">
        <BackLink to="/tickets">Back to tickets</BackLink>

        {isPending ? (
          <TicketDetailSkeleton />
        ) : isError ? (
          <ErrorMessage>
            {notFound
              ? "This ticket could not be found."
              : "Unable to load this ticket."}
          </ErrorMessage>
        ) : (
          <>
            <TicketDetail ticket={ticket} />
            <TicketSummary ticket={ticket} />
            <MessageThread ticket={ticket} />
            <ReplyForm ticket={ticket} />
          </>
        )}
      </div>

      {isPending ? (
        <Skeleton className="h-56 w-full" />
      ) : (
        ticket && (
          <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
            <UpdateTicket ticket={ticket} />
          </div>
        )
      )}
    </section>
  );
}
