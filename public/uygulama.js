import { depoAc } from './depo.js';
import { bakiye } from './cekirdek/pazar.js';
import { taslakCikar, onerilenUcret, tabanUcret } from './cekirdek/niyet.js';
import { guvenlikKontrol } from './cekirdek/guvenlik.js';
import { adaylar } from './cekirdek/eslestirme.js';
import { ILCELER, KATEGORILER, KURALLAR } from './cekirdek/sabitler.js';
import { tl } from './cekirdek/metin.js';

const $ = (s, k = document) => k.querySelector(s);
const e = (m) => String(m ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ASAMA = { acik: 'Kişi seçilecek', teklif: 'Yanıt bekleniyor', yapiliyor: 'Yapılıyor', incelemede: 'Kanıt incelenecek', itiraz: 'Hakemde', odendi: 'Ödendi', iade: 'İade edildi', iptal: 'İptal' };
const ORNEK = ["Atakum sahilindeki kafe şu an açık mı, kontrol et ve fotoğrafla", "İlkadım'da nüfus müdürlüğünde 2 saat sırada bekle, 700 TL", "Bafra pazarından 2 kilo pirinç satın al"];
const depo = await depoAc();
const yerel = { metin: ORNEK[0], elle: {}, ben: null };

const secenek = (nesne, secili) => Object.entries(nesne).map(([k, v]) => `<option value="${k}" ${k === secili ? 'selected' : ''}>${e(v.ad)}</option>`).join('');
const taslak = () => {
  const t = { ...taslakCikar(yerel.metin), ...yerel.elle };
  if (yerel.elle.kategori) { t.kanit = KATEGORILER[t.kategori].kanit; if (!t.sureDk) t.sureDk = KATEGORILER[t.kategori].sureDk; }
  if (!t.ucret && t.sureDk) t.ucret = onerilenUcret(t.sureDk);
  t.guvenlik = guvenlikKontrol(yerel.metin);
  return t;
};
const kisi = (id) => depo.durum().insanlar.find((i) => i.id === id);
const yildiz = (i) => (i.isSayisi ? `${(i.puanToplam / i.isSayisi).toFixed(1).replace('.', ',')} puan, ${i.isSayisi} iş` : 'yeni');
const KANIT = { foto: 'Fotoğraf', konum: 'Konum', not: 'Not' };

function fis() {
  const t = taslak(), kom = Math.round(((t.ucret ?? 0) * KURALLAR.komisyonYuzde) / 100), dusuk = t.sureDk && t.ucret < tabanUcret(t.sureDk);
  const hazir = t.guvenlik.uygun && t.kategori && t.ilce && !dusuk && yerel.metin.trim();
  return `<h2>İş fişi</h2><dl>
   <div><dt>İş türü</dt><dd><select data-elle="kategori" aria-label="İş türü"><option value="">Seç</option>${secenek(KATEGORILER, t.kategori)}</select></dd></div>
   <div><dt>Yer</dt><dd><select data-elle="ilce" aria-label="İlçe"><option value="">Seç</option>${secenek(ILCELER, t.ilce)}</select></dd></div>
   <div><dt>Süre</dt><dd>${t.sureDk ? t.sureDk + ' dk' : '-'}</dd></div>
   <div><dt>Kanıt</dt><dd>${t.kanit.map((k) => KANIT[k]).join(', ') || '-'}</dd></div>
   <div><dt>Çalışana</dt><dd>${t.ucret ? tl(t.ucret) : '-'}</dd></div>
   <div><dt>Komisyon</dt><dd>${tl(kom)}</dd></div>
   <div class="toplam"><dt>Emanete</dt><dd>${tl((t.ucret ?? 0) + kom)}</dd></div></dl>
   ${!t.guvenlik.uygun ? `<p class="uyari" role="alert">${e(t.guvenlik.neden)}</p>` : dusuk ? `<p class="uyari">Bu süre için ücret en az ${tl(tabanUcret(t.sureDk))} olmalı.</p>` : ''}
   <p style="margin-top:16px"><button class="dugme ana" data-is="ac" ${hazir ? '' : 'disabled'} style="width:100%;font-family:Archivo">Görevi aç</button></p>`;
}

function cetvel(l) {
  const enUzak = Math.max(10, ...l.map((a) => a.km)) * 1.08, x = (km) => (km / enUzak) * 100;
  let son = -99;
  const nokta = l.map((a, n) => ({ ...a, n })).sort((a, b) => a.km - b.km).map((a) => { let p = Math.max(x(a.km), son + 5); son = p; return `<b class="${a.n ? '' : 'bir'}" style="left:${Math.min(p, 98)}%">${a.n + 1}</b>`; }).join('');
  const adim = enUzak > 40 ? 20 : enUzak > 15 ? 10 : 5;
  let cizgi = ''; for (let k = 0; k <= enUzak; k += adim) cizgi += `<i style="left:${x(k)}%"></i><span style="left:${x(k)}%">${k} km</span>`;
  return `<div class="cetvel" aria-hidden="true">${cizgi}${nokta}</div>`;
}

function gorevKarti(g, taraf) {
  const i = g.insanId && kisi(g.insanId), d = depo.durum();
  let govde = '';
  if (taraf === 'ajan') {
    if (g.asama === 'acik') {
      const l = adaylar(g, d.insanlar).filter((a) => !g.redler.includes(a.insanId)).slice(0, 5);
      govde = l.length ? `${cetvel(l)}<ol class="adaylar">${l.map((a, n) => { const k = kisi(a.insanId); return `<li><span class="no">${n + 1}</span><div><strong>${e(k.ad)}</strong><small>${ILCELER[k.ilce].ad}, ${String(a.km).replace('.', ',')} km. ${yildiz(k)}. Uygunluk ${a.puan}: yakınlık ${a.parca.yakinlik}, güven ${a.parca.guven}, deneyim ${a.parca.deneyim}</small></div><button class="dugme ${n ? 'hafif' : ''}" data-is="teklif" data-g="${g.id}" data-i="${k.id}" aria-label="${e(k.ad)} adlı kişiye teklif et">Teklif et</button></li>`; }).join('')}</ol>`
        : '<p class="bilgi">Bu iş için uygun ve müsait kimse yok. Ücreti artırarak yeni görev açabilirsin.</p>';
    }
    if (g.kanit) govde += kanit(g);
    if (g.asama === 'incelemede') govde += `<div class="adim"><div class="sira"><button class="dugme" data-is="onay" data-g="${g.id}">5 puanla onayla ve öde</button><button class="dugme hafif" data-is="itiraz" data-g="${g.id}">İtiraz et</button></div></div>`;
    if (g.asama === 'itiraz') govde += `<div class="adim"><p>İtiraz: ${e(g.itiraz)}</p><p class="k">Kararı ajan veremez. Demoda hakem sensin.</p><div class="sira" style="margin-top:10px"><button class="dugme" data-is="hakem" data-g="${g.id}" data-karar="1">Çalışan haklı, öde</button><button class="dugme hafif" data-is="hakem" data-g="${g.id}" data-karar="0">Ajan haklı, iade et</button></div></div>`;
    if (['acik', 'teklif', 'yapiliyor'].includes(g.asama)) govde += `<p style="margin-top:14px"><button class="dugme hafif" data-is="iptal" data-g="${g.id}">Görevi iptal et</button></p>`;
  } else {
    if (g.asama === 'teklif') govde = `<div class="adim sira"><button class="dugme" data-is="kabul" data-g="${g.id}">Kabul et</button><button class="dugme hafif" data-is="ret" data-g="${g.id}">Reddet</button><span class="k">Reddetmek puanını etkilemez.</span></div>`;
    if (g.asama === 'yapiliyor') govde = `<form class="adim form" data-kanit="${g.id}">
      ${g.kanitTurleri.includes('foto') ? `<div><label for="f${g.id}">Fotoğraf</label><input id="f${g.id}" type="file" name="foto" accept="image/*" required></div>` : ''}
      <div><label for="n${g.id}">Not${g.kanitTurleri.includes('not') ? '' : ' (isteğe bağlı)'}</label><textarea id="n${g.id}" name="not" maxlength="500" ${g.kanitTurleri.includes('not') ? 'required' : ''}></textarea></div>
      ${g.kanitTurleri.includes('konum') ? `<div><label for="k${g.id}">Konum</label><select id="k${g.id}" name="konum"><option value="gercek">Cihazımın konumunu kullan</option><option value="demo">Demo: ${ILCELER[g.ilce].ad} merkezi</option></select></div>` : ''}
      <div><button class="dugme ana">Kanıtı gönder</button></div></form>`;
    if (g.kanit) govde += kanit(g);
  }
  const olay = d.olaylar.filter((o) => o.gorevId === g.id);
  return `<article class="gorev" id="${g.id}"><header><div><p class="m">${e(g.metin)}</p><p class="k">${KATEGORILER[g.kategori].ad}, ${ILCELER[g.ilce].ad}, ${g.sureDk} dk, ${tl(g.ucret)}${i && taraf === 'ajan' ? `. ${e(i.ad)}` : ''}</p></div><span class="asama ${g.asama}">${ASAMA[g.asama]}</span></header>${govde}
   <details class="gecmis"><summary>Geçmiş (${olay.length})</summary><ol>${olay.map((o) => `<li>${new Date(o.zaman).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}: ${e(o.metin)}</li>`).join('')}</ol></details></article>`;
}
const kanit = (g) => `<div class="adim kanit">${g.kanit.foto ? `<img src="${e(g.kanit.foto)}" alt="Çalışanın gönderdiği kanıt fotoğrafı">` : ''}<div>${g.kanit.not ? `<p>${e(g.kanit.not)}</p>` : ''}${g.kanit.konum ? `<p class="k">Konum: ${ILCELER[g.ilce].ad} merkezine ${String(g.kanit.km).replace('.', ',')} km</p>` : ''}${g.kanit.uyarilar.map((u) => `<p class="uyari">${e(u)}</p>`).join('')}</div></div>`;

const EKRAN = {
  gorev() {
    const d = depo.durum(), a = d.ajanlar[0], l = [...d.gorevler].reverse();
    return `<section class="acilis"><div><h1>Yapay zekânın eli yok. Samsun'un var.</h1>
      <p class="alt">Ajanın ekrandan çıkamadığı işi yaz. Yakındaki biri gidip yapar, kanıtını gönderir, parası emanetten ödenir.</p>
      <div class="kutu"><label for="metin">Ne yapılması gerekiyor?</label><textarea id="metin" maxlength="${KURALLAR.enUzunMetin}">${e(yerel.metin)}</textarea>
      <ul class="ornek" aria-label="Örnekler">${ORNEK.map((o, n) => `<li><button data-is="ornek" data-n="${n}">${e(o)}</button></li>`).join('')}</ul></div></div>
      <aside class="fis ${yerel.cikti ? '' : 'yeni'}" id="fis" aria-label="İş fişi">${fis()}</aside></section>
      <section class="bolum"><div class="sira"><h2>Görevler</h2><span>Ajan bakiyesi <strong>${tl(bakiye(d, 'ajan:' + a.id))}</strong> <button class="dugme hafif" data-is="yukle">1.000 TL yükle</button></span></div>
      <div class="gorevler">${l.map((g) => gorevKarti(g, 'ajan')).join('') || '<p class="bos">Henüz görev yok. Yukarıdaki örneklerden biriyle ilk görevi açabilirsin.</p>'}</div></section>`;
  },
  calis() {
    const d = depo.durum(); yerel.ben = kisi(yerel.ben)?.id ?? d.insanlar[0]?.id ?? null;
    const ben = kisi(yerel.ben), isler = d.gorevler.filter((g) => g.insanId === yerel.ben).reverse();
    return `<div class="iki"><div class="form"><div class="kutu"><label for="ben">Kim olarak bakıyorsun?</label><select id="ben">${d.insanlar.map((i) => `<option value="${i.id}" ${i.id === yerel.ben ? 'selected' : ''}>${e(i.ad)}</option>`).join('')}</select>
      ${ben ? `<p style="margin-top:18px">Kazancın</p><p class="kazanc">${tl(bakiye(d, 'insan:' + ben.id))}</p><p class="k">${ILCELER[ben.ilce].ad}, saatlik ${tl(ben.saatlik)}, ${yildiz(ben)}</p><label class="kontrol" style="margin-top:10px"><input type="checkbox" id="musait" ${ben.musait ? 'checked' : ''}>Yeni işe müsaitim</label>` : ''}</div>
      <form class="kutu form" id="kayit"><h2>Sen de el ver</h2><div><label for="ad">Ad</label><input type="text" id="ad" name="ad" required maxlength="80" autocomplete="name"></div>
      <div><label for="ilce">İlçe</label><select id="ilce" name="ilce">${secenek(ILCELER)}</select></div>
      <div><label for="saatlik">Saatlik ücret (TL)</label><input type="number" id="saatlik" name="saatlik" min="${KURALLAR.enAzSaatlik / 100}" step="10" value="250" required></div>
      <fieldset><legend>Hangi işleri alırsın?</legend>${Object.entries(KATEGORILER).map(([k, v]) => `<label class="kontrol"><input type="checkbox" name="beceri" value="${k}">${v.ad}</label>`).join('')}</fieldset>
      <button class="dugme">Kaydol</button></form></div>
      <section><h2 style="margin-bottom:16px">${ben ? e(ben.ad) + ' için işler' : 'İşler'}</h2><div class="gorevler">${isler.map((g) => gorevKarti(g, 'insan')).join('') || '<p class="bos">Henüz teklif gelmedi. "Görev ver" sayfasında bir görev açıp bu kişiye teklif gönderebilirsin.</p>'}</div></section></div>`;
  },
  defter() {
    const d = depo.durum(), ad = (h) => { const [t, id] = h.split(':'); return t === 'dis' ? 'Banka (simülasyon)' : t === 'platform' ? 'Eli Var' : t === 'emanet' ? `Emanet ${id}` : (t === 'ajan' ? d.ajanlar : d.insanlar).find((x) => x.id === id)?.ad ?? h; };
    const emanette = d.gorevler.reduce((t, g) => t + bakiye(d, 'emanet:' + g.id), 0);
    return `<h2>Defter</h2><p class="metin" style="margin:10px 0 22px">Her satırda para bir hesaptan çıkar, diğerine girer. Şu an emanette <strong>${tl(emanette)}</strong> var. Ödemeler simülasyondur, gerçek para hareket etmez.</p>
      <div class="tablo"><table><thead><tr><th>Açıklama</th><th>Çıkan</th><th>Giren</th><th class="para">Tutar</th></tr></thead><tbody>${[...d.defter].reverse().map((k) => `<tr><td>${e(k.aciklama)}</td><td>${e(ad(k.borclu))}</td><td>${e(ad(k.alacakli))}</td><td class="para">${tl(k.tutar)}</td></tr>`).join('')}</tbody></table></div>
      <p style="margin-top:22px"><button class="dugme hafif" data-is="sifirla">Demoyu sıfırla</button></p>`;
  },
  kurallar() {
    return `<h2>Ajan patron olabilir, kuralı o koymaz</h2><div class="madde">
      <div><h3>Taban ücret</h3><p>Saatlik ${tl(KURALLAR.enAzSaatlik)} altında görev açılamaz. Komisyon ajandan alınır, çalışanın ücretinden kesilmez.</p></div>
      <div><h3>Para önce emanete</h3><p>Görev açıldığı an ücretin tamamı ayrılır. Çalışan, parası hazır olmayan işe gitmez.</p></div>
      <div><h3>24 saat sessizlik, ödeme demektir</h3><p>Ajan kanıta zamanında bakmazsa ücret çalışana geçer.</p></div>
      <div><h3>Son söz insanda</h3><p>İtirazı ajan değil hakem karara bağlar.</p></div>
      <div><h3>Reddetmek serbest</h3><p>Teklifi geri çevirmek puanı düşürmez.</p></div>
      <div><h3>Geç iptalin bedeli var</h3><p>İş kabul edildikten sonra iptal edilirse ücretin yüzde ${KURALLAR.iptalPayiYuzde} kadarı çalışana kalır.</p></div>
      <div><h3>Verilemeyecek işler</h3><p>Kişi takibi, başkası adına imza, hesap açma, tehlikeli işler ve çocukların fotoğrafı reddedilir.</p></div>
      <div><h3>Bilinen sınırlar</h3><p>Filtre kelime kalıplarına bakar, dolaylı anlatımı kaçırabilir. Mesafe kuş uçuşudur. Konum kanıtı cihaza güvenir.</p></div></div>`;
  },
  bagla() {
    return `<div class="metin"><h2>Kendi ajanını bağla</h2><p>Eli Var bir MCP sunucusu içerir. MCP destekleyen bir ajan görev açabilir, aday seçebilir ve kanıtı inceleyebilir. Güvenlik ve ücret kuralları ajana da aynen uygulanır.</p>
      <p>${depo.kip === 'sunucu' ? 'Sunucu şu an çalışıyor. Ajanın açtığı görevler bu sayfada kendiliğinden görünür.' : 'Şu an tarayıcı kipindesin. Ajan bağlamak için projeyi bilgisayarında başlat:'}</p>
      <pre>npm start</pre><p>Sonra ajanına şu adresi ver:</p><pre>http://localhost:4173/mcp</pre>
      <div class="tablo"><table><thead><tr><th>Araç</th><th>Ne yapar</th></tr></thead><tbody><tr><td><code>gorev_taslagi</code></td><td>Metinden tür, yer ve ücret çıkarır</td></tr><tr><td><code>gorev_ac</code></td><td>Görevi açar, ücreti emanete alır</td></tr><tr><td><code>insan_bul</code></td><td>Uygun adayları gerekçeleriyle sıralar</td></tr><tr><td><code>teklif_et</code></td><td>Seçilen kişiye teklif gönderir</td></tr><tr><td><code>gorev_durumu</code></td><td>Aşamayı ve kanıtı gösterir</td></tr><tr><td><code>kanit_onayla</code></td><td>Ödemeyi serbest bırakır</td></tr><tr><td><code>itiraz_et</code></td><td>İşi hakeme gönderir</td></tr></tbody></table></div></div>`;
  },
};

function ciz(odak) {
  const s = Object.hasOwn(EKRAN, location.hash.slice(1)) ? location.hash.slice(1) : 'gorev';
  document.querySelectorAll('nav a').forEach((a) => (a.hash === '#' + s ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $('#icerik').innerHTML = EKRAN[s]();
  if (s === 'gorev') yerel.cikti = true;
  $('#mod').textContent = depo.kip === 'sunucu' ? 'Sunucuya bağlı' : 'Demo, veriler bu tarayıcıda';
  if (odak) { $('#icerik').focus({ preventScroll: true }); scrollTo(0, 0); }
}
function bildir(m, kotu) { const d = document.createElement('div'); d.textContent = m; if (kotu) d.className = 'kotu'; $('#bildirim').replaceChildren(d); setTimeout(() => d.remove(), 5000); }
async function yap(ad, arg, mesaj) {
  try { const s = await depo.komut(ad, arg); ciz(); if (mesaj) bildir(mesaj); return s; } catch (h) { bildir(h.message, true); return null; }
}
const ajanId = () => depo.durum().ajanlar[0].id;

const ISLER = {
  ornek: (b) => { yerel.metin = ORNEK[b.n]; yerel.elle = {}; ciz(); $('#metin').focus(); },
  async ac() {
    const t = taslak(), g = await yap('gorev_ac', { ajanId: ajanId(), metin: yerel.metin, kategori: t.kategori, ilce: t.ilce, sureDk: t.sureDk, ucret: t.ucret }, 'Görev açıldı, ücret emanete alındı.');
    if (g) { yerel.metin = ''; yerel.elle = {}; ciz(); document.getElementById(g.id)?.scrollIntoView({ block: 'center' }); }
  },
  yukle: () => yap('bakiye_yukle', { ajanId: ajanId(), tutar: 1000_00 }, '1.000 TL yüklendi (simülasyon).'),
  async teklif(b) { if (await yap('teklif_et', { gorevId: b.g, insanId: b.i }, `${kisi(b.i).ad} adlı kişiye teklif gitti. Yanıtı "Çalış" sayfasından verebilirsin.`)) yerel.ben = b.i; },
  kabul: (b) => yap('teklif_yanitla', { gorevId: b.g, insanId: yerel.ben, kabul: true }, 'İşi kabul ettin.'),
  ret: (b) => yap('teklif_yanitla', { gorevId: b.g, insanId: yerel.ben, kabul: false }, 'Teklifi reddettin.'),
  onay: (b) => yap('onayla', { gorevId: b.g, ajanId: ajanId(), puan: 5 }, 'Onaylandı, ücret ödendi.'),
  itiraz: (b) => { const neden = prompt('İtirazın nedeni nedir?'); if (neden) yap('itiraz_et', { gorevId: b.g, ajanId: ajanId(), neden }, 'İtiraz hakeme gitti.'); },
  hakem: (b) => yap('hakem_karari', { gorevId: b.g, calisanHakli: b.karar === '1' }, 'Karar uygulandı.'),
  iptal: (b) => yap('iptal', { gorevId: b.g, ajanId: ajanId() }, 'Görev iptal edildi.'),
  async sifirla() { if (confirm('Bütün görevler ve kayıtlar silinecek. Devam edilsin mi?')) { await depo.sifirla(); yerel.ben = null; ciz(); bildir('Demo sıfırlandı.'); } },
};
addEventListener('click', (o) => { const b = o.target.closest('[data-is]'); if (b) ISLER[b.dataset.is](b.dataset); });
addEventListener('input', (o) => { if (o.target.id === 'metin') { yerel.metin = o.target.value; yerel.elle = {}; $('#fis').innerHTML = fis(); } });
addEventListener('change', (o) => {
  const t = o.target;
  if (t.dataset.elle) { yerel.elle[t.dataset.elle] = t.value || null; $('#fis').innerHTML = fis(); $(`[data-elle="${t.dataset.elle}"]`).focus(); }
  if (t.id === 'ben') { yerel.ben = t.value; ciz(); }
  if (t.id === 'musait') yap('musaitlik', { insanId: yerel.ben, musait: t.checked });
});
addEventListener('submit', async (o) => {
  o.preventDefault(); const f = o.target, v = new FormData(f);
  if (f.id === 'kayit') {
    const i = await yap('insan_kaydet', { ad: v.get('ad'), ilce: v.get('ilce'), saatlik: Math.round(v.get('saatlik') * 100), beceriler: v.getAll('beceri') }, 'Kaydın tamam.');
    if (i) { yerel.ben = i.id; ciz(); }
  }
  if (f.dataset.kanit) {
    const dugme = $('button', f); dugme.disabled = true;
    try {
      const g = depo.durum().gorevler.find((x) => x.id === f.dataset.kanit);
      const foto = v.get('foto')?.size ? await kucult(v.get('foto')) : null;
      const konum = v.get('konum') === 'demo' ? { enlem: ILCELER[g.ilce].enlem, boylam: ILCELER[g.ilce].boylam } : v.get('konum') ? await konumAl() : null;
      await yap('kanit_gonder', { gorevId: g.id, insanId: yerel.ben, not: v.get('not'), foto, konum }, 'Kanıt gönderildi.');
    } catch (h) { bildir(h.message, true); }
    dugme.disabled = false;
  }
});
async function kucult(dosya) {
  let r; try { r = await createImageBitmap(dosya); } catch { throw new Error('Bu dosya fotoğraf olarak açılamadı.'); }
  const o = Math.min(1, 720 / Math.max(r.width, r.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(r.width * o)); c.height = Math.max(1, Math.round(r.height * o)); c.getContext('2d').drawImage(r, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.72);
}
const konumAl = () => new Promise((ok, yok) => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => ok({ enlem: p.coords.latitude, boylam: p.coords.longitude }), () => yok(new Error('Konum alınamadı. İzin ver veya demo konumunu seç.')), { timeout: 10000 }) : yok(new Error('Bu cihaz konum vermiyor.')));

addEventListener('hashchange', () => ciz(true));
const mesgul = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');
setInterval(async () => {
  try {
    const d = depo.durum();
    if (d.gorevler.some((g) => g.asama === 'incelemede' && Date.now() >= g.incelemeSonu)) { await depo.komut('saat_isle'); ciz(); }
    else if (depo.kip === 'sunucu' && !mesgul() && await depo.yenile()) ciz();
  } catch { /* bir sonraki turda yeniden denenir */ }
}, 3000);
ciz();
