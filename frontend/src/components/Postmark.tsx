import { cn } from "@/lib/utils";

const dayFormatter = new Intl.DateTimeFormat(undefined, { day: "numeric" });
const monthFormatter = new Intl.DateTimeFormat(undefined, { month: "short" });
const fullFormatter = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "short",
  day: "numeric",
});

// The date a ticket arrived, drawn as a postmark. Red marks a ticket waiting on
// a person, so the column doubles as a scan for what needs a reply; everything
// else is stamped in quiet ink. The stamp is decoration for sighted users — the
// full date travels alongside it as text, which is what assistive tech (and the
// component tests) read.
export default function Postmark({
  date,
  urgent = false,
  className,
}: {
  date: string;
  urgent?: boolean;
  className?: string;
}) {
  const value = new Date(date);
  const full = fullFormatter.format(value);
  return (
    <time
      dateTime={value.toISOString()}
      title={full}
      className={cn("inline-flex items-center", className)}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-11 -rotate-8 flex-col items-center justify-center rounded-full border-2 leading-none font-bold",
          urgent
            ? "border-destructive text-destructive"
            : "border-muted-foreground/50 text-muted-foreground",
        )}
      >
        <span className="text-sm">{dayFormatter.format(value)}</span>
        <span className="mt-0.5 text-[10px]">
          {monthFormatter.format(value)}
        </span>
      </span>
      <span className="sr-only">{full}</span>
    </time>
  );
}
