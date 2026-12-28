// 서버(빌드)와 브라우저가 같은 함수로 문장을 만든다.
import { AI, topic, subj, nameOf, ruleOf } from './rules.mjs';
const COLS = ['cj', 'lotte', 'hanjin', 'epost'];
// AI가 공식 한도보다 무겁게 말한 택배사를 찾는다.
export function overclaims(data) {
  return data.ais.flatMap(a => COLS.filter(k => a.limits[k] > ruleOf(k).kg).map(k => ({ id: a.id, k, said: a.limits[k], real: ruleOf(k).kg })))
    .sort((p, q) => (q.said - q.real) - (p.said - p.real));
}
// AI가 답변에 단 출처를 직접 열어 확인한 기록. 답변이 이 주소를 인용했을 때만 쓴다.
const ORD = ['첫 번째로', '두 번째로', '세 번째로', '네 번째로', '다섯 번째로'];
const READ = [{ at: 'bal.pe.kr/tools/parcelfee', name: 'bal.pe.kr의 택배비 계산법', on: '2026년 12월 28일', limits: { epost: 30, cj: 25, hanjin: 20 } }];
export function trail(data) {
  for (const a of data.ais) {
    const wrong = overclaims(data).filter(x => x.id === a.id).sort((p, q) => COLS.indexOf(p.k) - COLS.indexOf(q.k)); if (!wrong.length) continue;
    for (const url of a.cites ?? []) {
      const src = READ.find(r => url.includes(r.at)), diff = src && wrong.filter(x => src.limits[x.k] && src.limits[x.k] !== x.said);
      if (diff?.length) return { a, url, src, wrong, diff, nth: a.cites.indexOf(url) + 1, all: a.cites.length };
    }
  }
  return null;
}
export function finding(data) {
  const t = trail(data), all = overclaims(data), top = all[0];
  if (t) {
    const n = AI[t.a.id], d = t.diff[0];
    return { title: `${n}${topic(n)} ${subj(nameOf(d.k))} ${d.said}kg까지 받는대요. 답변에 단 출처에는 ${t.src.limits[d.k]}kg이라고 적혀 있어요`,
      body: '숫자가 어디서 왔는지 답변의 출처를 직접 열어 따라가 봤어요.' };
  }
  if (!top) return { title: '이번 주에는 공식 한도보다 무겁게 말한 AI가 없어요', body: 'AI가 답변에 적은 무게 한도를 택배사 공식 안내와 하나씩 맞춰 봤어요.' };
  const n = AI[top.id];
  return { title: `${n}${topic(n)} ${nameOf(top.k)}도 ${top.said}kg까지 된대요. 공식 한도는 ${top.real}kg이에요`, body: 'AI가 답변에 적은 무게 한도를 택배사 공식 안내와 하나씩 맞춰 봤어요.' };
}
// 답변 → 답변이 단 출처 → 공식 안내 순서로 같은 택배사의 숫자를 나란히 둔다
export function trailHtml(data) {
  const t = trail(data); if (!t) return '';
  const row = xs => xs.map(([k, v, bad]) => `<span class="${bad ? 'bad' : ''}">${nameOf(k)} <b>${v}kg</b></span>`).join('');
  const ep = t.src.limits.epost && t.wrong.every(x => x.said === t.src.limits.epost);
  return `<li><h3>${AI[t.a.id]}의 답변</h3><p class="nums">${row(t.wrong.map(x => [x.k, x.said, true]))}</p><a href="${data.questions.heavy.url}" target="_blank" rel="noopener">답변 원문</a></li>`
    + `<li><h3>그 답변이 ${ORD[t.nth - 1] ?? t.nth + '번째로'} 단 출처</h3><p class="nums">${row(t.diff.map(x => [x.k, t.src.limits[x.k]]))}${ep ? `<span class="same">우체국 <b>${t.src.limits.epost}kg</b></span>` : ''}</p><p>${ep ? `${t.src.limits.epost}kg은 우체국의 한도였어요. ` : ''}<a href="${t.url.replace(/"/g, '%22')}" target="_blank" rel="noopener">${t.src.name}</a></p></li>`
    + `<li><h3>택배사 공식 안내</h3><p class="nums">${row(t.wrong.map(x => [x.k, x.real]))}</p><p>${t.wrong.map(x => `<a href="${ruleOf(x.k).src}" target="_blank" rel="noopener">${nameOf(x.k)}</a>`).join(' ')}</p></li>`;
}
export function trailNote(data) {
  const t = trail(data);
  return t ? `출처 ${t.all}개 중 ${(ORD[t.nth - 1] ?? t.nth + '번째로').replace('로', '')}를 ${t.src.on}에 열어 확인했어요. 나머지 출처는 확인하지 않아서, AI가 왜 다르게 적었는지는 알 수 없어요.` : '';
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
