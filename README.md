# LendLoop

Borrow what you need. Lend what you don't.

Neighborhood tool-lending board. Signed-in users can list tools, request loans, approve or decline incoming requests, and mark loans returned.

## Stack

- Next.js (App Router) and TypeScript
- Clerk for authentication
- Convex for data and backend logic
- Self-hosted n8n for workflow automation

## Local setup

```bash
npm install
npx convex dev
```

In a second terminal:

```bash
npm run dev
```

Seed demo tools once:

```bash
npx convex run seed:demoTools "{}"
```

Open [http://localhost:3000](http://localhost:3000).

Copy [`.env.example`](.env.example) to `.env.local` if needed, then fill in real values. Never commit `.env.local`.

Clerk keys are written to `.env.local` by `npx clerk init`. Convex writes `NEXT_PUBLIC_CONVEX_URL` when `npx convex dev` runs.

On the Convex deployment:

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
```

Webhook secrets belong on the Convex deployment, not in client code. With local Convex and n8n in Docker:

```bash
npx convex env set N8N_WEBHOOK_URL http://localhost:5678/webhook/lendloop-request
npx convex env set N8N_WEBHOOK_SECRET replace_with_a_long_random_secret
npx convex env set CONVEX_HTTP_SECRET replace_with_a_long_random_secret
```

Promote the first admin after that user has signed in once:

```bash
npx convex data users
npx convex run users:promoteAdmin "{\"userId\":\"<user id>\"}"
```

In the Clerk dashboard, activate the Convex integration so session tokens include the `aud: "convex"` claim and the `email` claim. If that integration is unavailable, create a JWT template named `convex` with `"aud": "convex"` and `"email": "{{user.primary_email_address}}"`. `ConvexProviderWithClerk` requests that template when the session token does not already carry the Convex audience.

## Environment variables

| Where | Variable | Purpose |
|---|---|---|
| `.env.local` (Next.js) | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk auth keys |
| `.env.local` (Next.js) | `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Auth routes (`/sign-in`, `/sign-up`) |
| `.env.local` (Next.js) | `NEXT_PUBLIC_CONVEX_URL` | Convex deployment URL (written by `npx convex dev`) |
| Convex (`npx convex env set`) | `CLERK_JWT_ISSUER_DOMAIN` | Clerk issuer used to validate JWTs |
| Convex (`npx convex env set`) | `N8N_WEBHOOK_URL` | n8n request notification webhook URL |
| Convex (`npx convex env set`) | `N8N_WEBHOOK_SECRET` | HMAC-SHA256 secret for Convex -> n8n requests |
| Convex (`npx convex env set`) | `CONVEX_HTTP_SECRET` | HMAC-SHA256 secret for n8n -> Convex HTTP actions |
| n8n container | `CONVEX_SITE_URL` | Convex HTTP actions origin (`http://host.docker.internal:3211` locally) |
| n8n container | `N8N_BLOCK_ENV_ACCESS_IN_NODE` | Must be `false` so HTTP Request nodes can read `$env.CONVEX_SITE_URL` |

See [`.env.example`](.env.example) and [`.env.docker.example`](.env.docker.example) for placeholder templates. Never commit `.env.local` or real secrets.

## Self-hosted Convex with Docker (optional)

For a self-hosted Convex deployment alongside n8n (for example on a VPS), [`docker-compose.yml`](docker-compose.yml) includes the official Convex backend, Convex dashboard, and n8n:

```bash
cp .env.docker.example .env
docker compose up -d
docker compose exec backend ./generate_admin_key.sh
```

Update the origins in `.env` to match your host or reverse proxy. HTTP actions are served on port `3211`. Keep the dashboard on `6791` off the public internet, or put it behind auth.

Then point the Convex CLI at the self-hosted backend:

```bash
CONVEX_SELF_HOSTED_URL=http://your-vps:3210
CONVEX_SELF_HOSTED_ADMIN_KEY=replace_with_admin_key
npx convex dev
```

Set `CONVEX_SITE_URL` on n8n to the reachable HTTP actions origin (for example `http://backend:3211` on the same Docker network, or `https://your-convex-site-origin`).

## n8n workflows

For local development with Next.js and `npx convex dev` on the host, start only the `n8n` service from [`docker-compose.yml`](docker-compose.yml):

```bash
docker compose up -d n8n
```

n8n runs at [http://localhost:5678](http://localhost:5678). Convex on the host calls `http://localhost:5678/webhook/lendloop-request`, and the n8n container reaches Convex HTTP actions through `http://host.docker.internal:3211`. `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` is set so HTTP Request nodes can read `$env.CONVEX_SITE_URL` for signed write-backs.

Exported JSON lives in [`n8n/workflows/`](n8n/workflows/). Import those files if the live workflows are missing. Secrets are not in the export. After an import, relink **LendLoop error handler** as the error workflow: workflow ids change between n8n instances.

Create these n8n credentials, then attach them to the matching nodes:

- `Gmail account` — Gmail OAuth2 credential used by the Gmail send nodes
- `LendLoop n8n webhook HMAC` — Crypto credential whose HMAC secret equals `N8N_WEBHOOK_SECRET`
- `LendLoop Convex HTTP HMAC` — Crypto credential whose HMAC secret equals `CONVEX_HTTP_SECRET`

On a self-hosted n8n instance, Gmail uses a custom Google OAuth client. The consent screen can stay External and in Testing, with the sending Gmail address added as a test user. Testing-mode refresh tokens expire after seven days, so reconnect the Gmail credential when n8n reports that the account is unauthorized.

Publish **LendLoop request notification** and **LendLoop overdue reminders** after the credentials are attached. **LendLoop error handler** is published and linked as the error workflow.

Until those credentials exist, n8n refuses to publish the notification and reminder workflows. Failed production runs stay visible in n8n executions and also start the error handler. The production webhook stays unpublished until then, so `POST /webhook/lendloop-request` returns 404.

## Signed-in routes

- `/dashboard` — catalog of listed tools, filterable by category
- `/listings` — create, edit, and delete your own tools
- `/requests` — requests you sent
- `/incoming` — requests on your tools; approve, decline, or mark returned
- `/admin` — all loans, trusted lenders, and listing removal. Visible in the nav only for admins.

The dashboard shell follows the Vercel Admin Dashboard layout: icon sidebar, header, and a mobile sheet. Auth stays on Clerk, data stays on Convex.

## Data model

- `users` — Clerk identity, optional `email`, `role`, `trustedLender`
- `tools` — listing owned by a user. `available` means the owner listed the tool, not that it is free today
- `loans` — `pending`, `approved`, `declined`, or `returned`, with `YYYY-MM-DD` dates
- `automationEvents` — idempotent notification and reminder write-backs keyed by `eventId`

A request is rejected when it overlaps an approved loan for the same tool. Approving a request declines other pending requests that overlap those dates.

## Folder layout

- `app/` — routes only. `(public)` and `(authenticated)` are route groups.
- `components/` — UI building blocks, outside `app/`.
- `lib/` — shared helpers.
- `convex/` — Convex backend, peer to `app/`.
- `n8n/workflows/` — exported n8n workflow JSON.
- `docker-compose.yml` — local n8n and optional self-hosted Convex backend + dashboard.
- `proxy.ts` — Clerk session handling for Next.js 16.

## Architecture

```mermaid
flowchart TB
    Browser["Browser"] --> Web["Next.js App Router"]
    Clerk["Clerk"] -->|"Sign-in and session JWT"| Web
    Web -->|"Public catalog or authenticated queries and mutations"| Functions

    subgraph Convex [Convex backend]
        Functions["Queries and mutations<br/>JWT validation, roles and ownership"]
        Data[("Users, tools, loans and automation events")]
        Notify["Scheduled notification action"]
        Http["HTTP actions<br/>Verify n8n signatures"]

        Functions -->|"Read and write"| Data
        Functions -->|"Schedule on loan change"| Notify
        Http -->|"Read overdue loans and record status"| Data
    end

    subgraph Automations [n8n workflows]
        Notification["Loan notification<br/>Verify Convex signature"]
        Reminder["Overdue reminders<br/>Run daily"]
        Failures["Shared error workflow"]

        Notification -. On failure .-> Failures
        Reminder -. On failure .-> Failures
    end

    Notify -->|"HMAC-signed loan event"| Notification
    Notification -->|"HMAC-signed notification status"| Http
    Reminder -->|"HMAC-signed overdue query and reminder status"| Http

    Notification --> Gmail["Gmail API"]
    Reminder --> Gmail
    Gmail --> Inbox["Lender or borrower inbox"]
```

- **Loan notifications:** Convex schedules the action in the loan mutation. It runs after the transaction commits, so n8n availability does not block the loan update. After sending the email, n8n posts the notification status to `POST /n8n/notifications`.
- **Overdue reminders:** The daily workflow calls `GET /n8n/overdue-loans`, emails the borrowers with overdue loans, and records the result via `POST /n8n/reminders`.

## Security decisions

- Next.js 16 uses `proxy.ts` with `clerkMiddleware()`. Route protection is enforced in the authenticated layout with `auth.protect()`, not only by hiding links.
- Dashboard queries that call `requireUser` run only after Convex has validated the Clerk token and the user profile exists. Calling them earlier throws `Unauthenticated` on page load.
- `proxy.ts` also redirects signed-out visitors away from authenticated paths before rendering. That early redirect is not the access control; the layout check remains required.
- Convex validates Clerk JWTs using `CLERK_JWT_ISSUER_DOMAIN` on the Convex deployment. The Next.js `CLERK_SECRET_KEY` is never sent to Convex.
- The current user is resolved with `ctx.auth.getUserIdentity()`. The client cannot set `tokenIdentifier`, `role`, `ownerId`, `email`, or `trustedLender`.
- New users are stored with `role: "user"`. Ownership checks live in Convex mutations and queries.
- Admin checks use `requireAdmin`, which reads `role` from the Convex user row after `requireUser`. Hiding the Admin link is only a UI convenience.
- The first admin is promoted with the internal mutation `users.promoteAdmin`. Clients cannot call it. The role is never taken from Clerk metadata or from the browser.
- `users.listForAdmin` returns `_id`, `name`, `role`, and `trustedLender` only. `tokenIdentifier` and `email` stay private.
- Admins can delete any listing through `tools.remove`. A normal user can still delete only their own listings. An approved loan still blocks deletion.
- Webhook HMAC helpers sign `timestamp.payload` with HMAC-SHA256 and reject timestamps older than five minutes. Secrets stay in Convex environment variables and n8n credentials, never in source or exported workflow JSON.
- Convex calls n8n with `N8N_WEBHOOK_SECRET`. n8n calls Convex HTTP actions with `CONVEX_HTTP_SECRET`. The two directions do not share a secret.
- Notification payloads contain `eventId`, `event`, `loanId`, `toolName`, dates, `status`, `recipientEmail`, and `recipientName` only.
- Overdue GET responses contain `loanId`, `toolName`, `endDate`, `borrowerEmail`, and `borrowerName` only.
- Write-backs are idempotent on `eventId`. This prevents duplicate records, but a workflow retry after a successful Gmail send and a failed write-back can send another email.
- If a recipient has no email, Convex skips the webhook and records a skipped notification.
- `tools.listAvailable` is public, but it returns only `_id`, `name`, and `category`. `ownerId` stays private. Signed-in catalog views add condition, description, and availability, still without owner identity.
- Loan views show the other person's name only to the borrower or the lender involved in that loan.
- `today` is passed into availability queries for display. Mutations revalidate dates on the server and do not trust the client for authorization.
- Demo tools are inserted by the internal mutation `seed.demoTools`, which clients cannot call.

## What I would change for production

- **HTTPS and network isolation**: Terminate TLS in front of Next.js, Convex, and n8n (reverse proxy or managed platform). Restrict the n8n editor and Convex dashboard behind VPN/SSO or IP allowlists instead of exposing admin ports publicly.
- **Transactional email**: Replace Gmail OAuth in Google Testing mode (whose refresh tokens expire after 7 days and use personal account quotas) with a dedicated transactional provider such as Resend, Postmark, or Amazon SES on a verified domain with SPF, DKIM, and DMARC.
- **Secrets management and key rotation**: Store Clerk, Convex, and HMAC secrets in a managed vault and support dual-secret verification during HMAC rotation so keys can be rotated without downtime.
- **n8n reliability and alerting**: Back n8n with PostgreSQL instead of SQLite (and Redis queue mode if volume grows), connect **LendLoop error handler** to real alerting (Slack, PagerDuty, or on-call email), and add dead-letter inspection/replay for permanently failed webhook deliveries.
- **Database scaling and pagination**: Run on managed Convex Cloud (or hardened self-hosted Convex with automated encrypted backups), replace fixed `take(50)` query limits with cursor pagination, and add rate limiting on public and borrow-request endpoints.
- **Auditability and data lifecycle**: Add an immutable audit log for admin actions (listing removals, trusted-lender changes), define retention/deletion rules for `loans` and `automationEvents`, and subscribe to Clerk user-deletion webhooks to anonymize or purge removed accounts.
- **Environments and CI**: Separate `dev`, `staging`, and `prod` instances for Clerk, Convex, and n8n, and run automated tests (Convex unit tests for RBAC/overlap/HMAC rules plus CI lint and build checks) on every pull request.
