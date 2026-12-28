import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { RULES, judge, follow, headline, followHtml, goHtml, listHtml, extraHtml, esc } from '../src/rules.mjs';
import { finding, weekText, nextText, claimsHtml, trailHtml, trailNote, STATUS } from '../src/finding.mjs';
import { pages } from '../src/pages.mjs';
const at = p => new URL(`../${p}`, import.meta.url), read = p => readFile(at(p), 'utf8');
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = (process.env.SITE_URL || (host ? `https://${host}` : 'http://localhost:3000')).replace(/\/$/, '');
const [page, raw, rules, find] = await Promise.all(['src/page.html', 'data/answers.json', 'src/rules.mjs', 'src/finding.mjs'].map(read));
const data = JSON.parse(raw), f = finding(data), all = pages(data);
const json = v => JSON.stringify(v).replace(/</g, '\\u003c');
const shared = `${rules}\n${find}`.replace(/^export /gm, '').replace(/^(\/\/|import ).*\n/gm, '');
const nav = kind => all.filter(p => p.kind === kind).map(p => `<a href="${p.path}">${esc(p.nav)}</a>`).join('');

await rm(at('public'), { recursive: true, force: true });
await mkdir(at('public'), { recursive: true });
await cp(at('src/assets/og'), at('public/og'), { recursive: true });
await cp(at('src/icon.svg'), at('public/icon.svg'));

for (const p of all) {
  const js = RULES.map(r => judge(r, p.box)), fs = data.ais.map(a => follow(a, p.box)), extra = extraHtml(p, data, weekText(data.week)), url = data.questions.heavy.url;
  const values = {
    TITLE: esc(p.title), DESC: esc(p.desc), URL: site + p.path, OG: `${site}/og/${p.og}.png`,
    HEAD: p.kind === 'home' ? `<h1>${p.h1}</h1>` : `<p class="big home"><a href="/">보내도 돼?</a></p><h1>${esc(p.h1)}</h1>`,
    SAY: headline(fs), FOLLOW: followHtml(fs, url), CLAIMS: claimsHtml(data), TRAIL: trailHtml(data), TRAIL_NOTE: trailNote(data), GO: goHtml(js), NEXT: nextText(data.week), LIVE: STATUS.ok(weekText(data.week)), NAV_AI: nav('ai'), BOX: `${p.box.l} × ${p.box.a} × ${p.box.b}cm, ${p.box.w}kg`, LIST: listHtml(js, p.box, data),
    EXTRA: extra ? `<style>.extra.w{padding-block:26px 6px}.extra h2{font-size:28px;margin-bottom:12px}.extra p{margin-bottom:8px}.extra dl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 0 14px}.extra dt{font-size:15px}.extra dd{margin:0;font:400 34px/1.1 "Do Hyeon",sans-serif}.extra ol{list-style:none;margin:14px 0;padding:0}.extra li{display:grid;grid-template-columns:76px minmax(0,1fr) 44px;align-items:center;gap:8px;min-height:36px}.extra i{height:18px;background:#c68d4f}.extra li b{text-align:right}</style><section class="w extra" id="extra">${extra}</section>` : '',
    FIND_TITLE: esc(f.title), FIND_BODY: esc(f.body), WEEK: esc(weekText(data.week)),
    HEAVY_URL: esc(data.questions.heavy.url), CHEAP_URL: esc(data.questions.cheap.url),
    NAV_ITEM: nav('item'), NAV_CARRIER: nav('carrier'), NAV_ASK: nav('ask'),
    DATA: json(data), PAGE: json({ kind: p.kind, slug: p.slug, box: p.box }), SHARED_JS: shared,
  };
  const html = page.replace(/\{\{(\w+)\}\}/g, (hit, k) => { if (!(k in values)) throw new Error(`모르는 자리: ${hit}`); return values[k]; });
  const file = at(`public${p.path === '/' ? '/index' : p.path}.html`);
  await mkdir(new URL('.', file), { recursive: true });
  await writeFile(file, html);
}
await writeFile(at('public/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map(p => `<url><loc>${site}${p.path}</loc></url>`).join('\n')}\n</urlset>\n`);
await writeFile(at('public/robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
await writeFile(at('public/404.html'), '<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>없는 주소 | 보내도 돼?</title><body style="margin:0;padding:48px 20px;background:#a5d0e8;color:#14212a;font:18px/1.6 sans-serif"><h1>이 주소에는 상자가 없어요</h1><p><a href="/" style="color:inherit">내 상자 재 보러 가기</a></p></html>');
console.log(`${all.length}쪽 생성 (${data.week} 주, ${site})`);
