# LendLoop: project context for Claude

## What this is
A take-home assignment for a Full-Stack Developer contract. The app is "LendLoop", a neighborhood tool-lending board with automated workflows. Using LLMs to write code is allowed by the employer. I must be able to explain every design choice in the technical interview, so explain non-obvious decisions as you go.

Tagline: "Borrow what you need. Lend what you don't."

## Stack (required)
- Next.js (App Router), TypeScript
- Clerk for authentication
- Convex for data and backend logic
- n8n for workflow automation (self-hosted with Docker, or n8n Cloud)

## Functional requirements

### Public page
- Show the name LendLoop and the tagline.
- Read-only list of available tools: name and category only, no owner details, pulled from Convex.
- A "Sign in to lend or borrow" button wired to Clerk.

### Signed-in users can
- List a tool: name, category (power tools, garden, kitchen, camping, etc.), condition, short description.
- Request to borrow a tool for a date range.
- Approve or decline requests on their own tools.
- Mark a loan as returned.
- See all tools with availability status, filterable by category.
- Views: "My listings", "My requests", "Incoming requests".
- Minimal, clean layout.

### Roles and rules
- `admin`: can remove any listing, view all loans, and mark a lender as "Trusted Lender".
- `user`: can create, edit and delete only their own listings, and act only on requests involving their own tools or their own borrowing.
- Role-based access control must be enforced in Convex functions, not only in the UI.

## Automation with n8n (at least two workflows)
1. **Request notification**: when a borrow request is created or changes status, Convex calls an n8n webhook. The workflow notifies the relevant user (email, Slack, Discord, or a logged mock notification) using only the fields it needs.
2. **Overdue reminders**: a scheduled workflow runs daily, fetches overdue loans from a Convex HTTP endpoint, sends a reminder to each borrower, and writes the reminder status back to Convex.

Integration security (both directions):
- Sign webhook payloads (HMAC with a shared secret) and verify signatures on the receiving side.
- Secrets live in environment variables and n8n credentials, never in code or exported workflow JSON.
- Write-backs are idempotent, so retries never create duplicate records or reminders.
- Failures are handled with retries and an error workflow (or equivalent). Failed runs must be visible, never silent.

Bonus: show recent automation activity on each loan (for example "Reminder sent 2 days ago").

## Deliverables
1. GitHub repository with the app source code.
2. Exported n8n workflow JSON files, committed to the repo.
3. README covering: local setup (including n8n, e.g. a docker-compose file), environment variables, architecture, and security and data-minimization decisions.
4. A short note on what I would change to run this in production.

## How it will be evaluated
- Code structure and clarity
- Security-minded thinking
- UX and practicality
- Integration design, reliability and error handling (n8n)
- Documentation and reasoning

## Working rules for Claude
- Build the essentials first, bonus last. Prefer a simple, clean, secure app over a feature-rich unfinished one.
- Enforce authorization server-side in every Convex mutation, query and action. Never trust the client for the user's role or identity.
- Data minimization: send n8n only the fields it needs. Do not expose owner details on the public page.
- Never commit secrets. Provide `.env.example` with placeholder values only. Keep n8n credentials out of exported workflow JSON.
- Validate all inputs (types, lengths, date ranges). Reject borrow requests that overlap an approved loan for the same tool.
- Make webhook handlers and write-backs idempotent (use idempotency keys or unique request ids).
- Log failures with enough context to debug, without logging secrets or personal data.
- Keep functions small and typed. Use clear names. Add comments only where the reason is not obvious.
- Document each security decision in the README as it is made.
- Before adding a dependency, say why it is needed.

## Suggested plan
1. Project setup: Next.js + Clerk + Convex, public page with tool list.
2. Core features: listings, borrow requests, approve/decline, mark returned, the three views, category filter.
3. Roles and security: admin vs user, server-side checks, HMAC signing, secrets handling.
4. n8n: notification workflow, daily overdue reminder workflow, retries, idempotent write-backs, error workflow.
5. Finish: README, docker-compose, production note, workflow JSON export, cleanup and quick tests.

## Application email (separate from the repo)
Send to the address given in the job posting. Include: portfolio, GitHub repository, optionally 1 or 2 other relevant projects, and a short note on a security or privacy consideration implemented (or that I would implement) in a healthcare or similar context. The posting also asks to include the word "pineapple" in the email to show it was read carefully.

<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->
