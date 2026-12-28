// GenRank.com API v2에서 두 질문의 답변을 읽고, 택배사 이름이 나온 답변 수만 남긴다.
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
};

export class GenRankError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

// 답변 끝의 출처 목록과 링크 주소는 AI가 한 말이 아니므로 세지 않는다.
export const bodyOnly = text => text
  .replace(/\n\s*\[\d+\] \[[\s\S]*$/, '')
  .replace(/https?:\/\/[^\s)\]]+/g, '');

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
  return { week, questions };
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
