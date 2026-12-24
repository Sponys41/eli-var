import { taslakCikar } from './public/cekirdek/niyet.js';
import { guvenlikKontrol } from './public/cekirdek/guvenlik.js';
import { adaylar } from './public/cekirdek/eslestirme.js';
import { PazarHatasi } from './public/cekirdek/pazar.js';
import { ILCELER, KATEGORILER } from './public/cekirdek/sabitler.js';

const metin = (description) => ({ type: 'string', description });
const sema = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required, additionalProperties: false });
const GOREV = { gorev_id: metin('Görev kimliği, örneğin G9') };
const ajanId = (p) => p.durum().ajanlar[0].id;
const gorevBul = (p, id) => p.durum().gorevler.find((g) => g.id === id) ?? (() => { throw new PazarHatasi('BULUNAMADI', 'Görev bulunamadı.'); })();
// Fotoğraf verisi ajana gönderilmez, yalnızca var olduğu söylenir.
const ozet = (g) => ({ ...g, ucret_tl: g.ucret / 100, kanit: g.kanit && { ...g.kanit, foto: g.kanit.foto ? 'var' : null } });

export const ARACLAR = {
  gorev_taslagi: { description: 'Türkçe istekten görev taslağı çıkarır. Görev açmaz, para ayırmaz.', inputSchema: sema({ metin: metin('Yapılacak iş') }),
    calis: (_p, a) => ({ ...taslakCikar(a.metin), guvenlik: guvenlikKontrol(a.metin) }) },
  gorev_ac: { description: 'Samsun\'da bir insanın yapacağı görevi açar ve ücreti emanete alır.',
    inputSchema: sema({ metin: metin('Yapılacak iş'), kategori: { type: 'string', enum: Object.keys(KATEGORILER) }, ilce: { type: 'string', enum: Object.keys(ILCELER) }, sure_dk: { type: 'integer' }, ucret_tl: { type: 'number' } }, ['metin']),
    async calis(p, a) { const t = taslakCikar(a.metin); return ozet(await p.komut('gorev_ac', { ajanId: ajanId(p), metin: a.metin, kategori: a.kategori ?? t.kategori, ilce: a.ilce ?? t.ilce, sureDk: a.sure_dk ?? t.sureDk ?? KATEGORILER[a.kategori]?.sureDk, ucret: a.ucret_tl != null ? Math.round(a.ucret_tl * 100) : t.ucret })); } },
  insan_bul: { description: 'Açık görev için uygun kişileri puan gerekçesiyle sıralar.', inputSchema: sema(GOREV),
    calis: (p, a) => adaylar(gorevBul(p, a.gorev_id), p.durum().insanlar).map((x) => ({ ...x, ad: p.durum().insanlar.find((i) => i.id === x.insanId).ad })) },
  teklif_et: { description: 'Bir kişiye teklif gönderir. Kişi reddedebilir.', inputSchema: sema({ ...GOREV, insan_id: metin('insan_bul sonucundaki insanId') }),
    async calis(p, a) { return ozet(await p.komut('teklif_et', { gorevId: a.gorev_id, insanId: a.insan_id })); } },
  gorev_durumu: { description: 'Görevin aşamasını ve gelen kanıtı gösterir.', inputSchema: sema(GOREV), calis: (p, a) => ozet(gorevBul(p, a.gorev_id)) },
  kanit_onayla: { description: 'Kanıtı onaylar, emanetteki ücreti çalışana öder. Geri alınamaz.', inputSchema: sema({ ...GOREV, puan: { type: 'integer', minimum: 1, maximum: 5 } }),
    async calis(p, a) { return ozet(await p.komut('onayla', { gorevId: a.gorev_id, ajanId: ajanId(p), puan: a.puan })); } },
  itiraz_et: { description: 'Kanıta itiraz eder. Kararı insan hakem verir.', inputSchema: sema({ ...GOREV, neden: metin('İtiraz nedeni') }),
    async calis(p, a) { return ozet(await p.komut('itiraz_et', { gorevId: a.gorev_id, ajanId: ajanId(p), neden: a.neden })); } },
};
const SURUMLER = ['2025-06-18', '2025-03-26', '2024-11-05'];

export async function mcpYanitla(m, pazar) {
  const id = m?.id;
  const tamam = (result) => ({ jsonrpc: '2.0', id, result }), kotu = (code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
  if (m?.jsonrpc !== '2.0' || typeof m.method !== 'string') return kotu(-32600, 'Geçersiz istek');
  if (id === undefined) return null; // bildirim, yanıt beklenmez
  if (m.method === 'initialize') return tamam({ protocolVersion: SURUMLER.includes(m.params?.protocolVersion) ? m.params.protocolVersion : SURUMLER[0], capabilities: { tools: {} }, serverInfo: { name: 'eli-var', version: '1.0.0' } });
  if (m.method === 'ping') return tamam({});
  if (m.method === 'tools/list') return tamam({ tools: Object.entries(ARACLAR).map(([name, a]) => ({ name, description: a.description, inputSchema: a.inputSchema })) });
  if (m.method !== 'tools/call') return kotu(-32601, 'Bilinmeyen yöntem');
  const ad = m.params?.name, arg = m.params?.arguments ?? {};
  if (!Object.hasOwn(ARACLAR, ad ?? '')) return kotu(-32602, 'Bilinmeyen araç');
  const eksik = ARACLAR[ad].inputSchema.required.filter((k) => arg[k] === undefined), fazla = Object.keys(arg).filter((k) => !Object.hasOwn(ARACLAR[ad].inputSchema.properties, k));
  if (eksik.length || fazla.length) return kotu(-32602, `Parametre hatası. Eksik: ${eksik.join(', ') || 'yok'}. Tanınmayan: ${fazla.join(', ') || 'yok'}.`);
  try {
    const s = await ARACLAR[ad].calis(pazar, arg);
    return tamam({ content: [{ type: 'text', text: JSON.stringify(s, null, 2) }], isError: false });
  } catch (h) {
    if (!(h instanceof PazarHatasi)) throw h;
    return tamam({ content: [{ type: 'text', text: JSON.stringify({ kod: h.kod, mesaj: h.message }) }], isError: true });
  }
}
