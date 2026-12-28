// GenRank.com API v2에서 두 질문의 답변을 읽고, AI마다 먼저 말한 택배사와 말한 무게 한도, 이름이 나온 답변 수만 남긴다.
// 답변 원문은 저장하거나 화면으로 보내지 않는다.
export const BASE = 'https://www.genrank.com/api/v2';
export const QUESTIONS = {
  heavy: 'logistics-courier-best-heavy-goods',
  cheap: 'logistics-courier-transactional-convenience-store',
};
export const NAMES = {
  emart24: /이마트\s?24|올라잇/,
  gs25: /GS\s?25|GS\s?Postbox|GS\)/i,
  cu: /(?<![A-Z])CU(?![A-Z])/,
  cj: /CJ|대한통운/,
  epost: /우체국/,
  hanjin: /한진/,
  lotte: /롯데/,
  kyungdong: /경동/,
  daesin: /대신택배/,
  logen: /로젠/,
};
// 모델 버전이 바뀌어도 같은 AI로 읽도록 앞부분만 본다.
export const AIS = [
  ['claude', /^anthropic\//], ['gemini', /^google\/gemini/], ['gpt', /^openai\//],
  ['google', /google-ai-overview/], ['naver-tab', /naver-ai-mode/], ['naver-briefing', /naver-ai-overview/],
];
const who = name => Object.keys(NAMES).find(k => NAMES[k].test(name));

export class GenRankError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

// 답변 끝의 출처 목록과 링크 주소는 AI가 한 말이 아니므로 세지 않는다.
export const bodyOnly = text => text
  .replace(/\n\s*\[\d+\] \[[\s\S]*$/, '')
  .replace(/https?:\/\/[^\s)\]]+/g, '');

// 'CJ대한통운 | 30kg 이내', '최대 25kg'처럼 한 택배사를 두고 한 말에서 무게 한도를 읽는다.
// 택배사가 여럿 섞인 문장은 누구의 한도인지 알 수 없어 읽지 않는다.
export function limits(text) {
  const out = {}; let subject = [];
  for (const raw of bodyOnly(text).split('\n')) {
    const line = raw.replace(/\*/g, '').trim();
    if (!line) continue;
    const cell = line.startsWith('|') ? line.split('|')[1] : line.match(/^(?:[-•#\d.\s]*)([^:.。(]{2,40}?)(?:[:.。(]|$)/)?.[1] ?? '';
    const lead = Object.keys(NAMES).filter(k => NAMES[k].test(cell));
    if (lead.length) subject = lead; else if (/^#|^\d+\./.test(line)) subject = [];
    if (subject.length !== 1 || out[subject[0]]) continue;
    const m = [...line.matchAll(/(최대[^.\d]{0,12})?(\d{1,3})\s?kg\s?(이내|이하|까지)?(?!\s?(?:이상|초과))/gi)].find(x => x[1] || x[3] || /한도|기준/.test(line));
    if (m && +m[2] >= 5 && +m[2] <= 100) out[subject[0]] = +m[2];
  }
  return out;
}

// AI마다 택배사를 말한 순서. 순서는 GenRank.com이 매긴 rank를 그대로 쓴다.
export function perAi(row) {
  return AIS.flatMap(([id, test]) => {
    const a = row.responses?.find(r => test.test(r?.model_id ?? '') && r.status === 'ok' && r.response_text?.trim());
    if (!a) return [];
    const order = [...new Set((a.entities ?? []).filter(e => e.rank).sort((p, q) => p.rank - q.rank).map(e => who(e.name ?? '')).filter(Boolean))];
    if (!order.length) return [];
    return [{ id, order, limits: limits(a.response_text), cites: (a.citations ?? []).map(c => c?.url).filter(u => /^https?:\/\//.test(u ?? '')).slice(0, 8) }];
  });
}

export function summarize(body) {
  const questions = {};
  for (const [key, slug] of Object.entries(QUESTIONS)) {
    const row = body?.results?.find(r => r?.question?.slug === slug);
    const texts = (row?.responses ?? [])
      .filter(a => a?.status === 'ok' && a.response_text?.trim())
      .map(a => bodyOnly(a.response_text));
    if (!texts.length) throw new GenRankError('empty', `${slug}: 읽을 수 있는 답변이 없습니다`);
    questions[key] = {
      slug,
      text: row.question.text,
      url: `https://www.genrank.com/ko-kr/q/${slug}`,
      total: texts.length,
      counts: Object.fromEntries(Object.entries(NAMES).map(([n, p]) => [n, texts.filter(t => p.test(t)).length])),
    };
  }
  const week = body.meta?.week_start;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week ?? '')) throw new GenRankError('empty', '측정 주가 없습니다');
  const ais = perAi(body.results.find(r => r?.question?.slug === QUESTIONS.heavy));
  if (!ais.length) throw new GenRankError('empty', '택배사를 말한 답변이 없습니다');
  return { week, questions, ais };
}

export async function fetchAnswers({ key, base = BASE, timeout = 8000 } = {}) {
  if (!key) throw new GenRankError('no_key', 'GENRANK_API_KEY가 없습니다');
  const query = new URLSearchParams({ language: 'ko', slugs: Object.values(QUESTIONS).join(',') });
  let res;
  try {
    res = await fetch(`${base}/questions/results?${query}`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(timeout),
    });
  } catch (error) {
    throw new GenRankError(error.name === 'TimeoutError' ? 'timeout' : 'network', 'GenRank.com에 연결하지 못했습니다');
  }
  if (!res.ok) throw new GenRankError(res.status === 429 ? 'rate_limit' : 'upstream', `GenRank.com 응답 ${res.status}`);
  let body;
  try { body = await res.json(); } catch { throw new GenRankError('upstream', 'GenRank.com 응답을 읽지 못했습니다'); }
  return summarize(body);
}
