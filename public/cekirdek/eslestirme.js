import { ILCELER } from './sabitler.js';

export function mesafeKm(a, b) {
  const r = Math.PI / 180, dE = (b.enlem - a.enlem) * r, dB = (b.boylam - a.boylam) * r;
  const h = Math.sin(dE / 2) ** 2 + Math.cos(a.enlem * r) * Math.cos(b.enlem * r) * Math.sin(dB / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

// Beceri şarttır, puan değildir. Puanın her parçası arayüzde gösterilir.
export function adaylar(gorev, insanlar) {
  const hedef = ILCELER[gorev.ilce];
  return insanlar
    .filter((i) => i.musait && i.beceriler.includes(gorev.kategori) && (i.saatlik * gorev.sureDk) / 60 <= gorev.ucret)
    .map((i) => {
      const km = mesafeKm(ILCELER[i.ilce], hedef);
      const parca = {
        yakinlik: Math.round(50 * Math.max(0, 1 - km / 60)),
        // Az işi olanın ortalaması 4'e çekilir; tek 5 yıldız, elli iş yapmış birini geçmez.
        guven: Math.round(35 * (((i.puanToplam + 4 * 5) / (i.isSayisi + 5)) / 5)),
        deneyim: Math.round(15 * Math.min(1, i.isSayisi / 20)),
      };
      return { insanId: i.id, km: Math.round(km * 10) / 10, parca, puan: parca.yakinlik + parca.guven + parca.deneyim };
    })
    .sort((a, b) => b.puan - a.puan || a.km - b.km || a.insanId.localeCompare(b.insanId));
}
