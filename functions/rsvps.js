// Host view of every RSVP: /rsvps?key=ADMIN_KEY (add &format=csv to download).
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (!env.ADMIN_KEY || url.searchParams.get('key') !== env.ADMIN_KEY) {
    return new Response('Not found', { status: 404 });
  }

  const rows = [];
  let cursor;
  do {
    const page = await env.RSVPS.list({ prefix: 'rsvp:', cursor });
    for (const { name } of page.keys) {
      const value = await env.RSVPS.get(name);
      if (value) rows.push(JSON.parse(value));
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  rows.sort((a, b) => a.name.localeCompare(b.name));

  const cols = ['name', 'contact', 'attending', 'golfers', 'dinner', 'friday', 'notes', 'updatedAt'];

  if (url.searchParams.get('format') === 'csv') {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
    return new Response(csv, {
      headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="dignam-murray-rsvps.csv"' },
    });
  }

  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const yes = rows.filter((r) => r.attending === 'yes');
  const dinnerTotal = yes.reduce((sum, r) => sum + (r.dinner || 0), 0);
  const golferTotal = yes.reduce((sum, r) => sum + (parseInt(r.golfers, 10) || 0), 0);

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>RSVPs | Dignam Murray Cup</title><link rel="stylesheet" href="/styles.css">
<style>table{width:100%;border-collapse:collapse;font-size:15px}th,td{text-align:left;padding:10px 12px 10px 0;border-bottom:1px solid var(--line);vertical-align:top}th{font-size:12px;text-transform:uppercase;letter-spacing:.1em;color:var(--muted)}.wrap{overflow-x:auto}</style></head>
<body><main class="page-head"><h1>RSVPs</h1>
<ul class="chips"><li>${rows.length} households</li><li>${yes.length} coming</li><li>${dinnerTotal} people</li><li>${golferTotal} of 24 golf spots</li></ul>
<p><a class="textlink" href="?key=${encodeURIComponent(env.ADMIN_KEY)}&format=csv">Download CSV</a></p>
<div class="wrap"><table><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>
${rows.map((r) => `<tr>${cols.map((c) => `<td>${esc(r[c])}</td>`).join('')}</tr>`).join('')}
</tbody></table></div></main></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
