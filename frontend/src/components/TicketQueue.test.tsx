import { afterEach, describe, expect, it, vi, type Mock } from "vitest";
import { screen } from "@testing-library/react";
import axios from "axios";
import { TicketCategory, TicketStatus, type Ticket } from "@helpdesk/core";
import TicketQueue from "./TicketQueue";
import { renderWithClient } from "../test/render";

type GetMock = Mock<(url: string, config?: unknown) => Promise<unknown>>;

function mockGet(): GetMock {
  return vi.spyOn(axios, "get") as unknown as GetMock;
}

const queue: Ticket[] = [
  {
    id: 4,
    subject: "Charged twice for the same course",
    requesterEmail: "hannah@example.com",
    requesterName: "Hannah Mills",
    status: TicketStatus.open,
    category: TicketCategory.refund,
    createdAt: "2024-03-20T10:00:00.000Z",
    updatedAt: "2024-03-20T10:00:00.000Z",
  },
  {
    id: 7,
    subject: "Video player stops in lesson 7",
    requesterEmail: "leon@example.com",
    requesterName: "Leon Hartmann",
    status: TicketStatus.open,
    category: null,
    createdAt: "2024-03-21T10:00:00.000Z",
    updatedAt: "2024-03-21T10:00:00.000Z",
  },
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("TicketQueue", () => {
  it("asks for open tickets, oldest first", async () => {
    const get = mockGet().mockResolvedValue({ data: { tickets: queue } });

    renderWithClient(<TicketQueue currentId={7} />);
    await screen.findByText("Hannah Mills");

    expect(get).toHaveBeenCalledWith(
      "/api/tickets",
      expect.objectContaining({
        params: expect.objectContaining({
          status: TicketStatus.open,
          sort: "createdAt",
          order: "asc",
        }),
      }),
    );
  });

  it("links each ticket and marks the one being viewed", async () => {
    mockGet().mockResolvedValue({ data: { tickets: queue } });

    renderWithClient(<TicketQueue currentId={7} />);

    const current = await screen.findByRole("link", { name: /Leon Hartmann/ });
    expect(current).toHaveAttribute("href", "/tickets/7");
    expect(current).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: /Hannah Mills/ }),
    ).not.toHaveAttribute("aria-current");
  });

  it("says when nothing is waiting", async () => {
    mockGet().mockResolvedValue({ data: { tickets: [] } });

    renderWithClient(<TicketQueue currentId={7} />);

    expect(
      await screen.findByText("Nothing else is waiting."),
    ).toBeInTheDocument();
  });

  // A failed queue must not raise a second alert over the ticket's own.
  it("fails quietly", async () => {
    mockGet().mockRejectedValue(new Error("network down"));

    renderWithClient(<TicketQueue currentId={7} />);

    expect(
      await screen.findByText(/The queue didn.t load/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
