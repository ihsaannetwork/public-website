import { BodyTooLargeError, readJsonBody } from "@/lib/read-json-body";
import { verifyTurnstile } from "@/lib/turnstile";
import { volunteerApplicationSchema } from "@/lib/volunteer-application";
import { applicantMessage, submitVolunteerApplication, volunteerBackend } from "@/lib/volunteer-application-server";

/** Ten role answers and the standard ones, each up to 2000 characters of any script. */
const MAX_APPLICATION_BYTES = 128 * 1024;

function json(body: Record<string, unknown>, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Step two of an application. Any files are already in storage, so this request carries only
 * their IDs and the answers. The member platform refuses IDs it did not issue or has seen before.
 * A role can ask for no file, and then this request needs its own security check.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await readJsonBody(request, MAX_APPLICATION_BYTES);
  } catch (error) {
    if (error instanceof BodyTooLargeError) return json({ error: "That application is too large." }, 413);
    return json({ error: "Send the form as JSON." }, 400);
  }

  const parsed = volunteerApplicationSchema.safeParse(payload);
  if (!parsed.success) {
    const fields = Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]));
    if ("website" in fields) return json({ ok: true }, 200);
    return json({ error: "Check the highlighted fields.", fields }, 422);
  }

  const backend = volunteerBackend();
  if (!backend) {
    console.error("volunteer-application: CONVEX_URL or VOLUNTEER_SUBMIT_SECRET is not set");
    return json({ error: "Applications cannot be sent right now." }, 503);
  }

  const { website: _website, turnstileToken, canCommit, ...rest } = parsed.data;
  const application = { ...rest, ...(canCommit ? { canCommit: canCommit === "yes" } : {}) };
  if (!application.cvStorageId && !application.portfolioStorageId) {
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
    if (!turnstileSecret) {
      console.error("volunteer-application: TURNSTILE_SECRET_KEY is not set");
      return json({ error: "Applications cannot be sent right now." }, 503);
    }
    try {
      const human = await verifyTurnstile(turnstileToken ?? "", turnstileSecret, request.headers.get("CF-Connecting-IP"));
      if (!human) return json({ error: "The security check failed. Please try again." }, 403);
    } catch (error) {
      console.error("volunteer-application: Turnstile verification unavailable", error instanceof Error ? error.name : "unknown");
      return json({ error: "Your application could not be sent." }, 502);
    }
  }

  try {
    await backend.call((client, secret) => submitVolunteerApplication(client, { secret, ...application }));
    return json({ ok: true }, 200);
  } catch (error) {
    const message = applicantMessage(error);
    if (message) return json({ error: message }, 422);
    console.error("volunteer-application: submit failed", error instanceof Error ? error.name : "unknown");
    return json({ error: "Your application could not be sent." }, 502);
  }
}
