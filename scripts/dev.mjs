import http from 'node:http';
import { readFile } from 'node:fs/promises';
import answers from '../api/answers.js';
const port = process.env.PORT || 3000;
http.createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/api/answers') return answers(req, res);
  if (path !== '/') { res.statusCode = 404; return res.end('없는 주소입니다'); }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(await readFile(new URL('../public/index.html', import.meta.url)));
}).listen(port, () => console.log(`http://localhost:${port} 에서 확인하세요. 끝낼 때는 Control+C`));
