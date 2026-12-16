// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

// canStore caches its probe per module, so each test loads fresh modules
const load = async () => (await import("@/components/liga/me-actions")).MeActions;

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  replace.mockClear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("MeActions", () => {
  it("keeps the own season", async () => {
    localStorage.setItem("liga.me", "7");
    const MeActions = await load();
    render(<MeActions id={7} mine />);
    expect(screen.getByRole("button", { name: "Nicht du? Ändern" })).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("opens a shared link as the player's page when no one is stored", async () => {
    const MeActions = await load();
    render(<MeActions id={7} mine />);
    expect(replace).toHaveBeenCalledWith("/spieler/7");
  });

  it("sends 'Nicht du? Ändern' to the picker, not to the player page", async () => {
    localStorage.setItem("liga.me", "7");
    const MeActions = await load();
    render(<MeActions id={7} mine />);
    await userEvent.click(screen.getByRole("button", { name: "Nicht du? Ändern" }));
    expect(localStorage.getItem("liga.me")).toBeNull();
    expect(replace.mock.calls).toEqual([["/meine-saison"]]);
  });

  it("follows another player stored in another tab", async () => {
    localStorage.setItem("liga.me", "7");
    const MeActions = await load();
    render(<MeActions id={7} mine />);
    act(() => {
      localStorage.setItem("liga.me", "8");
      window.dispatchEvent(new StorageEvent("storage", { key: "liga.me" }));
    });
    expect(replace).toHaveBeenCalledWith("/spieler/7");
  });

  it("stores the choice from someone's page", async () => {
    const MeActions = await load();
    render(<MeActions id={7} mine={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Das bin ich" }));
    expect(localStorage.getItem("liga.me")).toBe("7");
    expect(replace).toHaveBeenCalledWith("/meine-saison/7");
  });

  it("hides 'Das bin ich' when storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const MeActions = await load();
    render(<MeActions id={7} mine={false} />);
    expect(screen.queryByRole("button", { name: "Das bin ich" })).toBeNull();
  });
});
