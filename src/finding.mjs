// 서버(빌드)와 브라우저가 같은 함수로 문장을 만든다.
import { AI, topic, nameOf, ruleOf } from './rules.mjs';
const COLS = ['cj', 'lotte', 'hanjin', 'epost'];
// AI가 공식 한도보다 무겁게 말한 택배사를 찾는다.
export function overclaims(data) {
  return data.ais.flatMap(a => COLS.filter(k => a.limits[k] > ruleOf(k).kg).map(k => ({ id: a.id, k, said: a.limits[k], real: ruleOf(k).kg })))
    .sort((p, q) => (q.said - q.real) - (p.said - p.real));
}
export function finding(data) {
  const all = overclaims(data), top = all[0];
  if (!top) return { title: '이번 주에는 공식 한도보다 무겁게 말한 AI가 없어요', body: 'AI가 답변에 적은 무게 한도를 택배사 공식 안내와 하나씩 맞춰 봤습니다.' };
  const mine = all.filter(x => x.id === top.id).sort((p, q) => COLS.indexOf(p.k) - COLS.indexOf(q.k)), n = AI[top.id];
  const other = data.ais.flatMap(a => mine.filter(x => a.id !== top.id && a.limits[x.k] && a.limits[x.k] !== x.said).map(x => ({ id: a.id, k: x.k, v: a.limits[x.k] })))
    .sort((p, q) => q.id.startsWith(top.id.split('-')[0]) - p.id.startsWith(top.id.split('-')[0]))[0];
  return {
    title: `${n}${topic(n)} ${nameOf(top.k)}도 ${top.said}kg까지 된대요. 공식 한도는 ${top.real}kg이에요`,
    body: `${n}${topic(n)} ${mine.map(x => `${nameOf(x.k)} ${x.said}kg`).join(', ')}까지 받는다고 적었습니다. 공식 안내는 ${mine.map(x => `${nameOf(x.k)} ${x.real}kg`).join(', ')}입니다.`
      + (other ? ` 같은 주에 같은 질문을 받은 ${AI[other.id]}${topic(AI[other.id])} ${nameOf(other.k)}의 한도를 ${other.v}kg으로 적었습니다.` : ''),
  };
}
export function claimsHtml(data) {
  const cell = (a, k) => { const v = a.limits[k], r = ruleOf(k); return v ? `<td class="${v > r.kg ? 'bad' : ''}">${v}kg</td>` : '<td><small>말 없음</small></td>'; };
  return `<thead><tr><th scope="col">무게 한도</th>${COLS.map(k => `<th scope="col">${nameOf(k)}</th>`).join('')}</tr></thead><tbody><tr class="real"><th scope="row">공식 안내</th>${COLS.map(k => `<td>${ruleOf(k).kg}kg</td>`).join('')}</tr>`
    + data.ais.map(a => `<tr><th scope="row">${AI[a.id]}</th>${COLS.map(k => cell(a, k)).join('')}</tr>`).join('') + '</tbody>';
}
// 지난 측정 주와 비교해 먼저 말한 택배사나 한도가 바뀐 AI를 적는다.
export function changes(prev, now) {
  if (!prev?.ais || prev.week === now.week) return [];
  return now.ais.flatMap(a => {
    const b = prev.ais.find(x => x.id === a.id); if (!b) return [];
    const out = b.order[0] !== a.order[0] ? [`${AI[a.id]}: ${nameOf(b.order[0])}부터 → ${nameOf(a.order[0])}부터`] : [];
    for (const k of COLS) if (b.limits[k] && a.limits[k] && b.limits[k] !== a.limits[k]) out.push(`${AI[a.id]}: ${nameOf(k)} 한도 ${b.limits[k]}kg → ${a.limits[k]}kg`);
    return out;
  });
}
export function weekText(week) {
  const [y, m, d] = week.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 주`;
}
export function nextText(week) {
  const d = new Date(Date.parse(week + 'T00:00:00Z') + 7 * 864e5);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}
// 답변을 불러오는 동안과 실패했을 때 첫 화면에 보이는 문장
export const STATUS = {
  loading: w => `${w} 답변으로 먼저 보여 줘요. 새 답변이 있는지 확인하고 있어요`,
  slow: w => `GenRank.com 응답이 늦어지고 있어요. 그동안 ${w}에 저장한 답변으로 확인하세요`,
  empty: w => `이번 주 답변이 아직 없어요. ${w}에 저장한 답변을 보여 줘요`,
  error: w => `새 답변을 불러오지 못했어요. ${w}에 저장한 답변을 보여 줘요`,
  ok: w => `${w} 측정 답변이에요`,
};
