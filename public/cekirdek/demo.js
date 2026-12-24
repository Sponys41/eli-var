import { bosDurum, uygula } from './pazar.js';
// Uydurma kişiler. Arayüzde "demo" etiketiyle gösterilir.
const KISILER = [
  ['Demo Selin', 'atakum', ['fotograf', 'yerinde_kontrol', 'etkinlik'], 260, 24, 114],
  ['Demo Kerem', 'ilkadim', ['sira_bekleme', 'teslimat', 'yerinde_kontrol'], 220, 41, 187],
  ['Demo Nazlı', 'canik', ['alisveris', 'teslimat', 'sira_bekleme'], 210, 12, 57],
  ['Demo Yusuf', 'bafra', ['olcum', 'fotograf', 'yerinde_kontrol'], 240, 8, 39],
  ['Demo Derya', 'atakum', ['olcum', 'etkinlik', 'alisveris', 'yerinde_kontrol'], 230, 3, 15],
  ['Demo Tarık', 'carsamba', ['teslimat', 'yerinde_kontrol', 'fotograf'], 200, 17, 76],
];
export function demoDurum(simdi = Date.now()) {
  let d = bosDurum();
  const y = (ad, arg) => { const s = uygula(d, ad, arg, simdi); d = s.durum; return s.sonuc; };
  const ajan = y('ajan_kaydet', { ad: 'Demo Ajan', demo: true });
  y('bakiye_yukle', { ajanId: ajan.id, tutar: 5000_00 });
  for (const [ad, ilce, beceriler, s, isSayisi, puanToplam] of KISILER) y('insan_kaydet', { ad, ilce, beceriler, saatlik: s * 100, demo: true, isSayisi, puanToplam });
  return d;
}
