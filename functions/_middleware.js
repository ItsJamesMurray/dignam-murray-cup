// Family password gate. Every request needs the auth cookie except the login page and what it loads.
const PUBLIC_PATHS = new Set(['/login', '/login.html', '/api/login', '/styles.css', '/img/hero-sunrise.jpg', '/img/og.jpg', '/img/mark.svg', '/favicon.svg']);

export async function authToken(env) {
  const data = new TextEncoder().encode(`${env.SITE_PASSWORD}:${env.AUTH_SALT}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function readCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  const match = header.split(/;\s*/).find((c) => c.startsWith(`${name}=`));
  return match ? match.slice(name.length + 1) : null;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // www is the main address; send the bare domain there.
  if (url.hostname === 'dignam-murray.com') {
    url.hostname = 'www.dignam-murray.com';
    return Response.redirect(url.toString(), 301);
  }

  if (PUBLIC_PATHS.has(url.pathname)) return next();

  if (!env.SITE_PASSWORD || !env.AUTH_SALT) {
    return new Response('Site password is not configured.', { status: 500 });
  }

  if (readCookie(request, 'dmc_auth') === (await authToken(env))) return next();

  if (url.pathname.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: 'Sign in first.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const login = new URL('/login.html', url);
  login.searchParams.set('next', url.pathname + url.search);
  return Response.redirect(login.toString(), 302);
}
