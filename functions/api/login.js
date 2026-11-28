import { authToken } from '../_middleware.js';

const ONE_YEAR = 60 * 60 * 24 * 365;

export async function onRequestPost({ request, env }) {
  const form = await request.formData();
  const password = String(form.get('password') || '').trim();
  const next = String(form.get('next') || '/');
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/';
  const origin = new URL(request.url).origin;

  if (password.toLowerCase() !== String(env.SITE_PASSWORD).toLowerCase()) {
    return Response.redirect(`${origin}/login.html?error=1&next=${encodeURIComponent(safeNext)}`, 303);
  }

  return new Response(null, {
    status: 303,
    headers: {
      Location: `${origin}${safeNext}`,
      'Set-Cookie': `dmc_auth=${await authToken(env)}; Path=/; Max-Age=${ONE_YEAR}; HttpOnly; Secure; SameSite=Lax`,
    },
  });
}
