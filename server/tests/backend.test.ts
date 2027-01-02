import assert from "node:assert/strict";
import { afterEach, test, mock } from "node:test";
import request from "supertest";
import type { Prisma } from "@prisma/client";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.AUTH_SECRET = "a-test-secret-with-at-least-32-characters";
process.env.PORT = "3000";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.SERVER_URL = "http://localhost:3000";
process.env.NODE_ENV = "test";
process.env.RESEND_API_KEY = "";
process.env.EMAIL_FROM = "";
process.env.SMTP_HOST = "";
process.env.SMTP_PORT = "";
process.env.SMTP_FROM = "";
process.env.SMTP_USER = "";
process.env.SMTP_PASS = "";
process.env.SMTP_SECURE = "false";

const { app } = require("../src/app") as typeof import("../src/app");
const { prisma } = require("../src/config/db") as typeof import("../src/config/db");
const { createToken } = require("../src/utils/tokens") as typeof import("../src/utils/tokens");
const { isUniqueViolation } = require("../src/utils/dbErrors") as typeof import("../src/utils/dbErrors");

const restorations: Array<() => void> = [];

function stubUserMethod<T extends (...args: never[]) => unknown>(method: string, implementation: T) {
  const user = prisma.user;
  const original = Reflect.get(user, method);
  const stub = mock.fn(implementation);
  Reflect.set(user, method, stub);
  restorations.push(() => { Reflect.set(user, method, original); });
  return stub;
}

afterEach(() => {
  restorations.splice(0).reverse().forEach((restore) => restore());
  mock.restoreAll();
});

test("registration allows a one-character password and concurrent duplicates return 409", async () => {
  mock.method(console, "info", () => {});
  let created: { id: string; email: string; passwordHash: string; status: string } | undefined;
  stubUserMethod("create", async ({ data }: Prisma.UserCreateArgs) => {
    if (created) throw Object.assign(new Error("duplicate"), { code: "P2002" });
    created = { id: String(data.id), email: data.email, passwordHash: data.passwordHash, status: String(data.status) };
    return created;
  });
  const body = { name: "Example", email: "one@example.com", password: " " };
  const results = await Promise.all([
    request(app).post("/api/auth/register").send(body),
    request(app).post("/api/auth/register").send(body),
  ]);
  assert.deepEqual(results.map((result) => result.status).sort(), [201, 409]);
  assert.equal(created?.status, "unverified");
  assert.notEqual(created?.passwordHash, body.password);
  assert.equal((await request(app).post("/api/auth/register").send({ ...body, password: "" })).status, 400);
  assert.equal((await request(app).post("/api/auth/register").send({ ...body, email: "a@b,c@d" })).status, 400);
  assert.equal(isUniqueViolation({ code: "23505" }), true);
  assert.equal(isUniqueViolation({ cause: { code: "P2002" } }), true);
  assert.equal(isUniqueViolation({ code: "other" }), false);
});

test("unverified users can log in and every protected request checks current status", async () => {
  const { hashPassword } = require("../src/utils/password") as typeof import("../src/utils/password");
  const account = {
    id: "one", email: "one@example.com", passwordHash: await hashPassword("x"), status: "unverified",
    name: "One", lastLoginAt: null, createdAt: new Date(),
  };
  let exists = true;
  let checks = 0;
  stubUserMethod("findUnique", async () => {
    checks += 1;
    return exists ? account : null;
  });
  stubUserMethod("updateMany", async () => ({ count: 1 }));
  stubUserMethod("findMany", async () => []);
  const login = await request(app).post("/api/auth/login").send({ email: account.email, password: "x" });
  assert.equal(login.status, 200);
  const cookie = login.headers["set-cookie"][0];
  assert.match(cookie, /HttpOnly/i);
  assert.equal((await request(app).get("/api/users").set("Cookie", cookie)).status, 200);
  account.status = "blocked";
  const blocked = await request(app).get("/api/users").set("Cookie", cookie);
  assert.equal(blocked.status, 401);
  assert.match(blocked.headers["set-cookie"][0], /session=;/);
  assert.equal((await request(app).post("/api/auth/login").send({ email: account.email, password: "x" })).status, 401);
  account.status = "active";
  exists = false;
  const deleted = await request(app).get("/api/users").set("Cookie", cookie);
  assert.equal(deleted.status, 401);
  assert.match(deleted.headers["set-cookie"][0], /session=;/);
  assert.equal(checks, 5);
  assert.equal((await request(app).get("/api/users")).status, 401);
  assert.equal((await request(app).post("/api/users/block").set("Content-Type", "application/json").send("{")).status, 401);
  assert.equal((await request(app).options("/api/users").set("Origin", "http://localhost:5173").set("Access-Control-Request-Method", "GET")).status, 401);
  assert.equal((await request(app).options("/api/auth/login").set("Origin", "http://localhost:5173").set("Access-Control-Request-Method", "POST")).status, 204);
});

