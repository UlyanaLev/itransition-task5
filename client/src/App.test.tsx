// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

const users = [
  { id: "1", name: "Alpha", email: "alpha@example.com", status: "unverified", lastLoginAt: null, createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "2", name: "Zulu", email: "zulu@example.com", status: "active", lastLoginAt: "2026-12-10T10:00:00.000Z", createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "3", name: "Ada", email: "ada@example.com", status: "blocked", lastLoginAt: "2026-11-10T10:00:00.000Z", createdAt: "2026-01-01T00:00:00.000Z" },
];

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("guest and session flows", () => {
  it("keeps a direct /register visit public without probing a protected endpoint", async () => {
    window.history.replaceState(null, "", "/register");
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(json(200, { authenticated: false }));
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Create your account" })).toBeTruthy();
    expect(window.location.pathname).toBe("/register");
    expect(fetchMock.mock.calls.map(([input]) => input)).toEqual(["/api/auth/session"]);
  });

  it("switches all guest copy to Russian and persists the selected language", async () => {
    vi.mocked(fetch).mockImplementation(async (input) =>
      json(input === "/api/auth/login" ? 401 : 200,
        input === "/api/auth/login" ? { message: "Invalid credentials or account blocked" } : { authenticated: false }));
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeTruthy();
    expect(document.title).toBe("Members");
    expect(document.querySelector(".auth-brand .brand-mark")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "RU" }));
    expect(screen.getByRole("heading", { name: "С возвращением" })).toBeTruthy();
    expect(screen.getByLabelText("Электронная почта")).toBeTruthy();
    expect(screen.getByLabelText("Пароль")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Продолжить с Google" })).toBeTruthy();
    expect(localStorage.getItem("task5-language")).toBe("ru");
    expect(document.documentElement.lang).toBe("ru");
    expect(document.title).toBe("Members");
    await user.type(screen.getByLabelText("Электронная почта"), "test@example.com");
    await user.type(screen.getByLabelText("Пароль"), "bad");
    await user.click(screen.getByRole("button", { name: "Войти" }));
    expect(await screen.findByText("Неверные данные для входа или аккаунт заблокирован.")).toBeTruthy();
    unmount();
    render(<App />);
    expect(await screen.findByRole("heading", { name: "С возвращением" })).toBeTruthy();
  });

  it("translates dashboard labels, status badges, and accessible toolbar names", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(json(200, { authenticated: true })).mockResolvedValue(json(200, { users }));
    const user = userEvent.setup();
    render(<App />);
    const toolbar = await screen.findByRole("toolbar", { name: "User actions" });
    expect(document.querySelector(".header-brand .brand-mark")).toBeTruthy();
    expect(document.title).toBe("Members");
    await user.click(screen.getByRole("button", { name: "RU" }));
    expect(screen.getByRole("heading", { name: "Пользователи" })).toBeTruthy();
    expect(document.title).toBe("Members");
    expect(screen.getByRole("columnheader", { name: "Почта" })).toBeTruthy();
    expect(within(toolbar).getByRole("button", { name: "Блокировать" })).toBeTruthy();
    expect(within(toolbar).getByRole("button", { name: "Удалить выбранных пользователей" })).toBeTruthy();
    expect(screen.getByText("Активен")).toBeTruthy();
    expect(screen.getByRole("searchbox", { name: "Поиск пользователей" })).toBeTruthy();
    expect(screen.getByText("3 пользователя")).toBeTruthy();
  });

  it("allows a one-character registration password and keeps public login errors distinct from expired sessions", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation(async (input, options) => {
      expect(options?.credentials).toBe("include");
      if (input === "/api/auth/session") return json(200, { authenticated: false });
      if (input === "/api/auth/register") {
        expect(JSON.parse(String(options?.body))).toEqual({ name: "Test", email: "test@example.com", password: "x" });
        return json(201, { message: "Registration successful. Please check your email for verification." });
      }
      if (input === "/api/auth/login") return json(401, { message: "Invalid credentials or account blocked" });
      throw new Error(`Unexpected request: ${String(input)}`);
    });
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeTruthy();
    expect(screen.queryByRole("toolbar")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await user.type(screen.getByLabelText("Name"), "Test");
    await user.type(screen.getByLabelText("Email address"), "test@example.com");
    await user.type(screen.getByLabelText("Password"), "x");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText(/Registration successful/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeTruthy();
    expect(screen.queryByRole("toolbar")).toBeNull();
    await user.type(screen.getByLabelText("Password"), "x");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Invalid credentials or account blocked")).toBeTruthy();
    expect(screen.queryByText(/session is unavailable/)).toBeNull();
  });

  it("submits verification tokens to the public endpoint and removes them from the address", async () => {
    window.history.replaceState(null, "", "/verify-email?token=example-token");
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation(async (input) => {
      if (input === "/api/auth/verify-email?token=example-token") return json(200, { message: "Verification processed" });
      if (input === "/api/auth/session") return json(200, { authenticated: false });
      throw new Error(`Unexpected request: ${String(input)}`);
    });
    render(<App />);
    expect(await screen.findByText(/Verification processed/)).toBeTruthy();
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeTruthy();
    expect(window.location.pathname).toBe("/login");
    expect(window.location.search).toBe("");
  });
});

