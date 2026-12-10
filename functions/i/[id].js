// Short QR link: /i/<itemId> serves the customer item page.
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  let res = await env.ASSETS.fetch(new URL("/item", url.origin));
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("Location");
    if (loc) res = await env.ASSETS.fetch(new URL(loc, url.origin));
  }
  const headers = new Headers(res.headers);
  headers.set("Cache-Control", "no-cache");
  return new Response(res.body, { status: 200, headers });
}
