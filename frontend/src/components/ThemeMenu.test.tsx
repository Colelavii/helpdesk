import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import ThemeMenu from "./ThemeMenu";
import { THEME_STORAGE_KEY } from "@/lib/theme";

function mockSystemDark(dark: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        matches: dark,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}

async function choose(name: RegExp) {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /theme/i }));
  await user.click(await screen.findByRole("menuitemradio", { name }));
}

beforeEach(() => {
  // jsdom has no matchMedia; define it so the spy has something to replace.
  window.matchMedia ??= (() => ({})) as unknown as typeof window.matchMedia;
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ThemeMenu", () => {
  it("follows the system when nothing is saved", () => {
    mockSystemDark(false);
    render(<ThemeMenu />);

    expect(
      screen.getByRole("button", { name: "Theme: Match system" }),
    ).toBeInTheDocument();
  });

  it("switches to dark and remembers it", async () => {
    mockSystemDark(false);
    render(<ThemeMenu />);

    await choose(/dark/i);

    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(
      screen.getByRole("button", { name: "Theme: Dark" }),
    ).toBeInTheDocument();
  });

  // "Match system" must forget the saved choice, or the OS setting would never
  // take effect again on the next load.
  it("forgets the saved choice when set back to the system", async () => {
    mockSystemDark(true);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    render(<ThemeMenu />);

    await choose(/match system/i);

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(document.documentElement).toHaveClass("dark");
  });
});
