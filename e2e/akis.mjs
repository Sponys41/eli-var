// Gerçek tarayıcıda iki kipi de dener: statik (GitHub Pages) ve sunuculu.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { sunucuKur } from '../sunucu.mjs';

const TUR = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
const statik = http.createServer(async (i, y) => { const p = new URL(i.url, 'http://x').pathname; try { const b = await readFile('public' + (p === '/' ? '/index.html' : p)); y.writeHead(200, { 'content-type': TUR[p.split('.').pop()] ?? 'text/html' }); y.end(b); } catch { y.writeHead(404); y.end(); } });
const { sunucu, pazar } = await sunucuKur();
for (const s of [statik, sunucu]) await new Promise((r) => s.listen(0, '127.0.0.1', r));
const t = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const FOTO = { name: 'kanit.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64') };

for (const [ad, s] of [['statik', statik], ['sunucu', sunucu]]) {
  const p = await t.newPage({ viewport: { width: 1360, height: 860 } });
  const hatalar = []; p.on('pageerror', (h) => hatalar.push(h.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/`);
  await p.waitForSelector('#fis');
  assert.match(await p.textContent('#mod'), ad === 'statik' ? /Demo/ : /Sunucu/);
  await p.waitForTimeout(700); await p.screenshot({ path: `ekranlar/1-gorev-ver.png` });
  // yasak iş açılamaz
  await p.fill('#metin', 'Atakumda komşumu gizlice takip et');
  assert.ok(await p.isDisabled('[data-is=ac]')); assert.ok(await p.isVisible('.uyari'));
  await p.click('.ornek button >> nth=0');
  await p.click('[data-is=ac]'); await p.waitForSelector('.gorev');
  await p.waitForTimeout(200); await p.screenshot({ path: 'ekranlar/2-adaylar.png', fullPage: true });
  await p.click('.adaylar .dugme >> nth=0'); await p.waitForSelector('.asama.teklif');
  await p.goto(p.url().split('#')[0] + '#calis'); await p.click('[data-is=kabul]');
  await p.setInputFiles('input[type=file]', FOTO); await p.selectOption('[name=konum]', 'demo'); await p.fill('[name=not]', 'Kafe açık, 22.00\'ye kadar.');
  await p.screenshot({ path: 'ekranlar/3-calisan.png' });
  await p.click('[data-kanit] .dugme'); await p.waitForSelector('.asama.incelemede');
  await p.goto(p.url().split('#')[0] + '#gorev'); await p.screenshot({ path: 'ekranlar/4-kanit.png', fullPage: true });
  await p.click('[data-is=onay]'); await p.waitForSelector('.asama.odendi');
  await p.reload(); await p.waitForSelector('.asama.odendi'); // kalıcılık
  await p.goto(p.url().split('#')[0] + '#defter'); assert.match(await p.textContent('table'), /Komisyon/); await p.screenshot({ path: 'ekranlar/5-defter.png' });
  if (ad === 'sunucu') { // ajanın MCP ile açtığı görev sayfada kendiliğinden belirir
    await p.goto(p.url().split('#')[0] + '#gorev');
    await pazar.komut('gorev_ac', { ajanId: 'A1', metin: 'Bafra çarşısını fotoğrafla', kategori: 'fotograf', ilce: 'bafra', sureDk: 45, ucret: 21000 });
    await p.waitForSelector('text=Bafra çarşısını fotoğrafla', { timeout: 6000 });
  }
  // XSS denemesi çalışmaz, metin olarak görünür
  await p.goto(p.url().split('#')[0] + '#gorev'); await p.fill('#metin', 'Atakum kafeyi kontrol et <img src=x onerror="window.kirildi=1">');
  await p.click('[data-is=ac]'); await p.waitForSelector('text=onerror'); assert.equal(await p.evaluate(() => window.kirildi), undefined);
  for (const e of ['kurallar', 'bagla', 'calis', 'gorev']) for (const w of [360, 1360]) {
    await p.setViewportSize({ width: w, height: 800 }); await p.goto(p.url().split('#')[0] + '#' + e);
    const tasma = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(tasma <= 0, `${e} ${w}px genişlikte ${tasma}px taşıyor`);
    if (w === 360 && e === 'gorev') await p.screenshot({ path: 'ekranlar/6-telefon.png' });
  }
  assert.deepEqual(hatalar, []); await p.close(); console.log(ad, 'kipi geçti');
}
await t.close(); statik.close(); sunucu.close();
