// language: JS, file: geofence.js
(function () {
  const PLACE = {
    id: "beir-rayhan-001",
    lat: 31.7041193,
    lng: 46.0996973,
    radius: 100,
    message:" كوفي سكاي متوفر 24 ساعه ، تعال احنه بأنتضارك 🩶🙂‍↔️. ",
  };

  const params = new URLSearchParams(location.search);
  if (params.get("place")) PLACE.id = params.get("place");

  const KEY = "skycafe_last_visit_" + PLACE.id;

  function haversine(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const p1 = lat1 * Math.PI / 180, p2 = lat2 * Math.PI / 180;
    const dp = (lat2 - lat1) * Math.PI / 180;
    const dl = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dp / 2) ** 2
            + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  async function ensurePermission() {
    if (!("Notification" in window)) return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission === "denied") return false;
    return (await Notification.requestPermission()) === "granted";
  }

  function fireNotification(msg) {
    if (Notification.permission !== "granted") return;
    new Notification("كوفي سكاي", {
      body: msg,
      icon: "/Menu1/icon-192.png",
      badge: "/Menu1/icon-192.png",
      tag: "skycafe-geofence",
      requireInteraction: true,
    });
  }

  function onPosition(pos) {
    const d = haversine(pos.coords.latitude, pos.coords.longitude,
                        PLACE.lat, PLACE.lng);
    if (d > PLACE.radius) return;
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem(KEY) === today) return;
    fireNotification(PLACE.message);
    localStorage.setItem(KEY, today);
  }

  function startWatch() {
    if (!navigator.geolocation) return;
    navigator.geolocation.watchPosition(onPosition,
      err => console.warn("geo:", err.message),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 });
  }

  function showPermissionButton() {
    if (Notification.permission === "granted") return;
    const btn = document.createElement("button");
    btn.textContent = "🔔 فعّل الإشعارات لتصلك عند القرب من الكوفي";
    btn.style.cssText = "position:fixed;bottom:20px;left:50%;"
      + "transform:translateX(-50%);z-index:9999;padding:14px 22px;"
      + "font-size:16px;background:#000;color:#fff;border:none;"
      + "border-radius:10px;cursor:pointer;";
    btn.onclick = async () => {
      const ok = await ensurePermission();
      if (ok) { btn.remove(); startWatch(); }
      else alert("الإشعارات مرفوضة — افتح إعدادات الموقع واسمح بها.");
    };
    document.body.appendChild(btn);
  }

  if (Notification.permission === "granted") startWatch();
  else showPermissionButton();

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Notification.permission === "granted") startWatch();
  });
})();
