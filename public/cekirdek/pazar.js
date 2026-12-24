import { ILCELER, KATEGORILER, KURALLAR } from './sabitler.js';
import { guvenlikKontrol } from './guvenlik.js';
import { tabanUcret } from './niyet.js';
import { mesafeKm } from './eslestirme.js';

export class PazarHatasi extends Error {
  constructor(kod, mesaj) { super(mesaj); this.kod = kod; }
}
const hata = (kod, mesaj) => { throw new PazarHatasi(kod, mesaj); };
const sart = (dogru, kod, mesaj) => dogru || hata(kod, mesaj);

export const bosDurum = () => ({ surum: 1, sayac: 0, insanlar: [], ajanlar: [], gorevler: [], defter: [], olaylar: [] });

// Çift taraflı defter: para yalnızca bir hesaptan diğerine geçer, hiçbir yerde kendiliğinden oluşmaz.
export function bakiye(durum, hesap) {
  return durum.defter.reduce((t, k) => t + (k.alacakli === hesap ? k.tutar : 0) - (k.borclu === hesap ? k.tutar : 0), 0);
}

export const komisyon = (ucret) => Math.round((ucret * KURALLAR.komisyonYuzde) / 100);

// Tek giriş noktası. Durumu değiştirmez, yenisini döndürür; tarayıcı ve sunucu aynı kodu çalıştırır.
export function uygula(eski, ad, arg = {}, simdi = Date.now()) {
  const islem = Object.hasOwn(KOMUTLAR, ad) ? KOMUTLAR[ad] : hata('KOMUT_YOK', `Bilinmeyen komut: ${ad}`);
  const durum = structuredClone(eski);
  const yardim = {
    simdi,
    id: (on) => `${on}${++durum.sayac}`,
    aktar: (borclu, alacakli, tutar, aciklama, gorevId = null) => {
      sart(Number.isSafeInteger(tutar) && tutar >= 0, 'TUTAR', 'Tutar geçersiz.');
      if (tutar) durum.defter.push({ borclu, alacakli, tutar, aciklama, gorevId, zaman: simdi });
    },
    olay: (gorevId, tur, metin) => durum.olaylar.push({ gorevId, tur, metin, zaman: simdi }),
  };
  const sonuc = islem(durum, arg, yardim);
  return { durum, sonuc };
}

const bul = (liste, id, ne) => liste.find((x) => x.id === id) ?? hata('BULUNAMADI', `${ne} bulunamadı.`);
const beklenen = (g, ...olanlar) => sart(olanlar.includes(g.asama), 'ASAMA', `Bu işlem "${g.asama}" aşamasında yapılamaz.`);
const metinAl = (m, ad, enUzun = 80) => {
  const t = typeof m === 'string' ? m.trim() : '';
  sart(t.length > 0, 'EKSIK', `${ad} boş olamaz.`);
  sart(t.length <= enUzun, 'UZUN', `${ad} en fazla ${enUzun} karakter olabilir.`);
  return t;
};

function calisanaOde(d, g, y, neden) {
  y.aktar(`emanet:${g.id}`, `insan:${g.insanId}`, g.ucret, neden, g.id);
  y.aktar(`emanet:${g.id}`, 'platform', g.komisyon, 'Komisyon', g.id);
  g.asama = 'odendi';
  bul(d.insanlar, g.insanId, 'Çalışan').isSayisi++;
}

