import {
  type ColumnDef,
  type OnChangeFn,
  type PaginationState,
  type SortingState,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Search,
  X,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TextLink } from "@/components/ui/link";
import Postmark from "@/components/Postmark";
import { cn } from "@/lib/utils";
import {
  TicketStatus,
  TicketCategory,
  ticketSearchMaxLength,
  type Ticket,
} from "@helpdesk/core";

export interface TicketFilters {
  status?: TicketStatus;
  category?: TicketCategory;
  search?: string;
}

const SKELETON_ROWS = 5;

// Status badge styling — distinct semantic colour per state. Exported so the
// ticket detail page renders the status identically. `open` is the only one in
// postmark red: it is the one state that is waiting on a person.
export const statusVariant: Record<
  TicketStatus,
  React.ComponentProps<typeof Badge>["variant"]
> = {
  // `new` and `processing` are the auto-resolve window. They're filtered out of
  // the default list, so these only show when someone filters for them
  // explicitly — muted, because neither is an agent's to act on.
  new: "outline",
  processing: "ghost",
  open: "destructive",
  resolved: "secondary",
  closed: "outline",
};

// Column ids match `ticketSortFields` in @helpdesk/core so a header's id is
// exactly the `sort` param the server orders by. Received leads, as the
// postmark on an envelope does.
const columns: ColumnDef<Ticket>[] = [
  {
    id: "createdAt",
    accessorKey: "createdAt",
    header: "Received",
    size: 96,
    cell: ({ row }) => (
      <Postmark
        date={row.original.createdAt}
        urgent={row.original.status === TicketStatus.open}
      />
    ),
  },
  {
    id: "requesterName",
    header: "Requester",
    cell: ({ row }) => (
      <span className="flex flex-col">
        <span className="font-semibold">{row.original.requesterName}</span>
        <span className="text-muted-foreground text-xs">
          {row.original.requesterEmail}
        </span>
      </span>
    ),
  },
  {
    id: "subject",
    accessorKey: "subject",
    header: "Subject",
    cell: ({ row }) => (
      // The link stretches over its whole row (the row is `relative`), so a
      // click anywhere opens the ticket while the row stays one link for
      // keyboards and screen readers, and open-in-new-tab still works.
      <TextLink
        to={`/tickets/${row.original.id}`}
        className="font-medium after:absolute after:inset-0 focus-visible:outline-none"
      >
        {row.original.subject}
      </TextLink>
    ),
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Badge variant={statusVariant[row.original.status]}>
        {row.original.status}
      </Badge>
    ),
  },
  {
    id: "category",
    accessorKey: "category",
    header: "Category",
    cell: ({ row }) => (
      <span className="capitalize text-muted-foreground">
        {row.original.category ?? "—"}
      </span>
    ),
  },
];

const EMPTY: Ticket[] = [];

// A sentinel value used by the Select components to represent "no filter"
// (Select requires a string value; empty string maps to `undefined` on output).
const ALL = "__all__";

export default function TicketsTable({
  tickets,
  isPending = false,
  sorting,
  onSortingChange,
  filters,
  onFiltersChange,
  pagination,
  onPaginationChange,
  pageCount,
  total,
}: {
  tickets?: Ticket[];
  isPending?: boolean;
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
  filters: TicketFilters;
  onFiltersChange: (f: TicketFilters) => void;
  pagination: PaginationState;
  onPaginationChange: OnChangeFn<PaginationState>;
  pageCount: number;
  total: number;
}) {
  const table = useReactTable({
    data: tickets ?? EMPTY,
    columns,
    state: { sorting, pagination },
    onSortingChange,
    onPaginationChange,
    manualSorting: true, // the server does the sorting
    manualPagination: true, // the server does the paging (skip/take)
    pageCount,
    getCoreRowModel: getCoreRowModel(),
  });

  const hasActiveFilter = Boolean(
    filters.status ?? filters.category ?? filters.search,
  );

  return (
    <div className="space-y-3">
      {/* ── Filter bar ──────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Search input — value is the live (undebounced) input; debouncing
            is handled in TicketsPage so the input stays responsive. */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search tickets…"
            aria-label="Search tickets"
            maxLength={ticketSearchMaxLength}
            value={filters.search ?? ""}
            onChange={(e) =>
              onFiltersChange({ ...filters, search: e.target.value || undefined })
            }
            className="h-8 w-64 pl-8 text-sm"
          />
        </div>

        <Select
          value={filters.status ?? ALL}
          onValueChange={(v) =>
            onFiltersChange({
              ...filters,
              status: v === ALL ? undefined : (v as TicketStatus),
            })
          }
        >
          <SelectTrigger
            size="sm"
            className="w-36"
            aria-label="Filter by status"
          >
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {Object.values(TicketStatus).map((status) => (
              <SelectItem key={status} value={status} className="capitalize">
                {status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.category ?? ALL}
          onValueChange={(v) =>
            onFiltersChange({
              ...filters,
              category: v === ALL ? undefined : (v as TicketCategory),
            })
          }
        >
          <SelectTrigger
            size="sm"
            className="w-40"
            aria-label="Filter by category"
          >
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {Object.values(TicketCategory).map((category) => (
              <SelectItem
                key={category}
                value={category}
                className="capitalize"
              >
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilter && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onFiltersChange({})}
            className="h-8 gap-1 text-muted-foreground"
            aria-label="Clear all filters"
          >
            <X className="size-3.5" />
            Clear
          </Button>
        )}
      </div>

      {/* ── Table ────────────────────────────────────────────────────────── */}
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                const Icon =
                  sorted === "asc"
                    ? ArrowUp
                    : sorted === "desc"
                      ? ArrowDown
                      : ChevronsUpDown;
                return (
                  // Only the stamp column declares a size; the rest share what is left.
                  <TableHead
                    key={header.id}
                    style={{ width: header.column.columnDef.size }}
                  >
                    <button
                      type="button"
                      onClick={header.column.getToggleSortingHandler()}
                      className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 font-medium transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`Sort by ${String(header.column.columnDef.header)}`}
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                      <Icon
                        className={cn(
                          "size-3.5",
                          sorted
                            ? "text-foreground"
                            : "text-muted-foreground/60",
                        )}
                      />
                    </button>
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {isPending ? (
            Array.from({ length: SKELETON_ROWS }).map((_, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Skeleton className="size-11 rounded-full" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-32" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-48" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-16" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-20" />
                </TableCell>
              </TableRow>
            ))
          ) : (tickets ?? EMPTY).length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="h-24 text-center text-sm text-muted-foreground"
              >
                No tickets match the current filters.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className="relative cursor-pointer has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-ring"
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* ── Pagination ───────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {total} ticket{total === 1 ? "" : "s"}
        </p>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            Page {pagination.pageIndex + 1} of {pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft className="size-3.5" />
            Prev
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Next page"
          >
            Next
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
