import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { env, httpAction } from "./_generated/server";
import { assertIsoDate, utcToday } from "./lib/dates";
import { verifyPayload } from "./lib/hmac";
import { reminderEventId } from "./lib/n8n";

const http = httpRouter();

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function authorize(request: Request, payload: string) {
  const secret = env.CONVEX_HTTP_SECRET;
  if (!secret) {
    return json({ error: "HTTP secret is not configured" }, 503);
  }

  const timestamp = request.headers.get("X-LendLoop-Timestamp") ?? "";
  const signature = request.headers.get("X-LendLoop-Signature") ?? "";
  const valid = await verifyPayload({
    secret,
    timestamp,
    payload,
    signature,
  });

  if (!valid) {
    return json({ error: "Invalid signature" }, 401);
  }

  return null;
}

function parseJson(body: string) {
  try {
    return JSON.parse(body) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isAutomationStatus(
  value: unknown,
): value is "sent" | "failed" | "skipped" {
  return value === "sent" || value === "failed" || value === "skipped";
}

function looksLikeConvexId(value: string) {
  return /^[0-9a-z]{16,64}$/.test(value);
}

http.route({
  path: "/n8n/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const unauthorized = await authorize(request, "");
    if (unauthorized) {
      return unauthorized;
    }

    const today = utcToday();
    const loans = await ctx.runQuery(internal.n8n.listOverdue, { today });
    return json({ today, loans });
  }),
});

http.route({
  path: "/n8n/reminders",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.text();
    const unauthorized = await authorize(request, body);
    if (unauthorized) {
      return unauthorized;
    }

    const parsed = parseJson(body);
    if (!parsed) {
      return json({ error: "Invalid JSON" }, 400);
    }

    const loanId = parsed.loanId;
    const reminderDate = parsed.reminderDate;
    const status = parsed.status ?? "sent";
    if (typeof loanId !== "string" || typeof reminderDate !== "string") {
      return json({ error: "loanId and reminderDate are required" }, 400);
    }
    if (!looksLikeConvexId(loanId)) {
      return json({ error: "Invalid loanId" }, 400);
    }
    if (!isAutomationStatus(status)) {
      return json({ error: "Invalid status" }, 400);
    }

    try {
      assertIsoDate(reminderDate, "Reminder date");
    } catch {
      return json({ error: "reminderDate must use YYYY-MM-DD" }, 400);
    }

    const eventId =
      typeof parsed.eventId === "string" && parsed.eventId.length > 0
        ? parsed.eventId
        : reminderEventId(loanId, reminderDate);

    try {
      const result = await ctx.runMutation(internal.n8n.recordAutomationEvent, {
        eventId,
        loanId: loanId as Id<"loans">,
        kind: "reminder",
        status,
        reminderDate,
      });
      return json({ ok: true, duplicate: result.duplicate });
    } catch {
      return json({ error: "Invalid loanId" }, 400);
    }
  }),
});

http.route({
  path: "/n8n/notifications",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.text();
    const unauthorized = await authorize(request, body);
    if (unauthorized) {
      return unauthorized;
    }

    const parsed = parseJson(body);
    if (!parsed) {
      return json({ error: "Invalid JSON" }, 400);
    }

    const eventId = parsed.eventId;
    const loanId = parsed.loanId;
    const status = parsed.status ?? "sent";
    if (typeof eventId !== "string" || typeof loanId !== "string") {
      return json({ error: "eventId and loanId are required" }, 400);
    }
    if (!looksLikeConvexId(loanId)) {
      return json({ error: "Invalid loanId" }, 400);
    }
    if (!isAutomationStatus(status)) {
      return json({ error: "Invalid status" }, 400);
    }

    try {
      const result = await ctx.runMutation(internal.n8n.recordAutomationEvent, {
        eventId,
        loanId: loanId as Id<"loans">,
        kind: "notification",
        status,
      });
      return json({ ok: true, duplicate: result.duplicate });
    } catch {
      return json({ error: "Invalid loanId" }, 400);
    }
  }),
});

export default http;
