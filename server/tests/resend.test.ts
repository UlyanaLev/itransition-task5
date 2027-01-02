import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { afterEach, mock, test } from "node:test";
import request from "supertest";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.AUTH_SECRET = "a-test-secret-with-at-least-32-characters";
process.env.PORT = "3000";
process.env.CLIENT_URL = "https://client.example.test";
process.env.SERVER_URL = "http://localhost:3000";
process.env.NODE_ENV = "test";
process.env.RESEND_API_KEY = "test-resend-key";
process.env.EMAIL_FROM = "sender@example.test";
process.env.SMTP_HOST = "smtp.example.test";
process.env.SMTP_PORT = "587";
process.env.SMTP_FROM = "smtp@example.test";
process.env.SMTP_USER = "";
process.env.SMTP_PASS = "";
process.env.SMTP_SECURE = "false";

const nodemailer = require("nodemailer") as typeof import("nodemailer");
const createTransport = mock.method(nodemailer, "createTransport", () => {
  throw new Error("SMTP must not be used when Resend is configured");
});
const { app } = require("../src/app") as typeof import("../src/app");
const { prisma } = require("../src/config/db") as typeof import("../src/config/db");
const { sendVerificationEmail } = require("../src/services/mailService") as typeof import("../src/services/mailService");
createTransport.mock.restore();

afterEach(() => mock.restoreAll());

test("Resend requires both configuration values", () => {
  for (const [key, from] of [["test-key", ""], ["", "sender@example.test"]]) {
    const result = spawnSync(process.execPath, ["--import", "tsx", "-e", "require('./src/config/env')"], {
      cwd: process.cwd(),
      env: { ...process.env, RESEND_API_KEY: key, EMAIL_FROM: from },
      encoding: "utf8",
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /RESEND_API_KEY and EMAIL_FROM must be provided together/);
  }
});

test("Resend uses HTTPS and sends the configured verification link", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () => new Response(null, { status: 202 }));
  await sendVerificationEmail("one", "one@example.test");
  assert.equal(fetchMock.mock.callCount(), 1);
  const [url, options] = fetchMock.mock.calls[0].arguments;
  assert.equal(url, "https://api.resend.com/emails");
  assert.equal(options?.method, "POST");
  assert.deepEqual(options?.headers, {
    Authorization: "Bearer test-resend-key", "Content-Type": "application/json",
  });
  const body = JSON.parse(String(options?.body));
  assert.equal(body.from, "sender@example.test");
  assert.deepEqual(body.to, ["one@example.test"]);
  assert.equal(body.subject, "Verify your email");
  const link = new URL(body.text.replace("Verify your email by visiting this link: ", ""));
  assert.equal(link.origin, "https://client.example.test");
  assert.equal(link.pathname, "/verify-email");
  assert.ok(link.searchParams.get("token"));
});

test("Resend HTTP failures throw only a safe code and status", async () => {
  mock.method(globalThis, "fetch", async () =>
    new Response("test-resend-key secret-verification-token", { status: 403 }));
  await assert.rejects(sendVerificationEmail("one", "one@example.test"), (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.message, "Resend API request failed");
    assert.deepEqual({ ...error }, { code: "ERESEND", status: 403 });
    return true;
  });
});

test("registration does not wait for Resend and safely logs HTTP failures", { timeout: 5000 }, async () => {
  let finish: (response: Response) => void = () => { throw new Error("Request not started"); };
  mock.method(globalThis, "fetch", () => new Promise<Response>((resolve) => { finish = resolve; }));
  const log = mock.method(console, "error", () => {});
  const originalCreate = prisma.user.create;
  Reflect.set(prisma.user, "create", async () => ({ id: "one", email: "one@example.test" }));
  try {
    const response = await request(app).post("/api/auth/register")
      .send({ name: "One", email: "one@example.test", password: "x" });
    assert.equal(response.status, 201);
    finish(new Response("test-resend-key secret-verification-token", { status: 429 }));
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.deepEqual(log.mock.calls[0].arguments, [
      "Verification email delivery failed",
      { code: "ERESEND", status: 429, message: "Resend API request failed" },
    ]);
  } finally {
    Reflect.set(prisma.user, "create", originalCreate);
  }
});
