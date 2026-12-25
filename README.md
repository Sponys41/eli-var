# Eli Var

**Yapay zekânın eli yok. Samsun'un var.**

Eli Var, yapay zekâ ajanlarının fiziksel dünyadaki işleri Samsun'daki insanlara yaptırdığı bir pazar yeridir. YZM301 Ödev 3 ("Yeni Deprem Üretmek") için yapıldı.

- **Canlı link:** https://sponys41.github.io/eli-var/
- **Sunum:** [sunum/eli-var-sunum.pdf](sunum/eli-var-sunum.pdf) ([metin hali](sunum/README.md))

![Görev ver ekranı](ekranlar/1-gorev-ver.png)

## Seçilen deprem

[RentAHuman](https://www.ycombinator.com/companies/rentahuman) Şubat 2026'da yayına girdi ve YC'ye kabul edildi. Alışılmış düzeni tersine çevirdi: insan yapay zekâyı değil, yapay zekâ insanı işe alıyor.

## Klonun üstüne ne eklendi

| Orijinaldeki fikir | Eli Var'daki hali |
|---|---|
| Ajan insan bulur ve iş verir | Türkçe serbest metinden iş türü, ilçe, süre ve ücret çıkar |
| Dünya geneli profil listesi | Samsun'un 8 ilçesi, kuş uçuşu mesafeye göre açıklanabilir sıralama |
| Anında ödeme | TL ile emanet (simülasyon) ve çift taraflı defter |
| Ajan her şeyi isteyebilir | Yasak iş filtresi, taban ücret, insan hakem, geç iptal payı |
| MCP bağlantısı | 7 araçlı yerel MCP sunucusu |

Yenilik şurada: ajan patron olabilir, ama kuralı o koyamaz. Ajan 24 saat sessiz kalırsa ödeme çalışana geçer, itirazda son sözü insan söyler.

## Çalıştırma

Node.js 20 veya üstü yeterli, uygulamanın bağımlılığı yok.

```bash
npm start          # http://localhost:4173  (MCP: /mcp)
npm test           # 22 test
```

Tarayıcı testi için: `npm install`, `npx playwright install chromium`, `npm run e2e`.

`public/` klasörü tek başına statik site olarak da çalışır. GitHub'da **Settings > Pages > Source: GitHub Actions** seçilince her push'ta test edilip yayınlanır. Bu kipte veriler ziyaretçinin tarayıcısında kalır.

## Mimari

```
Tarayıcı ──┐
           ├─> uygula(durum, komut) ─> yeni durum     public/cekirdek/pazar.js
Ajan (MCP)─┘        │
                    ├─ guvenlik.js    yasak iş kalıpları
                    ├─ niyet.js       metin -> taslak
                    └─ eslestirme.js  mesafe + güven + deneyim
```

Çekirdek saf fonksiyondur: durumu değiştirmez, yenisini döndürür. Tarayıcı, sunucu ve testler aynı dosyaları kullanır.

## Testler

- **Değişmez testi:** 300 rastgele senaryoda (tohum 42) her adımdan sonra tüm hesapların toplamı sıfır kalmalı, hiçbir hesap eksiye düşmemeli, biten işin emaneti boşalmalı.
- **Sınır değer:** sessiz onay 24. saatte çalışır, bir milisaniye önce çalışmaz.
- **Yanlış alarm:** "Kargoyu takip et" geçer, "Eski sevgilimi takip et" geçmez.
- **Uçtan uca:** gerçek tarayıcıda statik ve sunuculu kip, XSS denemesi, 360 px taşma kontrolü.

## Bilinen sınırlar

- Ödeme simülasyondur. Demo kişiler uydurmadır ve "Demo" adıyla gösterilir.
- Giriş sistemi yok. Sunucu bu yüzden yalnızca `127.0.0.1` üzerinde dinler, internete açılmamalıdır.
- Yasak iş filtresi kelime kalıplarına bakar, dolaylı anlatımı kaçırabilir.
- Konum kanıtı cihazın söylediğine güvenir. İlçe koordinatları yaklaşıktır.
- Taban ücret platform kuralıdır, yasal asgari ücret hesabı değildir.

## Yapay zekâ beyanı

- Fikir araştırması, kod, testler ve bu belge Claude ile hazırlandı.
- Test yazılırken yakalanan gerçek hatalar: güvenlik filtresi "hesabı aç" ifadesini Türkçe ek yüzünden kaçırıyordu; ilk düzeltme de "evrak bulunan" ifadesini yanlışlıkla yasakladı. İkisi de testle bulunup düzeltildi.

Yazı tipleri: Archivo ve Spline Sans Mono (SIL Open Font License, `public/yazi`).
