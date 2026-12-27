// language: JS, file: sw.js
const SCHEDULE_KEY = "skycafe-schedule";
const NOTIF_ID     = "beir-rayhan-001";

self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("message", async e => {
  if (e.data?.type === "set-schedule") {
    const { intervalMs, message } = e.data;
    // جدول periodicSync (أندرويد Chrome)
    if ("periodicSync" in self.registration) {
      try {
        await self.registration.periodicSync.register("skycafe-hourly", {
          minInterval: intervalMs,
        });
      } catch (_) {}
    }
    // خزّن النص
    const db = await idb();
    await db.put(SCHEDULE_KEY, { intervalMs, message }, "cfg");
  }
});

self.addEventListener("periodicsync", e => {
  if (e.tag === "skycafe-hourly") e.waitUntil(fireHourly());
});

async function fireHourly() {
  const db = await idb();
  const cfg = await db.get(SCHEDULE_KEY, "cfg");
  if (!cfg) return;
  const last = await db.get(SCHEDULE_KEY, "last") || 0;
  if (Date.now() - last < cfg.intervalMs) return;
  self.registration.showNotification("كوفي سكاي", {
    body: cfg.message,
    icon: "/Menu1/icon-192.png",
    tag: NOTIF_ID,
    requireInteraction: true,
  });
  await db.put(SCHEDULE_KEY, Date.now(), "last");
}

// IndexedDB
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open("skycafe-geo", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("store");
    r.onsuccess = () => {
      const db = r.result;
      res({
        get: (store, key) => new Promise(ok => {
          const req = db.transaction("store").objectStore("store").get(key);
          req.onsuccess = ev => ok(ev.target.result);
        }),
        put: (store, val, key) => new Promise(ok => {
          const req = db.transaction("store", "readwrite")
            .objectStore("store").put(val, key);
          req.onsuccess = () => ok();
        }),
      });
    };
    r.onerror = rej;
  });
}
