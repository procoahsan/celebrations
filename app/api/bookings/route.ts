import { NextResponse } from "next/server";
import { bookingSchema } from "@/lib/validation";
import { createServiceClient } from "@/lib/supabase/service";
import { getAvailability, slotDuration } from "@/lib/server/availability";
import { createConsultationEvent } from "@/lib/integrations/google";
import { emailButton, emailDetails, emailLayout, emailText, escapeHtml, firstName, sendEmail, siteLink, teamInbox } from "@/lib/server/email";
import { clientKey, rateLimit } from "@/lib/server/rate-limit";
import { env } from "@/lib/env";

export const runtime = "nodejs";

/**
 * Books a consultation: re-checks live availability, inserts the booking (a DB exclusion constraint
 * prevents double booking), creates a Google Calendar event with a real Meet link when Google is
 * connected, and sends a Resend confirmation.
 */
export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "booking"), 5)) return NextResponse.json({ error: "Too many requests. Please wait a few minutes." }, { status: 429 });
  const parsed = bookingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the highlighted fields.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
  const input = parsed.data;
  if (input.website) return NextResponse.json({ status: "requested" });

  const db = createServiceClient();
  if (!db) return NextResponse.json({ error: "Online booking isn't connected yet. Please reach us through the contact page or Instagram." }, { status: 503 });

  const start = new Date(input.startsAt);
  const availability = await getAvailability(90);
  if (!availability.days.some((d) => d.slots.includes(start.toISOString()))) {
    return NextResponse.json({ error: "That time was just taken or is no longer available. Please choose another." }, { status: 409 });
  }
  const end = new Date(start.getTime() + (await slotDuration(start)) * 60_000);

  const { data: booking, error } = await db.from("consultation_bookings").insert({
    customer_name: input.name, customer_email: input.email, customer_phone: input.phone || null,
    starts_at: start.toISOString(), ends_at: end.toISOString(), timezone: env.timezone, status: "requested", topic: input.topic || null, notes: input.notes || null,
  }).select("id").single();
  if (error) {
    const conflict = error.code === "23P01";
    return NextResponse.json({ error: conflict ? "That time was just taken. Please choose another." : "We couldn't save your booking. Please try again." }, { status: conflict ? 409 : 500 });
  }

  let meetUrl: string | null = null;
  let confirmed = false;
  try {
    const event = await createConsultationEvent({
      summary: `The Celebrations consultation · ${input.name}`,
      description: `Creative consultation with The Celebrations.\n\nTopic: ${input.topic || "-"}\nNotes: ${input.notes || "-"}\nPhone: ${input.phone || "-"}`,
      start, end, attendee: { email: input.email, name: input.name }, requestId: booking.id,
    });
    if (event) {
      meetUrl = event.meetUrl;
      confirmed = true;
      await db.from("consultation_bookings").update({ status: "confirmed", google_event_id: event.eventId, meet_url: event.meetUrl }).eq("id", booking.id);
    }
  } catch (e) {
    console.error("[bookings] calendar", e); // booking stays "requested" for manual confirmation
  }

  // The booking is saved: never surface a later email problem to the client as a failure.
  let when = start.toISOString();
  try {
    const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: env.timezone, ...o }).format(start);
    const day = fmt({ weekday: "long", month: "long", day: "numeric", year: "numeric" });
    const time = fmt({ hour: "numeric", minute: "2-digit", timeZoneName: "short" });
    when = `${day} at ${time}`;
    const minutes = Math.round((end.getTime() - start.getTime()) / 60_000);
    const site = siteLink("");
    const first = firstName(input.name);

    const clientBody = [
      emailText(`Dear ${escapeHtml(first)},`),
      emailText(confirmed
        ? "Thank you for choosing The Celebrations. Your consultation is booked and we're already looking forward to hearing about your celebration."
        : "Thank you for choosing The Celebrations. We've received your request and will confirm the time and send your meeting link shortly."),
      emailDetails([["Date", day], ["Time", `${time} · ${minutes} minutes`], ["Where", "Google Meet video call"], ["Occasion", input.topic || null]]),
      meetUrl ? emailButton("Join Google Meet", meetUrl) : "",
      meetUrl ? emailText(`<span style="font-size:13px;color:#7d6563">A calendar invitation is on its way too. Meet link: <a href="${meetUrl}" style="color:#9b1c2e">${meetUrl}</a></span>`) : "",
      `<div style="font-family:Georgia,serif;font-size:19px;color:#2a1219;padding:8px 0 10px">To make the most of our time</div>`,
      emailText("Have a few photos or Instagram posts you love ready, plus your date, venue (if chosen) and rough guest count. Nothing needs to be final: that's what the conversation is for."),
      emailText(`Want to sketch ideas first? Try our <a href="${site}/design-your-event" style="color:#9b1c2e">Event Studio</a> and bring your design along.`),
      emailText("Need a different time? Simply reply to this email and we'll arrange it."),
    ].join("");

    const teamBody = [
      emailDetails([["Client", input.name], ["Email", input.email], ["Phone", input.phone || null], ["When", when], ["Occasion", input.topic || null], ["Notes", input.notes || null], ["Meet", meetUrl]]),
      emailButton("Open bookings", `${site}/admin/bookings`),
      confirmed ? "" : emailText("Google Calendar isn't connected, so this one needs confirming by hand."),
    ].join("");

    const team = await teamInbox();
    await Promise.all([
      sendEmail({
        to: input.email,
        subject: confirmed ? `Your consultation is confirmed · ${when}` : `We've received your consultation request · ${when}`,
        html: emailLayout(confirmed ? "We can't wait to meet you." : "Your request has arrived.", clientBody, { eyebrow: confirmed ? "Consultation confirmed" : "Consultation requested", preheader: `${day} at ${time}${meetUrl ? " · Google Meet link inside" : ""}` }),
      }),
      team ? sendEmail({ to: team, replyTo: input.email, subject: `Consultation ${confirmed ? "booked" : "requested"} · ${input.name} · ${when}`, html: emailLayout(`New consultation with ${input.name}`, teamBody, { eyebrow: confirmed ? "Booked & on the calendar" : "Needs confirming" }) }) : Promise.resolve(),
    ]);
  } catch (e) {
    console.error("[bookings] email", e);
  }

  return NextResponse.json({ status: confirmed ? "confirmed" : "requested", meetUrl, when });
}
