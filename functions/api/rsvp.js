// Stores one RSVP per household name in KV. Sending again with the same name replaces it.
const clip = (v, n) => String(v ?? '').trim().slice(0, n);

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Send the form as JSON.' }, 400);
  }

  const rsvp = {
    name: clip(body.name, 100),
    contact: clip(body.contact, 120),
    attending: ['yes', 'maybe', 'no'].includes(body.attending) ? body.attending : 'yes',
    golfers: Math.max(0, Math.min(20, parseInt(body.golfers, 10) || 0)),
    dinner: Math.max(0, Math.min(20, parseInt(body.dinner, 10) || 0)),
    friday: ['yes', 'no', 'unsure'].includes(body.friday) ? body.friday : 'unsure',
    notes: clip(body.notes, 1000),
    updatedAt: new Date().toISOString(),
  };

  if (!rsvp.name || !rsvp.contact) return json({ error: 'Name and contact are required.' }, 400);

  const key = `rsvp:${rsvp.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  await env.RSVPS.put(key, JSON.stringify(rsvp));
  return json({ ok: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}
