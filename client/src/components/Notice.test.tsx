// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Notice } from "./Notice";
import { useAutoDismissBanner } from "../hooks/useAutoDismissBanner";
import type { Banner } from "../types/user";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("banner notices", () => {
  it("collapses after dismissal and removes its message after the transition", () => {
    const banner: Banner = { kind: "info", text: "You have signed out." };
    const { rerender } = render(<Notice banner={banner} verification={null} language="en" />);
    const slot = document.querySelector(".notice-slot");

    expect(slot?.classList.contains("notice-slot-visible")).toBe(true);
    expect(screen.getByText("You have signed out.")).toBeTruthy();

    rerender(<Notice banner={null} verification={null} language="en" />);

    expect(slot?.classList.contains("notice-slot-visible")).toBe(false);
    expect(screen.getByText("You have signed out.")).toBeTruthy();
    fireEvent.transitionEnd(slot as HTMLElement, { propertyName: "grid-template-rows" });
    expect(screen.queryByText("You have signed out.")).toBeNull();
  });

  it("cleans up and restarts its auto-dismiss timer when the banner changes", () => {
    vi.useFakeTimers();
    const dismiss = vi.fn();
    const first: Banner = { kind: "info", text: "First" };
    const second: Banner = { kind: "success", text: "Second" };
    const { rerender, unmount } = renderHook(
      ({ banner }: { banner: Banner | null }) => useAutoDismissBanner(banner, dismiss),
      { initialProps: { banner: first } },
    );

    act(() => vi.advanceTimersByTime(6000));
    rerender({ banner: second });
    act(() => vi.advanceTimersByTime(6000));
    expect(dismiss).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1000));
    expect(dismiss).toHaveBeenCalledTimes(1);

    rerender({ banner: first });
    unmount();
    act(() => vi.advanceTimersByTime(7000));
    expect(dismiss).toHaveBeenCalledTimes(1);
  });
});
