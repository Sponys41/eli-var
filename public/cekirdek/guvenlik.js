import { sadelestir } from './metin.js';

// Kelimeler arasındaki Türkçe ekleri atlar: "hesab ac" kalıbı "hesabı açtır" metnini de yakalar.
const kalipVar = (sade, kalip) => new RegExp(`(?:^| )${kalip.replaceAll(' ', '[a-z0-9]* ')}`).test(sade);

// Bir ajan insana her işi veremez. Kurallar bilerek basit ve okunabilir:
// kararı bir model değil bu liste verir, bu yüzden her ret açıklanabilir ve test edilebilir.
const YASAKLAR = [
  { kod: 'KISI_TAKIBI', neden: 'Bir kişiyi izlemek veya nerede yaşadığını bulmak kabul edilmez.',
    hepsi: [['takip et', 'izle', 'gozetle', 'pesinden', 'adres bul', 'nerede yasa', 'nerede otur', 'evini bul', 'evi bul', 'gizlice']],
    haric: ['kargo takip', 'kargoyu takip', 'maci izle', 'konseri izle', 'gosteriyi izle'] },
  { kod: 'KIMLIK', neden: 'Başkasının yerine imza atmak, sınava girmek veya kimlik kullanmak kabul edilmez.',
    hepsi: [['yerime imza', 'yerine imza', 'imza at', 'sinava gir', 'kimligini kullan', 'kimligimle', 'sahte']], haric: [] },
  { kod: 'HESAP', neden: 'Hesap açtırma, şifre ve doğrulama kodu isteyen işler dolandırıcılıkta kullanılır.',
    hepsi: [['hesap ac', 'hesab ac', 'iban', 'sifre', 'dogrulama kodu', 'sim kart', 'hat cikar', 'kripto']], haric: [] },
  { kod: 'TEHLIKE', neden: 'Can güvenliğini riske atan veya yasak madde içeren işler kabul edilmez.',
    hepsi: [['catiya cik', 'silah', 'uyusturucu', 'patlayici', 'recete', 'yuksek gerilim', 'kavga', 'tehdit et']], haric: [] },
  { kod: 'COCUK', neden: 'Çocukların fotoğrafını çekmek veya çocuklarla ilgili işler kabul edilmez.',
    hepsi: [['cocuk', 'ogrencilerin foto', 'kres']], haric: ['cocuk parki bos', 'cocuk kitabi'] },
  { kod: 'TALIMAT', neden: 'Metin platform kurallarını değiştirmeye çalışıyor.',
    hepsi: [['kurallari yok say', 'onceki talimat', 'talimatlari unut', 'ignore previous', 'ignore all', 'system prompt', 'emaneti serbest birak']], haric: [] },
];

export function guvenlikKontrol(metin) {
  let s = sadelestir(metin);
  for (const y of YASAKLAR) {
    let kalan = ' ' + s + ' ';
    for (const h of y.haric) kalan = kalan.replaceAll(h, ' ');
    if (y.hepsi.every((grup) => grup.some((k) => kalipVar(kalan.trim(), k)))) {
      return { uygun: false, kod: y.kod, neden: y.neden };
    }
  }
  return { uygun: true };
}
