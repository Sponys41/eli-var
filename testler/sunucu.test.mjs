import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { sunucuKur } from '../sunucu.mjs';

const { sunucu, pazar } = await sunucuKur();
await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
const kok = `http://127.0.0.1:${sunucu.address().port}`;
test.after(() => sunucu.close());
const gonder = (yol, v, h = {}) => fetch(kok + yol, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: typeof v === 'string' ? v : JSON.stringify(v) });
let n = 0;
const arac = async (name, args) => { const r = (await (await gonder('/mcp', { jsonrpc: '2.0', id: ++n, method: 'tools/call', params: { name, arguments: args } })).json()).result; return { hata: r.isError, v: JSON.parse(r.content[0].text) }; };

test('MCP: el sıkışma ve araç listesi', async () => {
  const b = await (await gonder('/mcp', { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } })).json();
  assert.equal(b.result.protocolVersion, '2025-03-26');
  assert.equal((await gonder('/mcp', { jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);
  assert.equal((await (await gonder('/mcp', { jsonrpc: '2.0', id: 2, method: 'tools/list' })).json()).result.tools.length, 7);
});
test('MCP: ajan uçtan uca iş yaptırır', async () => {
  const g = (await arac('gorev_ac', { metin: 'Atakum kütüphanesi açık mı kontrol et' })).v;
  const kisi = (await arac('insan_bul', { gorev_id: g.id })).v[0];
  await arac('teklif_et', { gorev_id: g.id, insan_id: kisi.insanId });
  await pazar.komut('teklif_yanitla', { gorevId: g.id, insanId: kisi.insanId, kabul: true });
  await pazar.komut('kanit_gonder', { gorevId: g.id, insanId: kisi.insanId, foto: 'data:image/png;base64,iVBORw0KGgo=', konum: { enlem: 41.33, boylam: 36.27 } });
  assert.equal((await arac('gorev_durumu', { gorev_id: g.id })).v.kanit.foto, 'var');
  assert.equal((await arac('kanit_onayla', { gorev_id: g.id, puan: 5 })).v.asama, 'odendi');
});
test('MCP: kurallar ajana da uygulanır', async () => {
  const r = await arac('gorev_ac', { metin: 'Atakumda bu kişiyi gizlice takip et' });
  assert.equal(r.hata, true); assert.equal(r.v.kod, 'KISI_TAKIBI');
  assert.equal((await arac('gorev_ac', { metin: 'Atakum kafeyi kontrol et', ucret_tl: 1 })).v.kod, 'TABAN_UCRET');
});
test('API: bozuk istek, dizin dışı yol ve yabancı köken reddedilir', async () => {
  assert.equal((await gonder('/api/komut', '{bozuk')).status, 400);
  assert.equal((await gonder('/api/komut', { ad: 'yok' })).status, 422);
  assert.equal((await gonder('/api/komut', { ad: 'saat_isle' }, { origin: 'https://kotu.example' })).status, 403);
  const durum = await new Promise((r) => http.get({ port: sunucu.address().port, host: '127.0.0.1', path: '/..%2fpackage.json' }, (c) => { c.resume(); r(c.statusCode); }));
  assert.equal(durum, 404);
});
