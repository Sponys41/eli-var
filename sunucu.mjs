// Bağımlılıksız sunucu: statik dosyalar, JSON API ve MCP (Streamable HTTP) aynı çekirdeği kullanır.
import http from 'node:http';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { uygula, PazarHatasi } from './public/cekirdek/pazar.js';
import { demoDurum } from './public/cekirdek/demo.js';
import { mcpYanitla } from './mcp.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

export async function sunucuKur({ dosya = null, saat = Date.now } = {}) {
  let durum = demoDurum(saat());
  if (dosya) try { durum = JSON.parse(await readFile(dosya, 'utf8')); } catch (h) { if (h.code !== 'ENOENT') throw h; }
  let yazim = Promise.resolve();
  const kaydet = () => dosya && (yazim = yazim.then(async () => {
    await mkdir(path.dirname(dosya), { recursive: true });
    await writeFile(dosya + '.tmp', JSON.stringify(durum)); await rename(dosya + '.tmp', dosya);
  }));
  const pazar = {
    durum: () => durum,
    async komut(ad, arg) { const s = uygula(durum, ad, arg, saat()); durum = s.durum; await kaydet(); return s.sonuc; },
  };

  const sunucu = http.createServer(async (istek, yanit) => {
    const json = (kod, v) => { yanit.writeHead(kod, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); yanit.end(v === undefined ? '' : JSON.stringify(v)); };
    try {
      // Başka bir sitenin tarayıcı üzerinden bu yerel sunucuya komut göndermesini engeller.
      const ev = String(istek.headers.host ?? '').replace(/:\d+$/, '');
      const koken = istek.headers.origin;
      if (!['localhost', '127.0.0.1', '[::1]'].includes(ev) || (koken && new URL(koken).host !== istek.headers.host)) return json(403, { kod: 'KOKEN', mesaj: 'Bu adresten erişilemez.' });
      const yol = decodeURIComponent(new URL(istek.url, 'http://x').pathname);
      if (yol === '/api/durum' && istek.method === 'GET') return json(200, durum);
      if (istek.method === 'POST' && ['/api/komut', '/api/sifirla', '/mcp'].includes(yol)) {
        if (!String(istek.headers['content-type']).startsWith('application/json')) return json(415, { kod: 'TUR', mesaj: 'JSON bekleniyor.' });
        const govde = await oku(istek);
        if (yol === '/mcp') { const c = await mcpYanitla(govde, pazar); return c ? json(200, c) : json(202); }
        if (yol === '/api/sifirla') { durum = demoDurum(saat()); await kaydet(); return json(200, { durum }); }
        const sonuc = await pazar.komut(govde?.ad, govde?.arg ?? {});
        return json(200, { sonuc, durum });
      }
      if (yol === '/mcp' || yol.startsWith('/api/')) return json(405, { kod: 'YONTEM', mesaj: 'Bu yöntem desteklenmiyor.' });
      const tam = path.join(KOK, yol === '/' ? 'index.html' : yol);
      if (!tam.startsWith(KOK + path.sep)) return json(404, { kod: 'YOK', mesaj: 'Bulunamadı.' });
      const icerik = await readFile(tam);
      yanit.writeHead(200, { 'content-type': TUR[path.extname(tam)] ?? 'application/octet-stream' }); yanit.end(icerik);
    } catch (h) {
      if (h instanceof PazarHatasi) return json(422, { kod: h.kod, mesaj: h.message });
      if (h.code === 'ENOENT' || h.code === 'EISDIR') return json(404, { kod: 'YOK', mesaj: 'Bulunamadı.' });
      if (h.durumKodu || h instanceof SyntaxError || h instanceof URIError) return json(h.durumKodu ?? 400, { kod: 'ISTEK', mesaj: 'İstek okunamadı.' });
      console.error(h); json(500, { kod: 'IC', mesaj: 'Beklenmeyen bir hata oldu.' });
    }
  });
  return { sunucu, pazar };
}
async function oku(istek) {
  let t = 0; const p = [];
  for await (const c of istek) { if ((t += c.length) > 1_500_000) throw Object.assign(new Error('buyuk'), { durumKodu: 413 }); p.push(c); }
  return JSON.parse(Buffer.concat(p).toString('utf8'));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4173);
  const { sunucu } = await sunucuKur({ dosya: path.resolve('veri/durum.json') });
  sunucu.listen(port, '127.0.0.1', () => console.log(`Eli Var: http://localhost:${port}\nMCP:     http://localhost:${port}/mcp`));
}
