import type { APIRoute } from 'astro';

export const prerender = false;

// Dynamic OG image endpoint — generates an inline SVG (served as image/svg+xml)
// which Cloudflare will cache. Cheaper than Satori + Sharp.
export const GET: APIRoute = async (ctx) => {
  const url = new URL(ctx.request.url);
  const title = url.searchParams.get('title') ?? 'Prime6 Records';
  const subtitle = url.searchParams.get('subtitle') ?? 'Toronto · Global · Prime';

  const safe = (s: string) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]!));
  const safeTitle = safe(title).slice(0, 80);
  const safeSub = safe(subtitle).slice(0, 80);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0%" stop-color="#0A0A0A"/><stop offset="100%" stop-color="#141820"/>
</linearGradient>
<pattern id="hex" width="80" height="69" patternUnits="userSpaceOnUse">
<path d="M40 6 74 24v32L40 74 6 56V24Z" fill="none" stroke="#1B3A6B" stroke-opacity="0.28" stroke-width="0.8"/>
</pattern>
</defs>
<rect width="1200" height="630" fill="url(#bg)"/>
<rect width="1200" height="630" fill="url(#hex)"/>
<g transform="translate(80 100)">
<path d="M50 8 92 29v44L50 94 8 73V29Z" fill="none" stroke="#D4B87A" stroke-width="1.4"/>
<text x="50" y="67" text-anchor="middle" font-family="Georgia, serif" font-size="46" fill="#F5F5F0" font-weight="600">6</text>
</g>
<text x="200" y="160" font-family="Courier New, monospace" font-size="18" letter-spacing="6" fill="#D4B87A">PRIME6 RECORDS</text>
<foreignObject x="80" y="230" width="1040" height="240">
<div xmlns="http://www.w3.org/1999/xhtml" style="font-family:Georgia,serif;font-size:84px;line-height:1.02;color:#F5F5F0;font-weight:500;letter-spacing:-3px;">${safeTitle}</div>
</foreignObject>
<text x="80" y="560" font-family="Georgia, serif" font-size="32" fill="#888" font-style="italic" letter-spacing="-1">${safeSub}</text>
<line x1="80" y1="592" x2="1120" y2="592" stroke="#2A2A2A" stroke-width="1"/>
<text x="80" y="615" font-family="Courier New, monospace" font-size="14" letter-spacing="4" fill="#888">TORONTO · CANADA · PRIME6RECORDS.COM</text>
</svg>`;

  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml',
      'cache-control': 'public, max-age=3600',
    },
  });
};
