import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { summarize, fetchAnswers, QUESTIONS } from '../lib/genrank.mjs';
import { finding } from '../src/finding.mjs';

const make = (heavy, cheap) => ({
  meta: { week_start: '2027-01-03' },
  results: [[QUESTIONS.heavy, heavy], [QUESTIONS.cheap, cheap]].map(([slug, texts]) => ({
    question: { slug, text: slug }, responses: texts.map(t => ({ status: 'ok', response_text: t })),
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
  assert.equal(summarize(make(['CUTE FOCUS'], ['x'])).questions.heavy.counts.cu, 0);
});
test('실패한 답변은 빼고, 하나도 없으면 empty', () => {
  const body = make(['우체국'], ['CU']); body.results[0].responses.push({ status: 'error', response_text: '우체국' });
  assert.equal(summarize(body).questions.heavy.total, 1);
  assert.throws(() => summarize(make([], ['CU'])), { code: 'empty' });
  assert.throws(() => summarize({ results: [] }), { code: 'empty' });
});
test('숫자가 바뀌면 문장도 바뀐다', () => {
  assert.match(finding(summarize(make(['우체국'], ['CU']))).title, /모두 우체국/);
  assert.match(finding(summarize(make(['CJ'], ['CU']))).title, /한 번도/);
  assert.match(finding(summarize(make(['CJ', '우체국', 'CJ'], ['CU']))).title, /3편 중 2편/);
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