test("session status is safe for guests and clears invalid or blocked sessions", async () => {
  const statuses: Record<string, string> = { active: "active", blocked: "blocked" };
  stubUserMethod("findUnique", async ({ where }: { where: { id: string } }) => {
    const status = statuses[where.id];
    return status ? { id: where.id, status } : null;
  });

  const guest = await request(app).get("/api/auth/session");
  assert.equal(guest.status, 200);
  assert.deepEqual(guest.body, { authenticated: false });
  assert.match(guest.headers["set-cookie"][0], /session=;/);

  const active = await request(app).get("/api/auth/session").set("Cookie", `session=${createToken("active", "session")}`);
  assert.equal(active.status, 200);
  assert.deepEqual(active.body, { authenticated: true });

  const blocked = await request(app).get("/api/auth/session").set("Cookie", `session=${createToken("blocked", "session")}`);
  assert.equal(blocked.status, 200);
  assert.deepEqual(blocked.body, { authenticated: false });
  assert.match(blocked.headers["set-cookie"][0], /session=;/);
});

test("verification only changes unverified users and rejects session tokens", async () => {
  const statuses: Record<string, string> = { first: "unverified", second: "blocked", third: "active" };
  stubUserMethod("updateMany", async ({ where, data }: { where: { id: string; status: string }; data: { status: string } }) => {
    const id = String(where?.id);
    if (statuses[id] !== where?.status) return { count: 0 };
    statuses[id] = String(data.status);
    return { count: 1 };
  });
  const verify = (id: string) => request(app).get("/api/auth/verify-email").query({ token: createToken(id, "verification") });
  assert.equal((await verify("first")).status, 200);
  assert.equal((await verify("second")).status, 200);
  assert.equal((await verify("third")).status, 200);
  assert.deepEqual(statuses, { first: "active", second: "blocked", third: "active" });
  assert.equal((await request(app).get("/api/auth/verify-email").query({ token: createToken("first", "session") })).status, 400);
});

test("development verification links open the client verification view", async () => {
  const info = mock.method(console, "info", () => {});
  const { sendVerificationEmail } = require("../src/services/mailService") as typeof import("../src/services/mailService");
  await sendVerificationEmail("first", "one@example.com");
  const message = String(info.mock.calls[0].arguments[0]);
  const url = new URL(message.replace("Development verification link: ", ""));
  assert.equal(url.origin, "http://localhost:5173");
  assert.equal(url.pathname, "/verify-email");
  assert.ok(url.searchParams.get("token"));
});

test("unexpected errors return generic JSON without exposing error details", async () => {
  mock.method(console, "error", () => {});
  stubUserMethod("findUnique", async () => { throw new Error("sensitive database failure"); });
  const response = await request(app).get("/api/users").set("Cookie", `session=${createToken("one", "session")}`);
  assert.equal(response.status, 500);
  assert.deepEqual(response.body, { message: "Internal server error" });
});

test("user actions hard-delete and list ordering leaves never-logged-in users last", async () => {
  stubUserMethod("findUnique", async () => ({ status: "active" }));
  const findMany = stubUserMethod("findMany", async (_args: Prisma.UserFindManyArgs) => []);
  const deleteMany = stubUserMethod("deleteMany", async (_args: Prisma.UserDeleteManyArgs) => ({ count: 1 }));
  const updateMany = stubUserMethod("updateMany", async (_args: Prisma.UserUpdateManyArgs) => ({ count: 1 }));
  const cookie = `session=${createToken("self", "session")}`;
  assert.equal((await request(app).get("/api/users").set("Cookie", cookie)).status, 200);
  assert.deepEqual(findMany.mock.calls[0].arguments[0].orderBy, [
    { lastLoginAt: { sort: "desc", nulls: "last" } }, { id: "asc" },
  ]);
  assert.equal((await request(app).post("/api/users/block").set("Cookie", cookie).send({ ids: ["self"] })).status, 200);
  assert.deepEqual(updateMany.mock.calls[0].arguments[0].where, { id: { in: ["self"] } });
  assert.equal((await request(app).delete("/api/users").set("Cookie", cookie).send({ ids: ["self"] })).status, 200);
  assert.deepEqual(deleteMany.mock.calls[0].arguments[0].where, { id: { in: ["self"] } });
  assert.equal((await request(app).delete("/api/users/unverified").set("Cookie", cookie)).status, 200);
  assert.deepEqual(deleteMany.mock.calls[1].arguments[0].where, { status: "unverified" });
});
