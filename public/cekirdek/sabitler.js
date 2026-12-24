// İlçe merkezlerinin yaklaşık koordinatları. Mesafe kuş uçuşudur, yol mesafesi değildir.
export const ILCELER = {
  atakum: { ad: 'Atakum', enlem: 41.331, boylam: 36.268 },
  ilkadim: { ad: 'İlkadım', enlem: 41.287, boylam: 36.330 },
  canik: { ad: 'Canik', enlem: 41.268, boylam: 36.355 },
  tekkekoy: { ad: 'Tekkeköy', enlem: 41.212, boylam: 36.457 },
  ondokuzmayis: { ad: '19 Mayıs', enlem: 41.494, boylam: 36.079 },
  bafra: { ad: 'Bafra', enlem: 41.568, boylam: 35.907 },
  carsamba: { ad: 'Çarşamba', enlem: 41.199, boylam: 36.727 },
  terme: { ad: 'Terme', enlem: 41.209, boylam: 36.974 },
};

export const KATEGORILER = {
  yerinde_kontrol: { ad: 'Yerinde kontrol', sureDk: 30, kanit: ['foto', 'konum'], kokler: ['acik mi', 'kapali mi', 'var mi', 'kontrol', 'bak', 'dogrula', 'yerinde'] },
  fotograf: { ad: 'Fotoğraf', sureDk: 45, kanit: ['foto', 'konum'], kokler: ['foto', 'cek', 'resim', 'goruntu'] },
  sira_bekleme: { ad: 'Sıra bekleme', sureDk: 90, kanit: ['foto', 'konum'], kokler: ['kuyruk', 'sira bekle', 'siraya', 'sira al'] },
  teslimat: { ad: 'Al götür', sureDk: 60, kanit: ['foto', 'not'], kokler: ['teslim', 'gotur', 'birak', 'paket', 'kargo', 'emanet'] },
  alisveris: { ad: 'Alışveriş', sureDk: 60, kanit: ['foto', 'not'], kokler: ['satin al', 'market', 'alisveris', 'pazardan'] },
  olcum: { ad: 'Ölçüm ve sayım', sureDk: 60, kanit: ['foto', 'not', 'konum'], kokler: ['olc', 'say', 'metrekare', 'kac tane', 'kac kisi'] },
  etkinlik: { ad: 'Etkinliğe katılma', sureDk: 120, kanit: ['foto', 'not'], kokler: ['etkinlik', 'toplanti', 'fuar', 'katil', 'konser'] },
};

export const KURALLAR = {
  enAzSaatlik: 200_00,        // kuruş. Platformun taban ücreti; ajan bunun altını öneremez.
  komisyonYuzde: 10,          // ajandan alınır, çalışanın ücretinden kesilmez
  sessizOnayMs: 24 * 3600e3,  // ajan kanıta bu sürede bakmazsa ödeme çalışana geçer
  iptalPayiYuzde: 25,         // iş kabul edildikten sonra iptal edilirse çalışana kalan pay
  konumToleransKm: 5,         // kanıt konumu ilçe merkezine bu kadar yakın olmalı (yarıçap ilçe eklenir)
  enUzunMetin: 600,
};
