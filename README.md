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

## Convex on the VPS

n8n already runs on the VPS. Convex must be reachable from n8n, so run the official self-hosted backend next to it.

```bash
docker compose up -d
docker compose exec backend ./generate_admin_key.sh
```

Copy [`.env.docker.example`](.env.docker.example) to `.env` beside `docker-compose.yml` and set the origins to the VPS URLs. HTTP actions are served on port `3211`. Keep the dashboard on `6791` off the public internet, or put it behind auth.

Then point the Convex CLI at the self-hosted backend:

```bash
CONVEX_SELF_HOSTED_URL=http://your-vps:3210
CONVEX_SELF_HOSTED_ADMIN_KEY=replace_with_admin_key
npx convex dev
```

n8n needs `CONVEX_SITE_URL` set to the HTTP actions origin, for example `http://your-vps:3211`. Local Convex on `127.0.0.1` cannot be reached by a remote n8n instance.

## n8n workflows

The current local setup keeps Next.js, Clerk, and Convex on the host, and n8n in Docker at [http://localhost:5678](http://localhost:5678). Convex on the host can call `http://localhost:5678`. The n8n container must call Convex HTTP actions at `http://host.docker.internal:3211`, so set `CONVEX_SITE_URL` on the n8n container to that origin. n8n also needs `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; otherwise HTTP nodes cannot read `$env.CONVEX_SITE_URL` and the signed write-back fails after the email is sent.

Keep the n8n data volume when you recreate the container, so workflows and credentials stay in place:

```bash
docker run -d --name n8n --restart unless-stopped -p 5678:5678 -v n8n_docker_n8n_data:/home/node/.n8n --add-host=host.docker.internal:host-gateway -e CONVEX_SITE_URL=http://host.docker.internal:3211 -e N8N_BLOCK_ENV_ACCESS_IN_NODE=false docker.n8n.io/n8nio/n8n
```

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
- `docker-compose.yml` — self-hosted Convex backend and dashboard.
- `proxy.ts` — Clerk session handling for Next.js 16.

## Architecture

```text
Browser -> Next.js + Clerk -> Convex
Convex mutation -> scheduled action -> signed POST to n8n webhook
n8n verifies HMAC -> emails the relevant user -> signed write-back to Convex
Daily n8n schedule -> signed GET overdue loans -> email borrower -> signed reminder write-back
```

Loan mutations succeed even if n8n is down. The notification is scheduled after the mutation commits.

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
- Write-backs are idempotent on `eventId`. A retry does not create a second reminder for the same loan on the same day.
- If a recipient has no email, Convex skips the webhook and records a skipped notification.
- `tools.listAvailable` is public, but it returns only `_id`, `name`, and `category`. `ownerId` stays private. Signed-in catalog views add condition, description, and availability, still without owner identity.
- Loan views show the other person's name only to the borrower or the lender involved in that loan.
- `today` is passed into availability queries for display. Mutations revalidate dates on the server and do not trust the client for authorization.
- Demo tools are inserted by the internal mutation `seed.demoTools`, which clients cannot call.

Production notes will be completed in the final documentation step.
