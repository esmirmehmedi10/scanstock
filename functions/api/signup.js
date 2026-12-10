// Cloudflare Pages Function: stores early-access sign-ups in the KV namespace bound as SIGNUPS.
export async function onRequestPost({ request, env }) {
  let data;
  try { data = await request.json(); } catch { return json({ error: "bad_json" }, 400); }
  const clean = (v, max) => String(v ?? "").trim().slice(0, max);
  const shop = clean(data.shop, 120);
  const email = clean(data.email, 160).toLowerCase();
  if (!shop || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "invalid" }, 400);
  if (!env.SIGNUPS) return json({ error: "storage_missing" }, 500);
  const entry = {
    shop, email,
    type: clean(data.type, 40),
    city: clean(data.city, 80),
    lang: clean(data.lang, 5),
    at: new Date().toISOString(),
  };
  await env.SIGNUPS.put(`signup:${entry.at}:${email}`, JSON.stringify(entry));
  return json({ ok: true });
}

export function onRequest() {
  return json({ error: "method_not_allowed" }, 405);
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
