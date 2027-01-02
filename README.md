# Itransition Task 5

Starter project with a Prisma-backed server configuration and a Vite, React, TypeScript, and Bootstrap client.

## Install

```powershell
Set-Location server
npm.cmd install
Set-Location ..\client
npm.cmd install
```

Copy the root `.env.example` to `.env`, configure the PostgreSQL URL and set a random `AUTH_SECRET` of at least 32 characters. `CLIENT_URL` is the browser origin used in verification links; `SERVER_URL` is the API origin and the Vite development proxy target. In production, use HTTPS and set `NODE_ENV=production`.

From `server`, run `npm.cmd run db:generate` to generate the Prisma client and `npm.cmd run db:deploy` to apply the existing migration, then `npm.cmd run dev` to start the API. In a separate terminal, run `npm.cmd run dev` from `client`. The client development tools support Node.js 22.12 or later 22.x, Node.js 24.x, or Node.js 26 and newer.

From `client`, run `npm.cmd run test`, `npm.cmd run build`, and `npm.cmd run lint` to check the UI.

Email delivery requires Node.js 18 or later. Set both `RESEND_API_KEY` and `EMAIL_FROM` to use Resend's HTTPS API; the sender must be permitted by your Resend account. Resend takes precedence over SMTP when both are configured; a failed Resend request does not retry through SMTP. Alternatively, set `SMTP_HOST`, `SMTP_PORT`, and `SMTP_FROM` together; `SMTP_USER` and `SMTP_PASS` must either both be set or both be omitted. Without either provider, development logs contain the verification link; production logs do not. Email delivery is asynchronous and failures are logged without rolling back registration.

## API

- `POST /api/auth/register` with `{ "name", "email", "password" }`; registration creates an unverified user.
- `POST /api/auth/login` with `{ "email", "password" }`; saves an HTTP-only session cookie.
- `GET /api/auth/verify-email?token=...` verifies an unverified account without unblocking blocked accounts.
- `POST /api/auth/logout` clears the cookie.
- `GET /api/users` lists users, newest login first and users who have never logged in last.
- `POST /api/users/block` and `POST /api/users/unblock` accept `{ "ids": ["..."] }`.
- `DELETE /api/users` accepts `{ "ids": ["..."] }`; `DELETE /api/users/unverified` deletes all unverified users. Both are hard deletes, including the caller if selected or unverified.

All requests other than registration, login and email verification require a valid session and an existing, non-blocked user. The Vite development server proxies `/api` to `SERVER_URL`, so browser requests use the same origin. In production, configure the web server to proxy `/api` to the backend and serve the client entry point for `/verify-email`; Vite preview does not provide the development proxy. Unblocking sets the status to active.
