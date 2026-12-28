import http from 'node:http';
import { readFile } from 'node:fs/promises';
import answers from '../api/answers.js';
const port = process.env.PORT || 3000, root = new URL('../public/', import.meta.url);
const types = { html: 'text/html; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', xml: 'application/xml', txt: 'text/plain; charset=utf-8' };
http.createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/api/answers') return answers(req, res);
  const name = path === '/' ? 'index.html' : path.slice(1) + (/\.\w+$/.test(path) ? '' : '.html');
  const ok = /^[\w/.-]+$/.test(name) && !name.includes('..');
  try {
    if (!ok) throw new Error();
    const body = await readFile(new URL(name, root));
    res.setHeader('Content-Type', types[name.split('.').pop()] ?? 'application/octet-stream');
    res.end(body);
  } catch { res.statusCode = 404; res.setHeader('Content-Type', types.html); res.end(await readFile(new URL('404.html', root))); }
}).listen(port, () => console.log(`http://localhost:${port} 에서 확인하세요. 끝낼 때는 Control+C`));
