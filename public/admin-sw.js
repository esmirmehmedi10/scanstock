// ScanStock admin service worker: phone notifications.
const T = {
  fr: { res: (n) => (n === 1 ? "1 nouvelle réservation" : n + " nouvelles réservations"), msg: (n) => (n === 1 ? "1 question sans réponse" : n + " questions sans réponse"), none: "Ouvrez ScanStock pour voir les nouveautés." },
  en: { res: (n) => (n === 1 ? "1 new reservation" : n + " new reservations"), msg: (n) => (n === 1 ? "1 unanswered question" : n + " unanswered questions"), none: "Open ScanStock to see what's new." },
  de: { res: (n) => (n === 1 ? "1 neue Reservierung" : n + " neue Reservierungen"), msg: (n) => (n === 1 ? "1 offene Frage" : n + " offene Fragen"), none: "Öffnen Sie ScanStock, um Neues zu sehen." },
  pt: { res: (n) => (n === 1 ? "1 nova reserva" : n + " novas reservas"), msg: (n) => (n === 1 ? "1 pergunta por responder" : n + " perguntas por responder"), none: "Abra o ScanStock para ver as novidades." },
};
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  e.waitUntil((async () => {
    let s = null;
    try {
      const r = await fetch("/api/admin/summary", { credentials: "same-origin", cache: "no-store" });
      if (r.ok) s = await r.json();
    } catch (_) {}
    const L = T[(s && s.lang) || "fr"] || T.fr;
    const parts = [];
    if (s && s.newReservations) parts.push(L.res(s.newReservations));
    if (s && s.newMessages) parts.push(L.msg(s.newMessages));
    const url = s && s.newReservations ? "/admin#res" : s && s.newMessages ? "/admin#msg" : "/admin";
    await self.registration.showNotification("ScanStock", {
      body: parts.join(" · ") || L.none,
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      tag: "scanstock",
      renotify: true,
      data: { url },
    });
  })());
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/admin";
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).pathname.startsWith("/admin")) { await c.focus(); try { await c.navigate(url); } catch (_) {} return; }
    }
    await self.clients.openWindow(url);
  })());
});
