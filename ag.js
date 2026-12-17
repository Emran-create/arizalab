// ag.js - AG KATMANI: uygulamanin buluta konusan tek parcasi
// Ekran (ekran.js) HTTP bilmez; sadece bu dosyadaki fonksiyonlari cagirir.

class BulutHatasi extends Error {
  constructor(mesaj, kod) {
    super(mesaj);
    this.name = "BulutHatasi";
    this.kod = kod;
  }
}

class BulutaUlasilamadi extends BulutHatasi {
  constructor(mesaj) {
    super(mesaj, null);
    this.name = "BulutaUlasilamadi";
  }
}

function bekle(ms) {
  return new Promise(coz => setTimeout(coz, ms));
}

// ---------------------------------------------------------------- C1: jeton
const KIMLIK_URL = "https://identitytoolkit.googleapis.com/v1/accounts:signUp";

async function jetonAl() {
  let kayitli = null;
  try { kayitli = JSON.parse(localStorage.getItem("jeton")); } catch (e) { kayitli = null; }
  if (kayitli && kayitli.bitis > Date.now() + 60000) return kayitli.idToken;

  let cevap;
  try {
    cevap = await fetch(KIMLIK_URL + "?key=" + AYARLAR.API_KEY, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnSecureToken: true })
    });
  } catch (e) {
    throw new BulutaUlasilamadi("jeton alınamadı: ağ hatası (" + e.message + ")");
  }
  const j = await cevap.json();
  if (!cevap.ok) throw new BulutHatasi("Jeton alınamadı: " + (j.error ? j.error.message : cevap.status), cevap.status);
  localStorage.setItem("jeton", JSON.stringify({
    idToken: j.idToken,
    bitis: Date.now() + Number(j.expiresIn) * 1000
  }));
  return j.idToken;
}

// ------------------------------------------------------- C1: adres uretimi (jetonlu)
async function adresYap(yol) {
  let adres = AYARLAR.DB_URL + "/" + yol + ".json";
  if (AYARLAR.API_KEY) {
    adres += "?auth=" + encodeURIComponent(await jetonAl());
  }
  return adres;
}

// ------------------------------------------------- B9: tek kapi (tekrar denemeli)
async function istekGonder(yontem, yol, veri) {
  const adres = await adresYap(yol);
  const secenek = { method: yontem, headers: { "Content-Type": "application/json" } };
  if (veri !== undefined) secenek.body = JSON.stringify(veri);

  let sonHata = "";
  for (let deneme = 1; deneme <= AYARLAR.DENEME_SAYISI; deneme++) {
    const iptal = new AbortController();
    const saat = setTimeout(() => iptal.abort(), AYARLAR.ZAMAN_ASIMI_MS);
    try {
      const cevap = await fetch(adres, { ...secenek, signal: iptal.signal });
      const metin = await cevap.text();
      if (cevap.ok) return metin ? JSON.parse(metin) : null;
      if (cevap.status >= 400 && cevap.status < 500) {
        if (cevap.status === 401) localStorage.removeItem("jeton");
        throw new BulutHatasi("HTTP " + cevap.status + ": " + metin, cevap.status);
      }
      sonHata = "HTTP " + cevap.status;
    } catch (e) {
      if (e instanceof BulutHatasi) throw e;
      sonHata = e.name === "AbortError" ? "zaman aşımı" : "ağ hatası (" + e.message + ")";
    } finally {
      clearTimeout(saat);
    }
    console.warn(yontem + " " + yol + ": deneme " + deneme + "/" + AYARLAR.DENEME_SAYISI + " başarısız - " + sonHata);
    if (deneme < AYARLAR.DENEME_SAYISI) await bekle(AYARLAR.BEKLEME_MS * (2 ** (deneme - 1)));
  }
  throw new BulutaUlasilamadi(AYARLAR.DENEME_SAYISI + " denemede de cevap alınamadı: " + sonHata);
}

// ------------------------------------------------- C2: cevrimdisi kuyruk (C2g dayanikli)
function kuyrukOku() {
  const ham = localStorage.getItem("kuyruk");
  if (!ham) return [];
  try {
    const liste = JSON.parse(ham);
    if (!Array.isArray(liste)) throw new Error("kuyruk bir liste değil");
    return liste;
  } catch (e) {
    localStorage.setItem("kuyruk-bozuk-" + Date.now(), ham);
    localStorage.removeItem("kuyruk");
    console.error("Kuyruk okunamadı, kenara alındı:", e.message);
    return [];
  }
}

function kuyrukYaz(liste) {
  localStorage.setItem("kuyruk", JSON.stringify(liste));
}

function kuyrugaEkle(yontem, yol, veri) {
  const liste = kuyrukOku();
  liste.push({ yontem, yol, veri });
  kuyrukYaz(liste);
}

async function kuyruguBosalt() {
  const liste = kuyrukOku();
  let gonderilen = 0;
  while (liste.length > 0) {
    const is = liste[0];
    try {
      await istekGonder(is.yontem, is.yol, is.veri);
    } catch (e) {
      console.warn("Kuyruk durdu:", e.message);
      break;
    }
    liste.shift();
    kuyrukYaz(liste);
    gonderilen++;
  }
  return gonderilen;
}

// ------------------------------------------------------- B2-B5 / B10 / C2b: CRUD
async function arizaBildir(lab, cihaz, aciklama) {
  const kimlik = "ariza-" + crypto.randomUUID().replaceAll("-", "").slice(0, 12);
  const kayit = { lab, cihaz, aciklama, durum: "acik", zaman: new Date().toISOString() };
  try {
    await istekGonder("PUT", AYARLAR.DUGUM + "/" + kimlik, kayit);
  } catch (e) {
    if (!(e instanceof BulutaUlasilamadi)) throw e;
    kuyrugaEkle("PUT", AYARLAR.DUGUM + "/" + kimlik, kayit);
  }
  return kimlik;
}

async function arizalariListele() {
  return (await istekGonder("GET", AYARLAR.DUGUM)) || {};
}

async function durumGuncelle(kimlik, durum) {
  return istekGonder("PATCH", AYARLAR.DUGUM + "/" + kimlik, { durum });
}

async function arizaSil(kimlik) {
  await istekGonder("DELETE", AYARLAR.DUGUM + "/" + kimlik);
}