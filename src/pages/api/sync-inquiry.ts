import type { APIRoute } from 'astro';
import { syncSchema } from '../../lib/validators';
import { sendEmail, emailTemplate, runtimeEnv } from '../../lib/resend';

export const prerender = false;
const esc = (s: string) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]!));

export const POST: APIRoute = async (ctx) => {
  try {
    const fd = await ctx.request.formData();
    const parsed = syncSchema.safeParse(Object.fromEntries(fd.entries()));
    if (!parsed.success) return Response.json({ success: false, error: parsed.error.issues[0]?.message }, { status: 400 });
    const env = runtimeEnv(ctx);
    const d = parsed.data;
    const to = env.SYNC_EMAIL ?? 'sync@prime6records.com';

    await sendEmail({
      to,
      reply_to: d.email,
      subject: `[SYNC] ${d.companyName} — ${d.projectType}`,
      html: emailTemplate({
        title: `Sync inquiry: ${esc(d.companyName)}`,
        body: `
          <table width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;">
            ${[
              ['Company', d.companyName],
              ['Contact', `${d.contactName} &lt;<a href="mailto:${esc(d.email)}" style="color:#D4B87A;">${esc(d.email)}</a>&gt;`],
              ['Phone', d.phone || '—'],
              ['Project type', d.projectType],
              ['Usage', d.usage],
              ['Territory', d.territory],
              ['Budget', d.budget || '—'],
              ['Deadline', d.deadline || '—'],
            ].map(([k, v]) => `<tr><td style="padding:6px 0;color:#888;font-family:'Courier New',monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;width:140px;vertical-align:top;">${esc(String(k))}</td><td style="padding:6px 0;">${v}</td></tr>`).join('')}
          </table>
          ${d.message ? `<p style="margin-top:20px;color:#888;font-family:'Courier New',monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;">Message</p><p style="margin-top:8px;">${esc(d.message).replace(/\n/g, '<br/>')}</p>` : ''}
        `,
      }),
    }, env);

    await sendEmail({
      to: d.email,
      subject: 'Prime6 Records — Sync inquiry received',
      html: emailTemplate({
        title: 'Received.',
        body: `<p>Thanks ${esc(d.contactName)} — we received your sync inquiry for <strong>${esc(d.companyName)}</strong>.</p><p style="margin-top:14px;">Our sync lead will respond within <strong>48 business hours</strong>. For urgent deadlines under 72 hours, reply to this email with "URGENT" in the subject.</p><p style="margin-top:22px;">— Prime6 Sync</p>`,
      }),
    }, env);

    return Response.json({ success: true });
  } catch {
    return Response.json({ success: false, error: 'Server error' }, { status: 500 });
  }
};
