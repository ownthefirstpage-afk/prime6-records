/**
 * Decap CMS GitHub OAuth handler for Cloudflare Pages Functions.
 *
 * Flow:
 *   1. Decap pops up window → /api/auth  (this function)
 *      We redirect to https://github.com/login/oauth/authorize with client_id + state.
 *   2. GitHub redirects back to /api/auth/callback
 *      We exchange ?code for access_token, render an HTML page that posts
 *      `authorization:github:success:{token:...,provider:'github'}` to the opener,
 *      which Decap's popup listener parses and stores.
 *
 * Env (set in Cloudflare Pages dashboard):
 *   GITHUB_CLIENT_ID — GitHub OAuth app client id
 *   GITHUB_CLIENT_SECRET — OAuth app client secret
 */

interface Env {
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const path = url.pathname;

  // Decap calls this to start the flow
  if (path === '/api/auth' || path === '/api/auth/' || path.endsWith('/api/auth')) {
    const clientId = context.env.GITHUB_CLIENT_ID;
    if (!clientId) return new Response('GITHUB_CLIENT_ID not configured', { status: 500 });
    const redirectUri = `${url.origin}/api/auth/callback`;
    const state = crypto.randomUUID();
    const authorize = new URL('https://github.com/login/oauth/authorize');
    authorize.searchParams.set('client_id', clientId);
    authorize.searchParams.set('redirect_uri', redirectUri);
    authorize.searchParams.set('scope', 'repo,user');
    authorize.searchParams.set('state', state);
    const headers = new Headers({
      Location: authorize.toString(),
      'Set-Cookie': `p6_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    });
    return new Response(null, { status: 302, headers });
  }

  // GitHub redirects here with ?code=…&state=…
  if (path.endsWith('/callback')) {
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    if (!code || !state) return renderError('Missing code or state.');

    const cookie = context.request.headers.get('cookie') ?? '';
    const saved = /p6_oauth_state=([^;]+)/.exec(cookie)?.[1];
    if (saved && saved !== state) return renderError('State mismatch.');

    // Exchange code for access token
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        client_id: context.env.GITHUB_CLIENT_ID,
        client_secret: context.env.GITHUB_CLIENT_SECRET,
        code,
      }),
    });
    const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: string; error_description?: string };
    if (!tokenJson.access_token) {
      return renderError(tokenJson.error_description ?? tokenJson.error ?? 'Token exchange failed.');
    }
    return renderSuccess(tokenJson.access_token);
  }

  return new Response('Not found', { status: 404 });
};

function renderSuccess(token: string): Response {
  const payload = JSON.stringify({ token, provider: 'github' });
  const body = `<!doctype html><html><head><meta charset="utf-8"><title>Authorized · Prime6 Records</title><style>html,body{background:#0A0A0A;color:#F5F5F0;font-family:monospace;display:grid;place-items:center;height:100vh;margin:0;}</style></head><body><div style="text-align:center;"><p>AUTHORIZED. You can close this window.</p></div><script>
(function() {
  function send(event, data) {
    var msg = 'authorization:github:' + event + ':' + data;
    if (!window.opener) return;
    window.opener.postMessage(msg, '*');
  }
  window.addEventListener('message', function(e) {
    if (e.data === 'authorizing:github') send('success', ${JSON.stringify(payload)});
  }, false);
  send('success', ${JSON.stringify(payload)});
})();
</script></body></html>`;
  return new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8', 'Set-Cookie': 'p6_oauth_state=; Path=/; Max-Age=0' } });
}

function renderError(message: string): Response {
  const body = `<!doctype html><html><head><meta charset="utf-8"><title>Error</title><style>html,body{background:#0A0A0A;color:#F5F5F0;font-family:monospace;display:grid;place-items:center;height:100vh;margin:0;}</style></head><body><div style="text-align:center;max-width:400px;"><p style="color:#D4B87A;">AUTH ERROR</p><p>${message.replace(/[<>&]/g, '')}</p></div><script>
(function() {
  if (window.opener) window.opener.postMessage('authorization:github:error:${JSON.stringify(message)}', '*');
})();
</script></body></html>`;
  return new Response(body, { status: 400, headers: { 'content-type': 'text/html; charset=utf-8' } });
}
