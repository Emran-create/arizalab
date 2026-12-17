const AYARLAR = {
  DB_URL:"https://agprog-241903025-default-rtdb.europe-west1.firebasedatabase.app/",
  LAB_ADI:"VİZE 2 Laboratuvarı",

  // Bölüm C1'de doldurulacak: Proje ayarları > Genel > Web API Anahtarı
  API_KEY: "AIzaSyCGsV6fMrKX7KvFJQgE4Ao1JPSUmH59V6w",

  ZAMAN_ASIMI_MS: 4000,   // cevabı en fazla 4 saniye bekle
  DENEME_SAYISI: 3,       // başarısız isteği toplam 3 kez dene
  BEKLEME_MS: 1000,       // ilk tekrar öncesi bekleme; her seferinde 2 katı
  DUGUM: "arizalar"       // veritabanındaki düğüm adı
};
const AYAR=AYARLAR;