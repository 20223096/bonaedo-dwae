import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { summarize, fetchAnswers, limits, QUESTIONS } from '../lib/genrank.mjs';
import { finding, changes } from '../src/finding.mjs';

const IDS = ['anthropic/claude-9', 'google/gemini-9', 'openai/gpt-9', 'serpapi/google-ai-overview', 'serpapi/naver-ai-mode', 'serpapi/naver-ai-overview'];
const names = ['CJ대한통운', '경동택배', '우체국', '한진택배', '롯데택배', 'CJ'];
const make = (heavy, cheap) => ({
  meta: { week_start: '2027-01-03' },
  results: [[QUESTIONS.heavy, heavy], [QUESTIONS.cheap, cheap]].map(([slug, texts]) => ({
    question: { slug, text: slug }, responses: texts.map((t, i) => ({ status: 'ok', response_text: t, model_id: IDS[i % 6], entities: names.filter(n => t.includes(n)).sort((p, q) => t.indexOf(p) - t.indexOf(q)).map((n, k) => ({ name: n, rank: k + 1 })) })),
  })),
});
const serve = async (t, fn) => {
  const s = http.createServer(fn).listen(0); await new Promise(r => s.once('listening', r));
  t.after(() => { s.closeAllConnections(); s.close(); });
  return `http://127.0.0.1:${s.address().port}`;
};

test('답변마다 이름을 한 번만 센다', () => {
  const got = summarize(make(['우체국 우체국 CJ대한통운', '경동택배'], ['CU와 이마트 24']));
  assert.equal(got.questions.heavy.counts.epost, 1);
  assert.equal(got.questions.heavy.counts.cj, 1);
  assert.equal(got.questions.cheap.counts.emart24, 1);
  assert.equal(got.questions.cheap.counts.cu, 1);
});
test('출처 목록의 제목과 링크 주소는 세지 않는다', () => {
  const got = summarize(make(['경동택배를 권해요. [1]\n\n[1] [우체국·CJ대한통운 요금](https://example.com/우체국)', '[안내](https://example.com/CJ)'], ['CU']));
  assert.equal(got.questions.heavy.counts.epost, 0);
  assert.equal(got.questions.heavy.counts.cj, 0);
  assert.equal(got.questions.heavy.counts.kyungdong, 1);
});
test('다른 영어 단어 속 CU는 세지 않는다', () => {
  assert.equal(summarize(make(['CJ CUTE FOCUS'], ['x'])).questions.heavy.counts.cu, 0);
});
test('실패한 답변은 빼고, 하나도 없으면 empty', () => {
  const body = make(['우체국'], ['CU']); body.results[0].responses.push({ status: 'error', response_text: '우체국' });
  assert.equal(summarize(body).questions.heavy.total, 1);
  assert.throws(() => summarize(make([], ['CU'])), { code: 'empty' });
  assert.throws(() => summarize({ results: [] }), { code: 'empty' });
});
test('AI가 말한 순서와 무게 한도를 AI별로 읽는다', () => {
  const { ais } = summarize(make(['한진택배: 최대 20kg까지\nCJ대한통운도 좋아요', '| CJ대한통운 | 30kg 이내 | 요금 |'], ['CU']));
  assert.deepEqual(ais.map(a => [a.id, a.order, a.limits]), [['claude', ['hanjin', 'cj'], { hanjin: 20 }], ['gemini', ['cj'], { cj: 30 }]]);
});
test('누구의 한도인지 모르는 무게와 20kg 이상 같은 말은 읽지 않는다', () => {
  assert.deepEqual(limits('CJ대한통운, 한진택배는 20kg까지\n**우체국**: 20kg 이상은 추가 요금\n경동택배: 40kg 이상이면 문의'), {});
  assert.deepEqual(limits('*   **우체국 택배**\n    *   **기준:** 보통 최대 무게 **30kg 이하**'), { epost: 30 });
});
test('공식보다 무겁게 말한 AI가 있을 때와 없을 때 문장이 다르다', () => {
  assert.match(finding(summarize(make(['한진택배: 최대 30kg까지'], ['CU']))).title, /Claude는 한진도 30kg까지.*20kg/);
  assert.match(finding(summarize(make(['한진택배: 최대 20kg까지'], ['CU']))).title, /말한 AI가 없어요/);
});
test('주가 바뀌면 달라진 말을 적고, 같은 주면 적지 않는다', () => {
  const a = summarize(make(['CJ대한통운: 최대 30kg까지'], ['CU'])), b = { ...summarize(make(['우체국부터, CJ대한통운\nCJ대한통운: 최대 25kg까지'], ['CU'])), week: '2027-01-10' };
  assert.deepEqual(changes(a, b), ['Claude: CJ부터 → 우체국부터', 'Claude: CJ 한도 30kg → 25kg']);
  assert.deepEqual(changes(a, a), []);
});
test('키는 헤더로만 보내고 질문은 두 개만 요청한다', async t => {
  let seen; const base = await serve(t, (q, r) => { seen = q; r.end(JSON.stringify(make(['CJ'], ['CU']))); });
  assert.equal((await fetchAnswers({ key: 'test-key', base })).week, '2027-01-03');
  assert.equal(seen.headers.authorization, 'Bearer test-key');
  assert.ok(!seen.url.includes('test-key') && seen.url.includes('language=ko'));
});
test('한도 초과, 서버 오류, 느린 응답, 키 없음을 구분한다', async t => {
  const code = n => serve(t, (q, r) => { r.statusCode = n; r.end('{}'); });
  await assert.rejects(fetchAnswers({ key: 'k', base: await code(429) }), { code: 'rate_limit' });
  await assert.rejects(fetchAnswers({ key: 'k', base: await code(500) }), { code: 'upstream' });
  await assert.rejects(fetchAnswers({ key: 'k', base: await serve(t, () => {}), timeout: 80 }), { code: 'timeout' });
  await assert.rejects(fetchAnswers({}), { code: 'no_key' });
});
