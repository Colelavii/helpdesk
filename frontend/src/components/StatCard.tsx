import { Skeleton } from "@/components/ui/skeleton";

// One headline figure on the dashboard. The label sits above the value so a row
// of these reads as a list of questions with answers, and `hint` carries the
// arithmetic behind a derived figure (e.g. which two numbers a percentage came
// from) so it can be checked without a chart. Rendered as a cell of a shared
// row rather than a card of its own: five boxes would outweigh the sentence and
// bar the dashboard leads with.
export default function StatCard({
  label,
  value,
  hint,
  isPending = false,
}: {
  label: string;
  value: string;
  hint?: string;
  isPending?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 px-5 py-4">
      <p className="text-muted-foreground text-sm">{label}</p>
      {isPending ? (
        <Skeleton className="h-8 w-20" />
      ) : (
        <p className="text-2xl font-bold tracking-tight">{value}</p>
      )}
      {isPending ? (
        <Skeleton className="h-4 w-32" />
      ) : (
        // Reserve the line even without a hint, so cells in a row stay the
        // same height whether or not they have one.
        <p className="text-muted-foreground text-xs">{hint ?? " "}</p>
      )}
    </div>
  );
}
