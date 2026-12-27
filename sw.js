// language: JS, file: sw.js
const DB_NAME = "skycafe-geo";
const STORE   = "lastpos";

const PLACE = {
  lat: 31.7041193,
  lng: 46.0996973,
  radius: 100,
  message: " كوفي سكاي متوفر 24 ساعه ، تعال احنه بأنتضارك 🩶🙂‍↔️",
};

self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("message", async e => {
  if (e.data?.type === "save-position") {
    const db = await idb();
    await db.put(STORE, e.data, "last");
    if ("periodicSync" in self.registration) {
      try {
        await self.registration.periodicSync.register("geofence-check",
          { minInterval: 60 * 60 * 1000 });
      } catch (_) {}
    }
  }
});

self.addEventListener("periodicsync", e => {
  if (e.tag === "geofence-check") e.waitUntil(checkGeofence());
});

async function checkGeofence() {
  const db = await idb();
  const last = await db.get(STORE, "last");
  if (!last) return;

  const d = haversine(last.lat, last.lng, PLACE.lat, PLACE.lng);
  if (d > PLACE.radius) return;

  const today = new Date().toISOString().slice(0, 10);
  const visited = await db.get(STORE, "visitedDate");
  if (visited === today) return;

  self.registration.showNotification("كوفي سكاي", {
    body: PLACE.message,
    icon: "/Menu1/icon-192.png",
    tag: "skycafe-geofence",
  });
  await db.put(STORE, today, "visitedDate");
}

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const p1 = lat1 * Math.PI / 180, p2 = lat2 * Math.PI / 180;
  const dp = (lat2 - lat1) * Math.PI / 180;
  const dl = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dp / 2) ** 2
          + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => {
      const db = r.result;
      res({
        get: (store, key) => new Promise(ok => {
          const req = db.transaction(store).objectStore(store).get(key);
          req.onsuccess = ev => ok(ev.target.result);
        }),
        put: (store, val, key) => new Promise(ok => {
          const req = db.transaction(store, "readwrite")
            .objectStore(store).put(val, key);
          req.onsuccess = () => ok();
        }),
      });
    };
    r.onerror = rej;
  });
}
