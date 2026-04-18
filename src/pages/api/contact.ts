import type { APIRoute } from 'astro';
import { contactSchema } from '../../lib/validators';
import { sendEmail, emailTemplate, runtimeEnv } from '../../lib/resend';

export const prerender = false;
const esc = (s: string) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]!));

export const POST: APIRoute = async (ctx) => {
  try {
    const fd = await ctx.request.formData();
    const parsed = contactSchema.safeParse(Object.fromEntries(fd.entries()));
    if (!parsed.success) return Response.json({ success: false, error: parsed.error.issues[0]?.message }, { status: 400 });
    const env = runtimeEnv(ctx);
    const d = parsed.data;

    const to = d.topic === 'Press' ? env.PRESS_EMAIL ?? 'press@prime6records.com'
      : d.topic === 'Sync' ? env.SYNC_EMAIL ?? 'sync@prime6records.com'
      : env.CONTACT_EMAIL ?? 'hello@prime6records.com';

    await sendEmail({
      to,
      reply_to: d.email,
      subject: `[${d.topic}] ${d.name} — Prime6 Contact`,
      html: emailTemplate({
        title: `New contact: ${esc(d.name)}`,
        body: `<p><strong>Topic:</strong> ${esc(d.topic)}</p><p><strong>Email:</strong> <a href="mailto:${esc(d.email)}" style="color:#D4B87A;">${esc(d.email)}</a></p><hr style="border:0;border-top:1px solid #2A2A2A;margin:20px 0;" /><p>${esc(d.message).replace(/\n/g, '<br />')}</p>`,
      }),
    }, env);

    await sendEmail({
      to: d.email,
      subject: `Received — Prime6 Records`,
      html: emailTemplate({
        title: 'Thanks — we got it.',
        body: `<p>Thanks for reaching out, ${esc(d.name)}.</p><p style="margin-top:12px;">We read every message and will respond if a reply is warranted. Press and sync inquiries get priority routing.</p><p style="margin-top:20px;">— Prime6 Records</p>`,
      }),
    }, env);

    return Response.json({ success: true });
  } catch {
    return Response.json({ success: false, error: 'Server error' }, { status: 500 });
  }
};
