import type { APIRoute } from 'astro';
import { newsletterSchema } from '../../lib/validators';
import { runtimeEnv, sendEmail, emailTemplate } from '../../lib/resend';

export const prerender = false;
const esc = (s: string) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]!));

export const POST: APIRoute = async (ctx) => {
  try {
    const fd = await ctx.request.formData();
    const parsed = newsletterSchema.safeParse(Object.fromEntries(fd.entries()));
    if (!parsed.success) return Response.json({ success: false, error: parsed.error.issues[0]?.message }, { status: 400 });
    const d = parsed.data;
    const env = runtimeEnv(ctx);

    // Klaviyo integration placeholder — when KLAVIYO_API_KEY is present, forward subscriber.
    const klaviyoKey = env.KLAVIYO_API_KEY;
    if (klaviyoKey) {
      try {
        await fetch('https://a.klaviyo.com/client/subscriptions/?company_id=placeholder', {
          method: 'POST',
          headers: {
            Authorization: `Klaviyo-API-Key ${klaviyoKey}`,
            'Content-Type': 'application/json',
            revision: '2024-10-15',
          },
          body: JSON.stringify({ data: { type: 'subscription', attributes: { profile: { data: { type: 'profile', attributes: { email: d.email, phone_number: d.phone || undefined } } } } } }),
        });
      } catch (e) {
        console.warn('[newsletter] klaviyo error', e);
      }
    }

    // Always notify internal list + welcome email
    await sendEmail({
      to: d.email,
      subject: 'Welcome to Prime6 — you will hear it first.',
      html: emailTemplate({
        title: 'You are in.',
        body: `<p>Twice a month, from Prime6 HQ in Toronto.</p><p style="margin-top:12px;">Release drops. Pre-saves. Tour announcements. Open office hours. No filler.</p><p style="margin-top:22px;">— Prime6 Records</p>`,
      }),
    }, env);

    await sendEmail({
      to: env.CONTACT_EMAIL ?? 'hello@prime6records.com',
      subject: `New subscriber: ${esc(d.email)}`,
      html: emailTemplate({
        title: 'New newsletter subscriber',
        body: `<p><strong>Email:</strong> ${esc(d.email)}</p>${d.phone ? `<p style="margin-top:8px;"><strong>Phone:</strong> ${esc(d.phone)}</p>` : ''}`,
      }),
    }, env);

    return Response.json({ success: true });
  } catch {
    return Response.json({ success: false, error: 'Server error' }, { status: 500 });
  }
};
