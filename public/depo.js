// Aynı çekirdek iki yerde çalışır: sunucu varsa API, yoksa (GitHub Pages) tarayıcının kendi deposu.
import { uygula, PazarHatasi } from './cekirdek/pazar.js';
import { demoDurum } from './cekirdek/demo.js';
const ANAHTAR = 'eli-var-1';

export async function depoAc() {
  try {
    const c = await fetch('api/durum', { headers: { accept: 'application/json' } });
    if (c.ok && c.headers.get('content-type')?.includes('json')) return sunucuDeposu(await c.json());
  } catch { /* sunucu yok, yerel kipe geç */ }
  return yerelDepo();
}

function yerelDepo() {
  let durum;
  try { const k = JSON.parse(localStorage.getItem(ANAHTAR)); if (k?.surum === 1 && Array.isArray(k.gorevler)) durum = k; } catch { /* bozuk kayıt: demo ile başla */ }
  durum ??= demoDurum();
  const kaydet = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(durum)); return true; } catch { return false; } };
  return {
    kip: 'yerel', durum: () => durum,
    async komut(ad, arg) {
      const s = uygula(durum, ad, arg); const eski = durum; durum = s.durum;
      if (!kaydet()) { durum = eski; throw new PazarHatasi('DEPO', 'Tarayıcı deposu dolu. Sıfırlayıp yeniden dene.'); }
      return s.sonuc;
    },
    async yenile() { return false; },
    async sifirla() { durum = demoDurum(); kaydet(); },
  };
}

function sunucuDeposu(ilk) {
  let durum = ilk;
  const iste = async (yol, govde) => {
    const c = await fetch(yol, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(govde) });
    const j = await c.json().catch(() => ({}));
    if (!c.ok) throw new PazarHatasi(j.kod ?? 'SUNUCU', j.mesaj ?? 'Sunucuya ulaşılamadı.');
    durum = j.durum; return j.sonuc;
  };
  return {
    kip: 'sunucu', durum: () => durum,
    komut: (ad, arg) => iste('api/komut', { ad, arg }),
    async yenile() { const c = await fetch('api/durum'); if (!c.ok) return false; const y = await c.json(); const d = JSON.stringify(y) !== JSON.stringify(durum); durum = y; return d; },
    sifirla: () => iste('api/sifirla', {}),
  };
}
