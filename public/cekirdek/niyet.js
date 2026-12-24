import { sadelestir, kokGeciyor } from './metin.js';
import { ILCELER, KATEGORILER, KURALLAR } from './sabitler.js';

// Serbest Türkçe istekten görev taslağı çıkarır. Bilmediğini uydurmaz: eksikleri `eksik` ile söyler.
export function taslakCikar(metin) {
  const s = sadelestir(metin);
  let kategori = null, enIyi = 0;
  for (const [id, k] of Object.entries(KATEGORILER)) {
    // uzun kökler daha belirgin olduğu için daha çok puan alır
    const puan = k.kokler.filter((kok) => kokGeciyor(s, kok)).reduce((t, kok) => t + kok.length, 0);
    if (puan > enIyi) { enIyi = puan; kategori = id; }
  }
  const ilce = Object.keys(ILCELER).find((id) => kokGeciyor(s, id) || (id === 'ondokuzmayis' && kokGeciyor(s, '19 mayis'))) ?? null;
  const para = String(metin).match(/(\d{1,3}(?:\.\d{3})+|\d+)\s*(?:tl|lira|₺)/i);
  const dk = s.match(/(\d+) (?:dk|dakika)/), sa = s.match(/(\d+) saat(?!lik)/);
  const sureDk = dk ? +dk[1] : sa ? +sa[1] * 60 : kategori ? KATEGORILER[kategori].sureDk : null;
  const ucret = para ? +para[1].replaceAll('.', '') * 100 : sureDk ? onerilenUcret(sureDk) : null;
  const eksik = [];
  if (!kategori) eksik.push('kategori');
  if (!ilce) eksik.push('ilce');
  return { metin: String(metin).trim(), kategori, ilce, sureDk, ucret, ucretKaynagi: para ? 'metin' : 'oneri', kanit: kategori ? [...KATEGORILER[kategori].kanit] : [], eksik };
}

export const tabanUcret = (sureDk) => Math.ceil((KURALLAR.enAzSaatlik * sureDk) / 60 / 100) * 100;
// Öneri tabanın %40 üstüdür, 10 TL'ye yuvarlanır.
export const onerilenUcret = (sureDk) => Math.ceil((tabanUcret(sureDk) * 1.4) / 1000) * 1000;
