import assert from "node:assert/strict";
import { mock, test } from "node:test";
import request from "supertest";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.AUTH_SECRET = "a-test-secret-with-at-least-32-characters";
process.env.PORT = "3000";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.SERVER_URL = "http://localhost:3000";
process.env.NODE_ENV = "test";
process.env.RESEND_API_KEY = "";
process.env.EMAIL_FROM = "";
process.env.SMTP_HOST = "smtp.example.test";
process.env.SMTP_PORT = "587";
process.env.SMTP_FROM = "sender@example.test";
process.env.SMTP_USER = "test";
process.env.SMTP_PASS = "private-smtp-password";
process.env.SMTP_SECURE = "false";

const nodemailer = require("nodemailer") as typeof import("nodemailer");
let rejectDelivery: (error: unknown) => void = () => { throw new Error("Email not sent"); };
const sendMail = mock.fn(() => new Promise<void>((_resolve, reject) => { rejectDelivery = reject; }));
const originalCreateTransport = nodemailer.createTransport;
Reflect.set(nodemailer, "createTransport", () => ({ sendMail }));
const { app } = require("../src/app") as typeof import("../src/app");
const { prisma } = require("../src/config/db") as typeof import("../src/config/db");
Reflect.set(nodemailer, "createTransport", originalCreateTransport);

test("registration does not wait for SMTP and logs only safe error details", { timeout: 5000 }, async () => {
  const originalCreate = prisma.user.create;
  Reflect.set(prisma.user, "create", async () => ({ id: "one", email: "one@example.com" }));
  const log = mock.method(console, "error", () => {});

  try {
    const body = { name: "One", email: "one@example.com", password: "x" };
    const response = await request(app).post("/api/auth/register").send(body);
    assert.equal(response.status, 201);
    assert.equal(sendMail.mock.callCount(), 1);

    rejectDelivery(Object.assign(new Error("Invalid login: private-smtp-password token=secret-token"), {
      code: "EAUTH", command: "AUTH PLAIN", responseCode: 535,
      response: "private-smtp-password", token: "secret-token",
    }));
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.deepEqual(log.mock.calls[0].arguments, [
      "Verification email delivery failed",
      { code: "EAUTH", command: "AUTH PLAIN", responseCode: 535, message: "Invalid login" },
    ]);

    const second = await request(app).post("/api/auth/register").send(body);
    assert.equal(second.status, 201);
    rejectDelivery({
      code: "secret-token", command: "AUTH private-smtp-password",
      responseCode: "535 secret-token", message: "private-smtp-password secret-token",
    });
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.deepEqual(log.mock.calls[1].arguments, [
      "Verification email delivery failed", { message: "[redacted]" },
    ]);

    const third = await request(app).post("/api/auth/register").send(body);
    assert.equal(third.status, 201);
    rejectDelivery("private-smtp-password");
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.deepEqual(log.mock.calls[2].arguments, ["Verification email delivery failed", {}]);
  } finally {
    Reflect.set(prisma.user, "create", originalCreate);
    mock.restoreAll();
  }
});