const KOMUTLAR = {
  ajan_kaydet(d, a, y) {
    const ajan = { id: y.id('A'), ad: metinAl(a.ad, 'Ajan adı'), demo: !!a.demo };
    d.ajanlar.push(ajan);
    return ajan;
  },

  insan_kaydet(d, a, y) {
    sart(Object.hasOwn(ILCELER, a.ilce), 'ILCE', 'İlçe geçersiz.');
    sart(Array.isArray(a.beceriler) && a.beceriler.length && a.beceriler.every((b) => Object.hasOwn(KATEGORILER, b)), 'BECERI', 'En az bir geçerli iş türü seç.');
    sart(Number.isSafeInteger(a.saatlik) && a.saatlik >= KURALLAR.enAzSaatlik, 'TABAN_UCRET', `Saatlik ücret en az ${KURALLAR.enAzSaatlik / 100} TL olmalı.`);
    const i = { id: y.id('I'), ad: metinAl(a.ad, 'Ad'), ilce: a.ilce, beceriler: [...new Set(a.beceriler)], saatlik: a.saatlik, musait: true, isSayisi: 0, puanToplam: 0, demo: !!a.demo };
    if (a.demo) { i.isSayisi = a.isSayisi ?? 0; i.puanToplam = a.puanToplam ?? 0; }
    d.insanlar.push(i);
    return i;
  },

  musaitlik(d, a) {
    const i = bul(d.insanlar, a.insanId, 'Çalışan');
    i.musait = !!a.musait;
    return i;
  },

  bakiye_yukle(d, a, y) {
    bul(d.ajanlar, a.ajanId, 'Ajan');
    sart(Number.isSafeInteger(a.tutar) && a.tutar > 0 && a.tutar <= 100_000_00, 'TUTAR', 'Tutar 0 ile 100.000 TL arasında olmalı.');
    y.aktar('dis', `ajan:${a.ajanId}`, a.tutar, 'Bakiye yükleme (simülasyon)');
    return { bakiye: bakiye(d, `ajan:${a.ajanId}`) };
  },

  gorev_ac(d, a, y) {
    bul(d.ajanlar, a.ajanId, 'Ajan');
    const metin = metinAl(a.metin, 'Görev metni', KURALLAR.enUzunMetin);
    const g = guvenlikKontrol(metin);
    sart(g.uygun, g.kod, g.neden);
    sart(Object.hasOwn(KATEGORILER, a.kategori ?? ''), 'KATEGORI', 'Görev türü anlaşılamadı, elle seç.');
    sart(Object.hasOwn(ILCELER, a.ilce ?? ''), 'ILCE', 'İlçe belirtilmemiş, elle seç.');
    sart(Number.isSafeInteger(a.sureDk) && a.sureDk >= 10 && a.sureDk <= 480, 'SURE', 'Süre 10 ile 480 dakika arasında olmalı.');
    sart(Number.isSafeInteger(a.ucret) && a.ucret >= tabanUcret(a.sureDk), 'TABAN_UCRET', `Bu süre için ücret en az ${tabanUcret(a.sureDk) / 100} TL olmalı.`);
    const kom = komisyon(a.ucret);
    sart(bakiye(d, `ajan:${a.ajanId}`) >= a.ucret + kom, 'BAKIYE', 'Bakiye ücret ve komisyonu karşılamıyor.');
    const gorev = {
      id: y.id('G'), ajanId: a.ajanId, metin, kategori: a.kategori, ilce: a.ilce, sureDk: a.sureDk, ucret: a.ucret, komisyon: kom,
      kanitTurleri: [...KATEGORILER[a.kategori].kanit], asama: 'acik', insanId: null, redler: [], kanit: null, acildi: y.simdi, incelemeSonu: null,
    };
    d.gorevler.push(gorev);
    y.aktar(`ajan:${a.ajanId}`, `emanet:${gorev.id}`, a.ucret + kom, 'Emanete alındı', gorev.id);
    y.olay(gorev.id, 'acildi', 'Görev açıldı, ücret emanete alındı.');
    return gorev;
  },

  teklif_et(d, a, y) {
    const g = bul(d.gorevler, a.gorevId, 'Görev'); beklenen(g, 'acik');
    const i = bul(d.insanlar, a.insanId, 'Çalışan');
    sart(i.musait, 'MUSAIT_DEGIL', `${i.ad} şu an müsait değil.`);
    sart(i.beceriler.includes(g.kategori), 'BECERI', `${i.ad} bu tür iş almıyor.`);
    sart(!g.redler.includes(i.id), 'REDDETTI', `${i.ad} bu işi zaten reddetti.`);
    g.asama = 'teklif'; g.insanId = i.id;
    y.olay(g.id, 'teklif', `${i.ad} adlı kişiye teklif gitti.`);
    return g;
  },

  teklif_yanitla(d, a, y) {
    const g = bul(d.gorevler, a.gorevId, 'Görev'); beklenen(g, 'teklif');
    sart(g.insanId === a.insanId, 'YETKI', 'Bu teklif sana gelmedi.');
    const i = bul(d.insanlar, a.insanId, 'Çalışan');
    if (a.kabul) { g.asama = 'yapiliyor'; y.olay(g.id, 'kabul', `${i.ad} işi kabul etti.`); }
    else { g.asama = 'acik'; g.redler.push(i.id); g.insanId = null; y.olay(g.id, 'ret', `${i.ad} işi reddetti. Puanı etkilenmez.`); }
    return g;
  },

  kanit_gonder(d, a, y) {
    const g = bul(d.gorevler, a.gorevId, 'Görev'); beklenen(g, 'yapiliyor');
    sart(g.insanId === a.insanId, 'YETKI', 'Bu iş sende değil.');
    const k = { not: String(a.not ?? '').trim().slice(0, 500), foto: a.foto || null, konum: a.konum || null };
    if (k.foto) sart(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(k.foto) && k.foto.length < 900_000, 'FOTO', 'Fotoğraf okunamadı veya çok büyük.');
    if (k.konum) sart(Number.isFinite(k.konum.enlem) && Number.isFinite(k.konum.boylam), 'KONUM', 'Konum geçersiz.');
    for (const t of g.kanitTurleri) sart(k[t], 'KANIT_EKSIK', `Eksik kanıt: ${{ foto: 'fotoğraf', konum: 'konum', not: 'not' }[t]}.`);
    const uyarilar = [];
    if (k.konum) {
      k.km = Math.round(mesafeKm(k.konum, ILCELER[g.ilce]) * 10) / 10;
      if (k.km > KURALLAR.konumToleransKm) uyarilar.push(`Konum ${ILCELER[g.ilce].ad} merkezine ${k.km} km uzakta.`);
    }
    if (k.foto && d.gorevler.some((x) => x.id !== g.id && x.kanit?.foto === k.foto)) uyarilar.push('Aynı fotoğraf başka bir görevde kullanılmış.');
    g.kanit = { ...k, uyarilar, zaman: y.simdi };
    g.asama = 'incelemede'; g.incelemeSonu = y.simdi + KURALLAR.sessizOnayMs;
    y.olay(g.id, 'kanit', 'Kanıt gönderildi. Ajan 24 saat içinde bakmazsa ödeme çalışana geçer.');
    return g;
  },

  onayla(d, a, y) {
    const g = bul(d.gorevler, a.gorevId, 'Görev'); beklenen(g, 'incelemede');
    sart(g.ajanId === a.ajanId, 'YETKI', 'Bu görev başka bir ajana ait.');
    sart(Number.isInteger(a.puan) && a.puan >= 1 && a.puan <= 5, 'PUAN', 'Puan 1 ile 5 arasında olmalı.');
    calisanaOde(d, g, y, 'Ücret');
    bul(d.insanlar, g.insanId, 'Çalışan').puanToplam += a.puan;
    y.olay(g.id, 'onay', `Kanıt onaylandı, ücret ödendi (${a.puan}/5).`);
    return g;
  },

  itiraz_et(d, a, y) {
    const g = bul(d.gorevler, a.gorevId, 'Görev'); beklenen(g, 'incelemede');
    sart(g.ajanId === a.ajanId, 'YETKI', 'Bu görev başka bir ajana ait.');
    const neden = metinAl(a.neden, 'İtiraz nedeni', 300);
    g.asama = 'itiraz'; g.itiraz = neden;
    y.olay(g.id, 'itiraz', `Ajan itiraz etti: ${neden}`);
    return g;
  },

  // Son sözü ajan değil bir insan hakem söyler.
  hakem_karari(d, a, y) {
    const g = bul(d.gorevler, a.gorevId, 'Görev'); beklenen(g, 'itiraz');
    if (a.calisanHakli) {
      calisanaOde(d, g, y, 'Ücret (hakem kararı)');
      bul(d.insanlar, g.insanId, 'Çalışan').puanToplam += 4;
      y.olay(g.id, 'hakem', 'Hakem çalışanı haklı buldu, ücret ödendi.');
    } else {
      y.aktar(`emanet:${g.id}`, `ajan:${g.ajanId}`, g.ucret + g.komisyon, 'İade (hakem kararı)', g.id);
      g.asama = 'iade'; y.olay(g.id, 'hakem', 'Hakem ajanı haklı buldu, para iade edildi.');
    }
    return g;
  },

  iptal(d, a, y) {
    const g = bul(d.gorevler, a.gorevId, 'Görev'); beklenen(g, 'acik', 'teklif', 'yapiliyor');
    sart(g.ajanId === a.ajanId, 'YETKI', 'Bu görev başka bir ajana ait.');
    const pay = g.asama === 'yapiliyor' ? Math.round((g.ucret * KURALLAR.iptalPayiYuzde) / 100) : 0;
    if (pay) y.aktar(`emanet:${g.id}`, `insan:${g.insanId}`, pay, 'İptal payı', g.id);
    y.aktar(`emanet:${g.id}`, `ajan:${g.ajanId}`, g.ucret + g.komisyon - pay, 'İade', g.id);
    g.asama = 'iptal';
    y.olay(g.id, 'iptal', pay ? 'Ajan iptal etti, çalışana yol payı ödendi.' : 'Ajan iptal etti, para iade edildi.');
    return g;
  },

  saat_isle(d, _a, y) {
    const gecen = d.gorevler.filter((g) => g.asama === 'incelemede' && y.simdi >= g.incelemeSonu);
    for (const g of gecen) {
      calisanaOde(d, g, y, 'Ücret (sessiz onay)');
      bul(d.insanlar, g.insanId, 'Çalışan').puanToplam += 4;
      y.olay(g.id, 'sessiz_onay', 'Ajan 24 saat bakmadı, ücret çalışana ödendi.');
    }
    return { islenen: gecen.map((g) => g.id) };
  },
};
export const KOMUT_ADLARI = Object.keys(KOMUTLAR);
