// language: JS, file: geofence.js
(function () {
  const NOTIF_ID   = "beir-rayhan-001";
  const MESSAGE    = " كوفي سكاي متوفر 24 ساعه ، تعال احنه بأنتضارك 🩶🙂‍↔️";
  const INTERVAL_H = 1; // ساعة

  const KEY_LAST = "skycafe_last_notif_" + NOTIF_ID;

  async function ensurePermission() {
    if (!("Notification" in window)) return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission === "denied") return false;
    return (await Notification.requestPermission()) === "granted";
  }

  function fire(msg) {
    if (Notification.permission !== "granted") return;
    new Notification("كوفي سكاي", {
      body: msg,
      icon: "/Menu1/icon-192.png",
      badge: "/Menu1/icon-192.png",
      tag: NOTIF_ID,
      requireInteraction: true,
    });
  }

  function dueNow() {
    const last = Number(localStorage.getItem(KEY_LAST) || 0);
    return Date.now() - last >= INTERVAL_H * 3600 * 1000;
  }

  function tick() {
    if (dueNow()) {
      fire(MESSAGE);
      localStorage.setItem(KEY_LAST, String(Date.now()));
    }
  }

  // يرسل فوراً أول مرة (لأن ما فيه إشعار سابق) ثم كل ساعة
  tick();
  setInterval(tick, 60 * 1000); // يفحص كل دقيقة، والإرسال كل ساعة

  // اطلب إذن عند أول تفاعل
  function showButton() {
    if (Notification.permission === "granted") return;
    const btn = document.createElement("button");
    btn.textContent = "🔔 فعّل الإشعارات";
    btn.style.cssText = "position:fixed;bottom:20px;left:50%;"
      + "transform:translateX(-50%);z-index:9999;padding:14px 22px;"
      + "font-size:16px;background:#000;color:#fff;border:none;"
      + "border-radius:10px;cursor:pointer;";
    btn.onclick = async () => {
      const ok = await ensurePermission();
      if (ok) { btn.remove(); tick(); }
      else alert("الإشعارات مرفوضة.");
    };
    document.body.appendChild(btn);
  }
  if (Notification.permission === "granted") tick();
  else showButton();

  // خزّن حالة في service worker عشان الخلفية
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready.then(reg => {
      reg.active?.postMessage({
        type: "set-schedule",
        intervalMs: INTERVAL_H * 3600 * 1000,
        message: MESSAGE,
      });
    });
  }
})();
