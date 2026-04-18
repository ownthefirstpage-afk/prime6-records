import type { APIRoute } from 'astro';
import { submitSchema } from '../../lib/validators';
import { sendEmail, emailTemplate, runtimeEnv } from '../../lib/resend';
import { generateSubmissionId } from '../../lib/utils';

export const prerender = false;

async function rateLimit(ip: string, kv: KVNamespace | undefined): Promise<{ allowed: boolean; retryAfter?: number }> {
  if (!kv) return { allowed: true };
  const key = `submit:${ip}`;
  const existing = await kv.get(key);
  if (existing) {
    const then = parseInt(existing, 10);
    const now = Date.now();
    const elapsed = now - then;
    const window = 24 * 60 * 60 * 1000;
    if (elapsed < window) return { allowed: false, retryAfter: Math.ceil((window - elapsed) / 1000) };
  }
  await kv.put(key, String(Date.now()), { expirationTtl: 24 * 60 * 60 });
  return { allowed: true };
}

const esc = (s: string) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]!));

export const POST: APIRoute = async (ctx) => {
  try {
    const form = await ctx.request.formData();
    const raw = Object.fromEntries(form.entries());
    const parsed = submitSchema.safeParse(raw);

    if (!parsed.success) {
      return Response.json({ success: false, error: parsed.error.issues[0]?.message ?? 'Invalid submission' }, { status: 400 });
    }
    const d = parsed.data;

    // Rate limit
    const ip = ctx.request.headers.get('cf-connecting-ip') ?? ctx.request.headers.get('x-forwarded-for') ?? 'unknown';
    const env = runtimeEnv(ctx);
    const kv = (env as any)?.RATE_LIMIT as KVNamespace | undefined;
    const rl = await rateLimit(ip, kv);
    if (!rl.allowed) {
      return Response.json(
        { success: false, error: `You've already submitted recently. Try again in ~${Math.ceil((rl.retryAfter ?? 0) / 3600)}h.` },
        { status: 429, headers: { 'retry-after': String(rl.retryAfter ?? 86400) } },
      );
    }

    const submissionId = generateSubmissionId('PR6');
    const submissionsTo = env.SUBMISSIONS_EMAIL ?? 'submissions@prime6records.com';

    // Confirmation to artist
    await sendEmail({
      to: d.email,
      subject: `Received — Prime6 Records [${submissionId}]`,
      html: emailTemplate({
        title: `Thanks, ${esc(d.artistName)}.`,
        preheader: `Submission ID ${submissionId} · We'll respond within 4-6 weeks if there's a fit.`,
        body: `
          <p>We've received your submission to Prime6 Records.</p>
          <p style="margin-top:16px;"><strong>Submission ID:</strong> <code style="background:#1A1A1A;border:1px solid #2A2A2A;padding:2px 8px;color:#D4B87A;">${submissionId}</code></p>
          <p style="margin-top:6px;"><strong>Track:</strong> <a href="${esc(d.streamingLink)}" style="color:#D4B87A;">${esc(d.streamingLink)}</a></p>
          <p style="margin-top:20px;">Our A&amp;R team reviews every submission manually. If there's a fit, you'll hear from us within <strong>4–6 weeks</strong>. Due to the volume we receive, we can only respond to submissions we're moving forward with.</p>
          <p style="margin-top:20px;">Keep making.</p>
          <p style="margin-top:24px;">— Peter E.<br/>Prime6 Records</p>
        `,
        meta: `PR6 · ${submissionId} · ${new Date().toISOString().slice(0, 10)}`,
      }),
    }, env);

    // Internal notification
    await sendEmail({
      to: submissionsTo,
      reply_to: d.email,
      subject: `[${submissionId}] ${d.artistName} · ${d.genre} · ${d.location}`,
      html: emailTemplate({
        title: `New submission · ${esc(d.artistName)}`,
        preheader: `${submissionId} · ${d.genre} · ${d.location}`,
        body: `
          <table width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;border-collapse:collapse;">
            ${[
              ['Submission ID', submissionId],
              ['Artist name', d.artistName],
              ['Legal name', d.legalName],
              ['Email', `<a href="mailto:${esc(d.email)}" style="color:#D4B87A;">${esc(d.email)}</a>`],
              ['Phone', d.phone || '—'],
              ['Location', d.location],
              ['Genre', d.genre],
              ['Track', `<a href="${esc(d.streamingLink)}" style="color:#D4B87A;">${esc(d.streamingLink)}</a>`],
              ['Instagram', d.instagram || '—'],
              ['TikTok', d.tiktok || '—'],
              ['Spotify', d.spotify || '—'],
              ['PRO', d.pro],
              ['Monthly listeners', String(d.monthlyListeners ?? '—')],
            ].map(([k, v]) => `<tr><td style="padding:6px 0;color:#888;font-family:'Courier New',monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;width:160px;vertical-align:top;">${esc(String(k))}</td><td style="padding:6px 0;">${v}</td></tr>`).join('')}
          </table>
          <p style="margin-top:24px;color:#888;font-family:'Courier New',monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;">Bio</p>
          <p style="margin-top:8px;">${esc(d.bio)}</p>
          <p style="margin-top:20px;color:#888;font-family:'Courier New',monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;">Why Prime6</p>
          <p style="margin-top:8px;">${esc(d.whyPrime6)}</p>
        `,
        meta: `IP ${ip} · UA ${esc(ctx.request.headers.get('user-agent') ?? '')}`,
      }),
    }, env);

    return Response.json({ success: true, submissionId });
  } catch (e) {
    console.error('[submit] error', e);
    return Response.json({ success: false, error: 'Server error' }, { status: 500 });
  }
};
