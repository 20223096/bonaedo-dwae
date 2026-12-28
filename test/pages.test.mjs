import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { RULES, judge, follow, headline, followHtml } from '../src/rules.mjs';
import { pages } from '../src/pages.mjs';

const data = JSON.parse(readFileSync(new URL('../data/answers.json', import.meta.url)));
const ok = s => RULES.map(r => judge(r, s)).filter(j => j.st === 'ok').map(j => j.r.slug).sort();

test('101cm면 한진과 롯데만 남는다', () => assert.deepEqual(ok({ l: 101, a: 25, b: 20, w: 8 }), ['hanjin', 'lotte']));
test('21kg이면 우체국과 CJ, 책이면 우체국만 남는다', () => {
  assert.deepEqual(ok({ l: 50, a: 40, b: 30, w: 21 }), ['cj', 'epost']);
  assert.deepEqual(ok({ l: 50, a: 40, b: 30, w: 21, book: true }), ['epost']);
});
test('딱 100cm는 안내가 엇갈리는 곳을 확인 필요로 둔다', () => {
  const st = Object.fromEntries(RULES.map(r => [r.slug, judge(r, { l: 100, a: 25, b: 20, w: 8 }).st]));
  assert.equal(st.emart24, 'ask'); assert.equal(st.cj, 'ask'); assert.equal(st.epost, 'ok');
});
test('안내가 엇갈리는 롯데 21~25kg은 확인 필요로 둔다', () => {
  const st = w => judge(RULES.find(r => r.slug === 'lotte'), { l: 50, a: 40, b: 30, w }).st;
  assert.deepEqual([18, 21, 26].map(st), ['ok', 'ask', 'over']);
});
test('AI 답변이 바뀌면 같은 상자도 결과가 바뀐다', () => {
  const s = { l: 101, a: 25, b: 20, w: 8 }, say = ais => headline(ais.map(a => follow(a, s)));
  assert.match(say([{ id: 'gpt', order: ['cj', 'hanjin'], limits: {} }]), /1개, 퇴짜/);
  assert.match(say([{ id: 'gpt', order: ['hanjin', 'cj'], limits: {} }]), /퇴짜는 없어요/);
  assert.match(followHtml([follow({ id: 'gpt', order: ['cj', 'hanjin'], limits: {} }, s)], 'https://x'), /뒤에 말한 곳 중 한진이 받아요/);
});
test('쪽마다 제목, 설명, 주소가 다르고 공유 이미지가 있다', () => {
  const all = pages(data);
  for (const k of ['title', 'desc', 'path', 'og']) assert.equal(new Set(all.map(p => p[k])).size, all.length, k);
  for (const p of all) assert.ok(existsSync(new URL(`../src/assets/og/${p.og}.png`, import.meta.url)), p.og);
});
test('AI가 단 출처의 숫자가 답과 다르면 따라가 보여 준다', async () => {
  const { trail, finding, trailHtml } = await import('../src/finding.mjs');
  const t = trail(data);
  assert.equal(t.a.id, 'naver-tab');
  assert.deepEqual(t.diff.map(x => [x.k, x.said, t.src.limits[x.k]]), [['cj', 30, 25], ['hanjin', 30, 20]]);
  assert.match(finding(data).title, /출처에는 25kg/);
  const no = { ...data, ais: data.ais.map(a => ({ ...a, cites: [] })) };
  assert.equal(trail(no), null); assert.equal(trailHtml(no), '');
  assert.match(finding(no).title, /공식 한도는 20kg/);
});
