import { Skeleton } from "@/components/ui/skeleton";

// Placeholder for the conversation pane while the ticket loads. The controls
// pane draws its own placeholder, so this covers only the middle column.
export default function TicketDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-36 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
