// Türkçe metni karşılaştırmaya hazırlar: "Çarşamba'da İŞ" -> "carsamba da is"
const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

export function sadelestir(metin) {
  return String(metin ?? '')
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (h) => HARF[h])
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Kelime başından eşleşir; Türkçe ekler sonda olduğu için "kuyrukta" -> "kuyruk" bulunur.
export function kokGeciyor(sade, kok) {
  return (' ' + sade).includes(' ' + kok);
}

export const tl = (kurus) =>
  new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(kurus / 100);
