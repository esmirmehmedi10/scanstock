// ScanStock API (Cloudflare Pages Functions).
// Bindings: DB (D1), IMAGES (KV). Optional secrets: RESEND_API_KEY, MAIL_FROM.

const SESSION_DAYS = 30;
const enc = new TextEncoder();

export async function onRequest(context) {
  const { request, env, params } = context;
  const parts = (params.path || []).map(decodeURIComponent);
  const method = request.method;
  try {
    const route = parts.join("/");
    // ---------- auth ----------
    if (route === "auth/register" && method === "POST") return register(request, env);
    if (route === "auth/login" && method === "POST") return login(request, env);
    if (route === "auth/logout" && method === "POST") return logout(request, env);

    // ---------- public ----------
    if (parts[0] === "public") {
      if (parts[1] === "item" && parts[2] && method === "GET") return publicItem(env, parts[2], new URL(request.url));
      if (parts[1] === "image" && parts[2] && method === "GET") return image(env, parts[2]);
      if (route === "public/reserve" && method === "POST") return reserve(context);
      if (route === "public/ask" && method === "POST") return ask(context);
      if (parts[1] === "thread" && parts[2] && method === "GET") return thread(env, parts[2]);
      return json({ error: "not_found" }, 404);
    }

    // ---------- admin ----------
    if (parts[0] === "admin") {
      const shop = await currentShop(request, env);
      if (!shop) return json({ error: "unauthorized" }, 401);
      return admin(context, shop, parts.slice(1), method);
    }
    return json({ error: "not_found" }, 404);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code }, e.status);
    console.error(e);
    return json({ error: "server_error" }, 500);
  }
}