describe("user management", () => {
  it("sorts, filters and selects users with an always-mounted toolbar", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(json(200, { authenticated: true })).mockResolvedValue(json(200, { users }));
    const user = userEvent.setup();
    render(<App />);
    const toolbar = await screen.findByRole("toolbar", { name: "User actions" });
    const block = within(toolbar).getByRole("button", { name: "Block" }) as HTMLButtonElement;
    expect(block.disabled).toBe(true);
    const rows = () => within(screen.getByRole("table")).getAllByRole("row").slice(1);
    expect(rows().map((row) => row.textContent)).toEqual([
      expect.stringContaining("Zulu"), expect.stringContaining("Ada"), expect.stringContaining("Alpha"),
    ]);
    expect(rows()[0].querySelector("td[title]")?.getAttribute("title")).toBe("2026-12-10T10:00:00.000Z");
    expect(rows().every((row) => within(row).queryAllByRole("button").length === 0)).toBe(true);
    await user.click(screen.getByRole("checkbox", { name: "Select Zulu (zulu@example.com)" }));
    expect((screen.getByRole("checkbox", { name: "Select all visible users" }) as HTMLInputElement).indeterminate).toBe(true);
    expect(screen.getByText("1 selected")).toBeTruthy();
    expect(block.disabled).toBe(false);
    expect(screen.getByRole("toolbar", { name: "User actions" })).toBe(toolbar);
    await user.type(screen.getByRole("searchbox", { name: "Search users" }), "alpha");
    expect(rows()).toHaveLength(1);
    await user.click(screen.getByRole("checkbox", { name: "Select all visible users" }));
    expect(screen.getByText("2 selected")).toBeTruthy();
    await user.clear(screen.getByRole("searchbox", { name: "Search users" }));
    await user.click(screen.getByRole("button", { name: /Name/ }));
    expect(rows().map((row) => row.textContent)).toEqual([
      expect.stringContaining("Ada"), expect.stringContaining("Alpha"), expect.stringContaining("Zulu"),
    ]);
  });

  it.each([
    ["Block", "/api/users/block", "POST", true],
    ["Delete selected users", "/api/users", "DELETE", true],
    ["Delete all unverified users", "/api/users/unverified", "DELETE", false],
  ])("returns to login after self-action %s", async (label, path, method, needsSelection) => {
    let active = true;
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation(async (input, options) => {
      expect(options?.credentials).toBe("include");
      if (input === "/api/auth/session") return json(200, { authenticated: true });
      if (input === "/api/users" && (!options?.method || options.method === "GET")) {
        return active ? json(200, { users: [users[0]] }) : json(401, { message: "Authentication required" });
      }
      if (input === path && options?.method === method) {
        if (needsSelection) expect(JSON.parse(String(options.body))).toEqual({ ids: ["1"] });
        else expect(options.body).toBeUndefined();
        active = false;
        return json(200, { count: 1 });
      }
      throw new Error(`Unexpected request: ${String(input)}`);
    });
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { name: "Users" });
    if (needsSelection) await user.click(screen.getByRole("checkbox", { name: "Select Alpha (alpha@example.com)" }));
    await user.click(screen.getByRole("button", { name: label }));
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeTruthy();
    expect(screen.getByText(/session is unavailable or has ended/)).toBeTruthy();
    expect(window.location.pathname).toBe("/login");
    expect(screen.queryByRole("toolbar")).toBeNull();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4));
  });

  it("keeps the toolbar mounted and disabled while an action is pending", async () => {
    let finishAction: (response: Response) => void = () => { throw new Error("Action was not started"); };
    const pending = new Promise<Response>((resolve) => { finishAction = resolve; });
    vi.mocked(fetch).mockImplementation(async (input) => {
      if (input === "/api/auth/session") return json(200, { authenticated: true });
      if (input === "/api/users") return json(200, { users });
      if (input === "/api/users/block") return pending;
      throw new Error(`Unexpected request: ${String(input)}`);
    });
    const user = userEvent.setup();
    render(<App />);
    const toolbar = await screen.findByRole("toolbar", { name: "User actions" });
    await user.click(screen.getByRole("checkbox", { name: "Select Zulu (zulu@example.com)" }));
    await user.click(within(toolbar).getByRole("button", { name: "Block" }));
    expect(screen.getByRole("toolbar", { name: "User actions" })).toBe(toolbar);
    expect((within(toolbar).getByRole("button", { name: "Block" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Sign out" }) as HTMLButtonElement).disabled).toBe(true);
    finishAction(json(200, { count: 1 }));
    expect(await screen.findByText("1 user blocked.")).toBeTruthy();
  });

  it("clears the session immediately when a protected action returns 401", async () => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      if (input === "/api/auth/session") return json(200, { authenticated: true });
      if (input === "/api/users") return json(200, { users });
      if (input === "/api/users/block") return json(401, { message: "Authentication required" });
      throw new Error(`Unexpected request: ${String(input)}`);
    });
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { name: "Users" });
    await user.click(screen.getByRole("checkbox", { name: "Select Zulu (zulu@example.com)" }));
    await user.click(screen.getByRole("button", { name: "Block" }));
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeTruthy();
    expect(screen.getByText(/session is unavailable or has ended/)).toBeTruthy();
    expect(window.location.pathname).toBe("/login");
  });
});
