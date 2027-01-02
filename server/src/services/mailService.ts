import nodemailer from "nodemailer";
import { env } from "../config/env";
import { createToken } from "../utils/tokens";

const transport = env.smtp && !env.resend ? nodemailer.createTransport({
  host: env.smtp.host,
  port: env.smtp.port,
  secure: env.smtp.secure,
  auth: env.smtp.auth,
}) : null;

export async function sendVerificationEmail(userId: string, email: string): Promise<void> {
  const url = new URL("/verify-email", env.clientUrl);
  url.searchParams.set("token", createToken(userId, "verification"));
  const text = `Verify your email by visiting this link: ${url.toString()}`;
  if (env.resend) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.resend.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: env.resend.from, to: [email], subject: "Verify your email", text }),
    });
    if (!response.ok) {
      throw Object.assign(new Error("Resend API request failed"), { code: "ERESEND", status: response.status });
    }
    return;
  }
  if (!transport || !env.smtp) {
    // note: Never expose verification links in production logs.
    if (env.nodeEnv !== "production") console.info(`Development verification link: ${url.toString()}`);
    else console.warn("Verification email was not sent: email delivery is not configured");
    return;
  }
  await transport.sendMail({
    from: env.smtp.from,
    to: email,
    subject: "Verify your email",
    text,
  });
}
