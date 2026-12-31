import { checkViewing } from "@/lib/viewing";

/**
 * Checks a viewing request and passes it on to VIEWING_WEBHOOK_URL when that is
 * set. Without it nothing is stored or sent, and the reply says so.
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ errors: { form: "The request could not be read. Please try again." } }, { status: 400 });
  }
  const errors = checkViewing(body ?? {});
  if (Object.keys(errors).length) return Response.json({ errors }, { status: 422 });

  const webhook = process.env.VIEWING_WEBHOOK_URL;
  if (!webhook) return Response.json({ delivered: false });

  const { name, email, day, hour, message = "" } = body;
  try {
    const reply = await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email, day, hour, message, villa: "Villa 07" }),
      signal: AbortSignal.timeout(8000),
    });
    if (!reply.ok) throw new Error(`Webhook answered ${reply.status}`);
    return Response.json({ delivered: true });
  } catch (error) {
    console.error("Viewing request was not delivered", error);
    return Response.json({ errors: { form: "We could not pass your request on. Please try again, or email us." } }, { status: 502 });
  }
}
