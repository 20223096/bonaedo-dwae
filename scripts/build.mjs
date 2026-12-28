import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { finding, weekText } from '../src/finding.mjs';
const at = p => new URL(`../${p}`, import.meta.url);
const [page, raw] = await Promise.all([readFile(at('src/page.html'), 'utf8'), readFile(at('data/answers.json'), 'utf8')]);
const data = JSON.parse(raw), f = finding(data);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const values = {
  FIND_TITLE: esc(f.title), FIND_BODY: esc(f.body), WEEK: esc(weekText(data.week)),
  HEAVY_URL: esc(data.questions.heavy.url), CHEAP_URL: esc(data.questions.cheap.url),
  DATA: JSON.stringify(data).replace(/</g, '\\u003c'),
  FINDING_JS: `${finding}\n${weekText}`,
};
const html = page.replace(/\{\{(\w+)\}\}/g, (all, k) => { if (!(k in values)) throw new Error(`모르는 자리: ${all}`); return values[k]; });
await mkdir(at('public'), { recursive: true });
await writeFile(at('public/index.html'), html);
console.log(`public/index.html 생성 (${data.week} 주)`);
