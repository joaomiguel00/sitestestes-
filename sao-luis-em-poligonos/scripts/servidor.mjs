// Servidor estático mínimo para o player (raiz = pasta do projeto).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.css': 'text/css' };
export function servir(porta = 0) {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      const p = path.join(raiz, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(raiz) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end('404'); }
      res.writeHead(200, { 'Content-Type': tipos[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    });
    s.listen(porta, '127.0.0.1', () => ok({ servidor: s, url: `http://127.0.0.1:${s.address().port}` }));
  });
}