// =====================================================================
// helpers
// =====================================================================
class HttpError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const fail = (status, code) => { throw new HttpError(status, code); };

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });
}
async function body(request) {
  try { return await request.json(); } catch { fail(400, "bad_json"); }
}
const str = (v, max) => String(v ?? "").trim().slice(0, max);
const int = (v, min, max, def = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
const nowIso = () => new Date().toISOString();
const isEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

function rid(len = 12) {
  const abc = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  let s = ""; for (const b of bytes) s += abc[b % abc.length];
  return s;
}
function b64url(buf) {
  const bytes = new Uint8Array(buf); let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function hex(buf) { return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join(""); }

async function hashPassword(password, saltHex) {
  const salt = saltHex ? new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16))) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256);
  return { hash: hex(bits), salt: hex(salt) };
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function cookieOf(request, name) {
  const c = request.headers.get("Cookie") || "";
  const m = c.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? m[1] : null;
}
function sessionCookie(token, maxAge) {
  return `ss_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
async function currentShop(request, env) {
  const token = cookieOf(request, "ss_session");
  if (!token) return null;
  return env.DB.prepare("SELECT s.* FROM sessions x JOIN shops s ON s.id = x.shop_id WHERE x.token = ? AND x.expires_at > ?")
    .bind(token, Date.now()).first();
}
function publicShop(s) {
  const { pass_hash, salt, ...rest } = s; return rest;
}

// =====================================================================
// auth
// =====================================================================
async function startSession(env, shopId, extra = {}) {
  const token = rid(40);
  await env.DB.prepare("INSERT INTO sessions (token, shop_id, expires_at) VALUES (?, ?, ?)")
    .bind(token, shopId, Date.now() + SESSION_DAYS * 864e5).run();
  return json({ ok: true, ...extra }, 200, { "Set-Cookie": sessionCookie(token, SESSION_DAYS * 86400) });
}
async function register(request, env) {
  const d = await body(request);
  const email = str(d.email, 160).toLowerCase(), password = String(d.password || ""), name = str(d.name, 80);
  if (!isEmail(email) || !name) fail(400, "invalid");
  if (password.length < 8) fail(400, "weak_password");
  const exists = await env.DB.prepare("SELECT id FROM shops WHERE email = ?").bind(email).first();
  if (exists) fail(409, "email_taken");
  const { hash, salt } = await hashPassword(password);
  const id = rid(10);
  const lang = ["fr", "en", "de", "pt"].includes(d.lang) ? d.lang : "fr";
  await env.DB.prepare("INSERT INTO shops (id, email, pass_hash, salt, name, lang, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(id, email, hash, salt, name, lang, nowIso()).run();
  return startSession(env, id);
}
async function login(request, env) {
  const d = await body(request);
  const email = str(d.email, 160).toLowerCase(), password = String(d.password || "");
  const shop = await env.DB.prepare("SELECT * FROM shops WHERE email = ?").bind(email).first();
  if (!shop) { await hashPassword(password); fail(401, "bad_login"); }
  const { hash } = await hashPassword(password, shop.salt);
  if (!safeEqual(hash, shop.pass_hash)) fail(401, "bad_login");
  return startSession(env, shop.id);
}
async function logout(request, env) {
  const token = cookieOf(request, "ss_session");
  if (token) await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });
}

// =====================================================================
// public (customer) endpoints
// =====================================================================
async function loadItem(env, id) {
  const item = await env.DB.prepare("SELECT * FROM items WHERE id = ?").bind(id).first();
  if (!item) return null;
  const { results } = await env.DB.prepare("SELECT id, color, size, qty FROM variants WHERE item_id = ? ORDER BY pos").bind(id).all();
  return { ...item, variants: results };
}
async function publicItem(env, id, url) {
  const item = await loadItem(env, id);
  if (!item || !item.active) fail(404, "not_found");
  const shop = await env.DB.prepare("SELECT id, name, address, phone, hours, hold_hours FROM shops WHERE id = ?").bind(item.shop_id).first();
  if (!url.searchParams.has("noscan")) await env.DB.prepare("UPDATE items SET scans = scans + 1 WHERE id = ?").bind(id).run();
  return json({
    item: { id: item.id, name: item.name, price_cents: item.price_cents, description: item.description, ref: item.ref, has_image: !!item.has_image, updated_at: item.updated_at, variants: item.variants },
    shop,
  });
}
async function image(env, id) {
  const { value, metadata } = await env.IMAGES.getWithMetadata("img:" + id, { type: "arrayBuffer" });
  if (!value) return new Response("Not found", { status: 404 });
  return new Response(value, { headers: { "Content-Type": metadata?.type || "image/jpeg", "Cache-Control": "public, max-age=300" } });
}
async function reserve({ request, env, waitUntil }) {
  const d = await body(request);
  if (d.website) fail(400, "invalid");
  const name = str(d.name, 80), phone = str(d.phone, 40);
  if (!name || phone.replace(/\D/g, "").length < 6) fail(400, "invalid");
  const item = await env.DB.prepare("SELECT * FROM items WHERE id = ? AND active = 1").bind(str(d.itemId, 40)).first();
  if (!item) fail(404, "not_found");
  const v = await env.DB.prepare("SELECT * FROM variants WHERE id = ? AND item_id = ?").bind(str(d.variantId, 40), item.id).first();
  if (!v) fail(404, "not_found");
  const upd = await env.DB.prepare("UPDATE variants SET qty = qty - 1 WHERE id = ? AND qty > 0").bind(v.id).run();
  if (!upd.meta.changes) fail(409, "sold_out");
  const shop = await env.DB.prepare("SELECT * FROM shops WHERE id = ?").bind(item.shop_id).first();
  const code = rid(4).toUpperCase();
  const holdUntil = new Date(Date.now() + (shop.hold_hours || 4) * 36e5).toISOString();
  const label = [v.color, v.size].filter(Boolean).join(" · ");
  await env.DB.prepare("INSERT INTO reservations (id, shop_id, item_id, variant_id, item_name, variant_label, customer_name, customer_phone, code, hold_until, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
    .bind(rid(), shop.id, item.id, v.id, item.name, label, name, phone, code, holdUntil, nowIso()).run();
  await env.DB.prepare("UPDATE items SET updated_at = ? WHERE id = ?").bind(nowIso(), item.id).run();
  waitUntil(notify(env, request, shop, `New reservation: ${item.name}${label ? " (" + label + ")" : ""}`, `${name} · ${phone}\nCode ${code}`));
  return json({ ok: true, code, hold_until: holdUntil, label });
}
async function ask({ request, env, waitUntil }) {
  const d = await body(request);
  if (d.website) fail(400, "invalid");
  const text = str(d.body, 1000);
  if (!text) fail(400, "invalid");
  const item = await env.DB.prepare("SELECT * FROM items WHERE id = ? AND active = 1").bind(str(d.itemId, 40)).first();
  if (!item) fail(404, "not_found");
  const shop = await env.DB.prepare("SELECT * FROM shops WHERE id = ?").bind(item.shop_id).first();
  const threadId = /^[a-z0-9]{24}$/.test(d.thread || "") ? d.thread : rid(24);
  await env.DB.prepare("INSERT INTO messages (id, shop_id, item_id, item_name, thread, customer_name, contact, body, created_at) VALUES (?,?,?,?,?,?,?,?,?)")
    .bind(rid(), shop.id, item.id, item.name, threadId, str(d.name, 80), str(d.contact, 120), text, nowIso()).run();
  waitUntil(notify(env, request, shop, `New question: ${item.name}`, text));
  return json({ ok: true, thread: threadId });
}
async function thread(env, token) {
  if (!/^[a-z0-9]{24}$/.test(token)) fail(404, "not_found");
  const { results } = await env.DB.prepare("SELECT body, reply, created_at, replied_at FROM messages WHERE thread = ? ORDER BY created_at").bind(token).all();
  return json({ messages: results });
}

// =====================================================================
// admin endpoints
// =====================================================================
async function admin(context, shop, p, method) {
  const { request, env } = context;
  const r = p.join("/");

  if (r === "me" && method === "GET") return json({ shop: publicShop(shop) });
  if (r === "me" && method === "PUT") {
    const d = await body(request);
    const till = ["", "sumup", "lightspeed", "zettle", "other"].includes(d.till_provider) ? d.till_provider : shop.till_provider;
    await env.DB.prepare("UPDATE shops SET name=?, address=?, phone=?, hours=?, hold_hours=?, lang=?, email_alerts=?, till_provider=? WHERE id=?")
      .bind(str(d.name, 80) || shop.name, str(d.address, 160), str(d.phone, 40), str(d.hours, 200), int(d.hold_hours, 1, 72, 4),
        ["fr", "en", "de", "pt"].includes(d.lang) ? d.lang : shop.lang, d.email_alerts ? 1 : 0, till, shop.id).run();
    return json({ ok: true });
  }
  if (r === "password" && method === "POST") {
    const d = await body(request);
    const { hash } = await hashPassword(String(d.current || ""), shop.salt);
    if (!safeEqual(hash, shop.pass_hash)) fail(401, "bad_login");
    if (String(d.next || "").length < 8) fail(400, "weak_password");
    const n = await hashPassword(String(d.next));
    await env.DB.prepare("UPDATE shops SET pass_hash=?, salt=? WHERE id=?").bind(n.hash, n.salt, shop.id).run();
    return json({ ok: true });
  }

  if (r === "summary" && method === "GET") {
    await expireReservations(env, shop.id);
    const one = (sql) => env.DB.prepare(sql).bind(shop.id).first();
    const [res, msg, items, scans] = await Promise.all([
      one("SELECT COUNT(*) n FROM reservations WHERE shop_id=? AND status='new'"),
      one("SELECT COUNT(*) n FROM messages WHERE shop_id=? AND status='new'"),
      one("SELECT COUNT(*) n FROM items WHERE shop_id=?"),
      one("SELECT COALESCE(SUM(scans),0) n FROM items WHERE shop_id=?"),
    ]);
    const today = new Date().toISOString().slice(0, 10);
    const resToday = await env.DB.prepare("SELECT COUNT(*) n FROM reservations WHERE shop_id=? AND created_at >= ?").bind(shop.id, today).first();
    const { results: top } = await env.DB.prepare("SELECT id, name, scans FROM items WHERE shop_id=? AND scans > 0 ORDER BY scans DESC LIMIT 5").bind(shop.id).all();
    const { results: low } = await env.DB.prepare("SELECT i.id, i.name, v.color, v.size, v.qty FROM variants v JOIN items i ON i.id = v.item_id WHERE i.shop_id=? AND i.active=1 AND v.qty <= 1 ORDER BY v.qty, i.name LIMIT 8").bind(shop.id).all();
    return json({ lang: shop.lang, newReservations: res.n, newMessages: msg.n, items: items.n, scans: scans.n, reservationsToday: resToday.n, top, low });
  }

  // items
  if (r === "items" && method === "GET") {
    const { results: items } = await env.DB.prepare("SELECT id, name, price_cents, ref, has_image, active, scans, updated_at FROM items WHERE shop_id=? ORDER BY created_at DESC").bind(shop.id).all();
    const { results: vs } = await env.DB.prepare("SELECT v.item_id, v.id, v.color, v.size, v.qty FROM variants v JOIN items i ON i.id=v.item_id WHERE i.shop_id=? ORDER BY v.pos").bind(shop.id).all();
    const by = {}; for (const v of vs) (by[v.item_id] ||= []).push(v);
    return json({ items: items.map((i) => ({ ...i, variants: by[i.id] || [] })) });
  }
  if (r === "items" && method === "POST") {
    const d = await body(request);
    const id = rid(10), t = nowIso();
    const name = str(d.name, 120); if (!name) fail(400, "invalid");
    await env.DB.prepare("INSERT INTO items (id, shop_id, name, price_cents, description, ref, active, updated_at, created_at) VALUES (?,?,?,?,?,?,?,?,?)")
      .bind(id, shop.id, name, int(d.price_cents, 0, 10_000_000), str(d.description, 600), str(d.ref, 40), d.active === false ? 0 : 1, t, t).run();
    await saveVariants(env, id, d.variants);
    return json({ ok: true, id });
  }
  if (p[0] === "items" && p[1]) {
    const item = await env.DB.prepare("SELECT * FROM items WHERE id=? AND shop_id=?").bind(p[1], shop.id).first();
    if (!item) fail(404, "not_found");
    if (p.length === 2 && method === "GET") return json({ item: await loadItem(env, item.id) });
    if (p.length === 2 && method === "PUT") {
      const d = await body(request);
      await env.DB.prepare("UPDATE items SET name=?, price_cents=?, description=?, ref=?, active=?, updated_at=? WHERE id=?")
        .bind(str(d.name, 120) || item.name, int(d.price_cents, 0, 10_000_000), str(d.description, 600), str(d.ref, 40), d.active === false ? 0 : 1, nowIso(), item.id).run();
      if (Array.isArray(d.variants)) await saveVariants(env, item.id, d.variants);
      return json({ ok: true });
    }
    if (p.length === 2 && method === "DELETE") {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM variants WHERE item_id=?").bind(item.id),
        env.DB.prepare("DELETE FROM items WHERE id=?").bind(item.id),
      ]);
      await env.IMAGES.delete("img:" + item.id);
      return json({ ok: true });
    }
    if (p[2] === "image" && method === "PUT") {
      const d = await body(request);
      const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(d.dataUrl || ""));
      if (!m) fail(400, "invalid");
      const bin = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
      if (bin.length > 1_500_000) fail(413, "too_large");
      await env.IMAGES.put("img:" + item.id, bin, { metadata: { type: m[1] } });
      await env.DB.prepare("UPDATE items SET has_image=1, updated_at=? WHERE id=?").bind(nowIso(), item.id).run();
      return json({ ok: true });
    }
    if (p[2] === "image" && method === "DELETE") {
      await env.IMAGES.delete("img:" + item.id);
      await env.DB.prepare("UPDATE items SET has_image=0 WHERE id=?").bind(item.id).run();
      return json({ ok: true });
    }
  }
  if (r === "import" && method === "POST") {
    const d = await body(request);
    const list = Array.isArray(d.items) ? d.items.slice(0, 200) : [];
    if (!list.length) fail(400, "invalid");
    const { results: existing } = await env.DB.prepare("SELECT id, name FROM items WHERE shop_id=?").bind(shop.id).all();
    const byName = new Map(existing.map((e) => [e.name.trim().toLowerCase(), e.id]));
    const t = nowIso();
    const stmts = [];
    let added = 0, updated = 0;
    for (const raw of list) {
      const name = str(raw.name, 120);
      if (!name) continue;
      const vars = (Array.isArray(raw.variants) ? raw.variants : []).slice(0, 300).map((v) => ({ color: str(v.color, 40), size: str(v.size, 20), qty: int(v.qty, 0, 99999) }));
      if (!vars.length) vars.push({ color: "", size: "", qty: 0 });
      const price = int(raw.price_cents, 0, 10_000_000);
      const id = byName.get(name.toLowerCase());
      if (!id) {
        const nid = rid(10);
        byName.set(name.toLowerCase(), nid);
        stmts.push(env.DB.prepare("INSERT INTO items (id, shop_id, name, price_cents, description, ref, active, updated_at, created_at) VALUES (?,?,?,?,?,?,1,?,?)")
          .bind(nid, shop.id, name, price, str(raw.description, 600), str(raw.ref, 40), t, t));
        const seen = new Set();
        vars.forEach((v, i) => {
          const k = v.color + "|" + v.size;
          if (seen.has(k)) return; seen.add(k);
          stmts.push(env.DB.prepare("INSERT INTO variants (id, item_id, color, size, qty, pos) VALUES (?,?,?,?,?,?)").bind(rid(10), nid, v.color, v.size, v.qty, i));
        });
        added++;
      } else {
        const { results: old } = await env.DB.prepare("SELECT id, color, size, pos FROM variants WHERE item_id=?").bind(id).all();
        const map = new Map(old.map((o) => [o.color + "|" + o.size, o.id]));
        let pos = old.reduce((m, o) => Math.max(m, o.pos), -1) + 1;
        for (const v of vars) {
          const k = v.color + "|" + v.size;
          if (map.has(k)) stmts.push(env.DB.prepare("UPDATE variants SET qty=? WHERE id=?").bind(v.qty, map.get(k)));
          else { const vid = rid(10); map.set(k, vid); stmts.push(env.DB.prepare("INSERT INTO variants (id, item_id, color, size, qty, pos) VALUES (?,?,?,?,?,?)").bind(vid, id, v.color, v.size, v.qty, pos++)); }
        }
        // a single empty "one size" placeholder is dropped once real versions arrive
        const blank = old.find((o) => !o.color && !o.size);
        if (blank && old.length === 1 && vars.some((v) => v.color || v.size)) stmts.push(env.DB.prepare("DELETE FROM variants WHERE id=?").bind(blank.id));
        if (price) stmts.push(env.DB.prepare("UPDATE items SET price_cents=?, updated_at=? WHERE id=?").bind(price, t, id));
        else stmts.push(env.DB.prepare("UPDATE items SET updated_at=? WHERE id=?").bind(t, id));
        updated++;
      }
    }
    for (let i = 0; i < stmts.length; i += 400) await env.DB.batch(stmts.slice(i, i + 400));
    return json({ ok: true, added, updated });
  }
  if (p[0] === "variants" && p[1] && method === "PATCH") {
    const d = await body(request);
    const v = await env.DB.prepare("SELECT v.* FROM variants v JOIN items i ON i.id=v.item_id WHERE v.id=? AND i.shop_id=?").bind(p[1], shop.id).first();
    if (!v) fail(404, "not_found");
    const qty = d.qty !== undefined ? int(d.qty, 0, 99999) : Math.max(0, v.qty + int(d.delta, -999, 999));
    await env.DB.batch([
      env.DB.prepare("UPDATE variants SET qty=? WHERE id=?").bind(qty, v.id),
      env.DB.prepare("UPDATE items SET updated_at=? WHERE id=?").bind(nowIso(), v.item_id),
    ]);
    return json({ ok: true, qty });
  }

  // reservations
  if (r === "reservations" && method === "GET") {
    await expireReservations(env, shop.id);
    const { results } = await env.DB.prepare("SELECT * FROM reservations WHERE shop_id=? ORDER BY created_at DESC LIMIT 200").bind(shop.id).all();
    return json({ reservations: results });
  }
  if (p[0] === "reservations" && p[1] && method === "PATCH") {
    const d = await body(request);
    const status = ["new", "ready", "collected", "cancelled"].includes(d.status) ? d.status : null;
    if (!status) fail(400, "invalid");
    const res = await env.DB.prepare("SELECT * FROM reservations WHERE id=? AND shop_id=?").bind(p[1], shop.id).first();
    if (!res) fail(404, "not_found");
    const wasHolding = res.status === "new" || res.status === "ready";
    const stmts = [env.DB.prepare("UPDATE reservations SET status=? WHERE id=?").bind(status, res.id)];
    if (wasHolding && status === "cancelled") stmts.push(env.DB.prepare("UPDATE variants SET qty = qty + 1 WHERE id=?").bind(res.variant_id));
    await env.DB.batch(stmts);
    return json({ ok: true });
  }

  // messages
  if (r === "messages" && method === "GET") {
    const { results } = await env.DB.prepare("SELECT * FROM messages WHERE shop_id=? ORDER BY created_at DESC LIMIT 200").bind(shop.id).all();
    return json({ messages: results });
  }
  if (p[0] === "messages" && p[1]) {
    const m = await env.DB.prepare("SELECT * FROM messages WHERE id=? AND shop_id=?").bind(p[1], shop.id).first();
    if (!m) fail(404, "not_found");
    const d = await body(request);
    if (p[2] === "reply" && method === "POST") {
      const reply = str(d.reply, 1000); if (!reply) fail(400, "invalid");
      await env.DB.prepare("UPDATE messages SET reply=?, status='answered', replied_at=? WHERE id=?").bind(reply, nowIso(), m.id).run();
      return json({ ok: true });
    }
    if (p.length === 2 && method === "PATCH") {
      const status = ["new", "answered", "done"].includes(d.status) ? d.status : "done";
      await env.DB.prepare("UPDATE messages SET status=? WHERE id=?").bind(status, m.id).run();
      return json({ ok: true });
    }
  }

  // phone notifications
  if (r === "push/key" && method === "GET") return json({ key: (await vapidKeys(env)).pub });
  if (r === "push/subscribe" && method === "POST") {
    const d = await body(request);
    const endpoint = str(d.endpoint, 1000);
    if (!/^https:\/\//.test(endpoint)) fail(400, "invalid");
    await env.DB.prepare("INSERT OR REPLACE INTO push_subs (endpoint, shop_id, created_at) VALUES (?,?,?)").bind(endpoint, shop.id, nowIso()).run();
    return json({ ok: true });
  }
  if (r === "push/unsubscribe" && method === "POST") {
    const d = await body(request);
    await env.DB.prepare("DELETE FROM push_subs WHERE endpoint=? AND shop_id=?").bind(str(d.endpoint, 1000), shop.id).run();
    return json({ ok: true });
  }
  if (r === "push/test" && method === "POST") {
    const sent = await sendPushes(env, request, shop.id);
    return json({ ok: true, sent });
  }
  if (r === "email/status" && method === "GET") return json({ configured: !!env.RESEND_API_KEY });

  fail(404, "not_found");
}

async function saveVariants(env, itemId, list) {
  const rows = (Array.isArray(list) ? list : []).slice(0, 200).map((v, i) => ({
    color: str(v.color, 40), size: str(v.size, 20), qty: int(v.qty, 0, 99999), pos: i, id: str(v.id, 20),
  }));
  if (!rows.length) rows.push({ color: "", size: "", qty: 0, pos: 0, id: "" });
  const { results: old } = await env.DB.prepare("SELECT id, color, size FROM variants WHERE item_id=?").bind(itemId).all();
  const keep = new Map(old.map((o) => [o.color + "|" + o.size, o.id]));
  const stmts = [env.DB.prepare("DELETE FROM variants WHERE item_id=?").bind(itemId)];
  for (const v of rows) {
    const id = keep.get(v.color + "|" + v.size) || rid(10);
    stmts.push(env.DB.prepare("INSERT INTO variants (id, item_id, color, size, qty, pos) VALUES (?,?,?,?,?,?)").bind(id, itemId, v.color, v.size, v.qty, v.pos));
  }
  await env.DB.batch(stmts);
}

async function expireReservations(env, shopId) {
  const { results } = await env.DB.prepare("SELECT id, variant_id FROM reservations WHERE shop_id=? AND status IN ('new','ready') AND hold_until < ?").bind(shopId, nowIso()).all();
  if (!results.length) return;
  const stmts = [];
  for (const r of results) {
    stmts.push(env.DB.prepare("UPDATE reservations SET status='expired' WHERE id=?").bind(r.id));
    stmts.push(env.DB.prepare("UPDATE variants SET qty = qty + 1 WHERE id=?").bind(r.variant_id));
  }
  await env.DB.batch(stmts);
}

// =====================================================================
// alerts: email (Resend, optional) and phone push (Web Push, VAPID, no payload)
// =====================================================================
async function notify(env, request, shop, subject, text) {
  const jobs = [sendPushes(env, request, shop.id)];
  if (env.RESEND_API_KEY && shop.email_alerts) {
    const origin = new URL(request.url).origin;
    jobs.push(fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.MAIL_FROM || "ScanStock <onboarding@resend.dev>",
        to: [shop.email],
        subject: `ScanStock · ${subject}`,
        text: `${subject}\n\n${text}\n\n${origin}/admin`,
      }),
    }).catch((e) => console.error("email", e)));
  }
  await Promise.all(jobs);
}

async function vapidKeys(env) {
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key='vapid'").first();
  if (row) return JSON.parse(row.value);
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pub = b64url(await crypto.subtle.exportKey("raw", pair.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const keys = { pub, jwk };
  await env.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('vapid', ?)").bind(JSON.stringify(keys)).run();
  const again = await env.DB.prepare("SELECT value FROM settings WHERE key='vapid'").first();
  return JSON.parse(again.value);
}

async function sendPushes(env, request, shopId) {
  const { results } = await env.DB.prepare("SELECT endpoint FROM push_subs WHERE shop_id=?").bind(shopId).all();
  if (!results.length) return 0;
  const keys = await vapidKeys(env);
  const priv = await crypto.subtle.importKey("jwk", keys.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const subject = new URL(request.url).origin;
  let sent = 0;
  await Promise.all(results.map(async ({ endpoint }) => {
    try {
      const aud = new URL(endpoint).origin;
      const head = b64url(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
      const claims = b64url(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
      const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, priv, enc.encode(`${head}.${claims}`));
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `vapid t=${head}.${claims}.${b64url(sig)}, k=${keys.pub}`, TTL: "86400", Urgency: "high", "Content-Length": "0" },
      });
      if (res.status === 404 || res.status === 410) await env.DB.prepare("DELETE FROM push_subs WHERE endpoint=?").bind(endpoint).run();
      else if (res.ok) sent++;
    } catch (e) { console.error("push", e); }
  }));
  return sent;
}
