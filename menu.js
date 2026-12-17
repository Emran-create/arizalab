(function () {
  const sayfalar = [
    { ad: "📝 Arıza Bildir", href: "index.html" },
    { ad: "📡 Canlı Dinleyici", href: "canli.html" },
    { ad: "Kontrol", href: "kontrol.html" }
    // İleride yeni sayfa ekleyince buraya bir satır eklemen yeterli:
    // { ad: "🔧 Kontrol", href: "kontrol.html" }
  ];

  const mevcut = location.pathname.split("/").pop() || "index.html";

  const nav = document.createElement("nav");
  nav.style.cssText =
    "display:flex;gap:8px;flex-wrap:wrap;padding:10px 14px;background:#0f172a;" +
    "border-bottom:1px solid #334155;font-family:system-ui,-apple-system,sans-serif;";

  sayfalar.forEach(function (s) {
    const a = document.createElement("a");
    a.href = s.href;
    a.textContent = s.ad;
    const aktif = mevcut === s.href;
    a.style.cssText =
      "text-decoration:none;padding:6px 12px;border-radius:6px;font-size:0.9rem;font-weight:600;" +
      (aktif
        ? "background:#3fb6c9;color:#0f172a;"
        : "background:#1e293b;color:#e2e8f0;");
    nav.appendChild(a);
  });

  document.body.prepend(nav);
})();