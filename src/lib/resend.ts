import type { APIContext } from 'astro';

type EmailPayload = {
  to: string | string[];
  subject: string;
  html: string;
  reply_to?: string;
};

export async function sendEmail(payload: EmailPayload, env: Record<string, any>): Promise<{ ok: boolean; id?: string; error?: string }> {
  const apiKey = env.RESEND_API_KEY ?? import.meta.env.RESEND_API_KEY;
  const from = env.RESEND_FROM_EMAIL ?? import.meta.env.RESEND_FROM_EMAIL ?? 'Prime6 Records <hello@prime6records.com>';

  if (!apiKey) {
    console.warn('[resend] RESEND_API_KEY not set — email not sent. Payload:', payload.subject);
    return { ok: false, error: 'Email service not configured' };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: Array.isArray(payload.to) ? payload.to : [payload.to],
        subject: payload.subject,
        html: payload.html,
        reply_to: payload.reply_to,
      }),
    });
    if (!res.ok) {
      const t = await res.text();
      return { ok: false, error: `Resend ${res.status}: ${t}` };
    }
    const j = await res.json() as { id?: string };
    return { ok: true, id: j.id };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export function runtimeEnv(ctx: APIContext): Record<string, any> {
  // Cloudflare Pages: runtime vars available on locals.runtime.env; local dev: fall back to import.meta.env
  const rt = (ctx.locals as any)?.runtime?.env;
  return rt ?? import.meta.env ?? {};
}

export const emailTemplate = (args: {
  preheader?: string;
  title: string;
  body: string;
  meta?: string;
}) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${args.title}</title></head>
<body style="margin:0;padding:0;background:#0A0A0A;color:#F5F5F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Inter,sans-serif;">
  ${args.preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${args.preheader}</div>` : ''}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0A0A0A;padding:40px 20px;">
    <tr><td align="center">
      <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="max-width:560px;background:#0A0A0A;border:1px solid #2A2A2A;">
        <tr><td style="padding:32px 32px 0;">
          <div style="font-family:'Courier New',monospace;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#D4B87A;">Prime6 Records</div>
        </td></tr>
        <tr><td style="padding:24px 32px 16px;">
          <h1 style="font-family:Georgia,serif;font-size:32px;line-height:1.1;margin:0;letter-spacing:-0.02em;color:#F5F5F0;font-weight:500;">${args.title}</h1>
        </td></tr>
        <tr><td style="padding:0 32px 24px;font-size:15px;line-height:1.6;color:#F5F5F0;">${args.body}</td></tr>
        ${args.meta ? `<tr><td style="padding:0 32px 24px;border-top:1px solid #2A2A2A;padding-top:20px;font-family:'Courier New',monospace;font-size:11px;color:#888;letter-spacing:0.15em;text-transform:uppercase;">${args.meta}</td></tr>` : ''}
        <tr><td style="padding:20px 32px 28px;border-top:1px solid #2A2A2A;font-family:'Courier New',monospace;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#888;">
          Prime6 Records Inc. · Toronto, Canada · 647-391-5336
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
