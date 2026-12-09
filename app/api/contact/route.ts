import { NextResponse } from "next/server";
import { contactSchema } from "@/lib/validation";
import { createServiceClient } from "@/lib/supabase/service";
import { emailButton, emailDetails, emailLayout, emailQuote, emailText, escapeHtml, firstName, sendEmail, siteLink, teamInbox } from "@/lib/server/email";
import { clientKey, rateLimit } from "@/lib/server/rate-limit";
import { env } from "@/lib/env";

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "contact"), 6)) return NextResponse.json({ error: "Too many messages. Please wait a few minutes." }, { status: 429 });
  const parsed = contactSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the highlighted fields.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
  const input = parsed.data;
  if (input.website) return NextResponse.json({ ok: true });

  const db = createServiceClient();
  if (!db) return NextResponse.json({ error: "The contact inbox isn't connected yet. Please message us on Instagram for now." }, { status: 503 });
  const { error } = await db.from("contact_inquiries").insert({ name: input.name, email: input.email, phone: input.phone || null, event_type: input.eventType || null, message: input.message });
  if (error) return NextResponse.json({ error: "We couldn't send your message. Please try again." }, { status: 500 });

  const team = await teamInbox();
  await Promise.all([
    sendEmail({
      to: input.email,
      subject: "Thank you for writing to The Celebrations",
      html: emailLayout("Thank you for reaching out.", [
        emailText(`Dear ${escapeHtml(firstName(input.name))},`),
        emailText("Your message has reached our team and we'll be in touch soon. Here's what you sent us:"),
        emailQuote(input.message),
        emailText("If you'd like to talk it through face to face, book a free video consultation at a time that suits you."),
        emailButton("Book a consultation", siteLink("/book-a-call")),
        emailButton("Design your event", siteLink("/design-your-event"), "outline"),
      ].join(""), { eyebrow: "Message received", preheader: "We've received your message and will reply soon." }),
    }),
    team ? sendEmail({
      to: team,
      replyTo: input.email,
      subject: `New inquiry · ${input.name}`,
      html: emailLayout(`New message from ${input.name}`, [
        emailDetails([["Name", input.name], ["Email", input.email], ["Phone", input.phone || null], ["Occasion", input.eventType || null]]),
        emailQuote(input.message),
        emailText("Reply to this email to answer them directly."),
      ].join(""), { eyebrow: "Contact form" }),
    }) : Promise.resolve(),
  ]);
  return NextResponse.json({ ok: true });
}
