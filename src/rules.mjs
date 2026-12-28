// 빌드와 브라우저가 같은 규격과 같은 판정, 같은 문장을 쓴다.
export const RULES = [
  { id: 'gs25_half', slug: 'gs25-half', n: 'GS25 반값', full: 'GS25 반값택배', kg: 5, sum: 80, side: null, src: 'https://www.gspostbox.com/service/slow-delivery/covering/contentsid/276/index.do', m: '받는 사람이 GS25에서 찾아가요. 식품, 액체, 유리는 안 받아요.' },
  { id: 'cu_half', slug: 'cu-half', n: 'CU 반값', full: 'CU 반값택배', kg: 5, sum: 100, side: null, src: 'https://www.cupost.co.kr/postbox/store/general/reservationNote.cupost', m: '받는 사람이 CU에서 찾아가요.' },
  { id: 'emart24_allright', slug: 'emart24', n: '이마트24', full: '이마트24 올라잇택배', kg: 20, sum: 160, side: 100, at: ['side'], price: '3,200원', src: 'https://emart24.co.kr/service/life/parcel', m: '앱으로 예약할 때 가격이에요. 제주는 3,000원 추가.', ai: 'emart24' },
  { id: 'gs25_general', slug: 'gs25', n: 'GS25 국내', full: 'GS25 국내택배', kg: 20, sum: 160, side: 100, src: 'https://www.gspostbox.com/service/national-delivery/covering/contentsid/438/index.do', m: '김치와 반찬은 4~10월에 안 받아요.', ai: 'gs25' },
  { id: 'cj_personal', slug: 'cj', n: 'CJ', full: 'CJ대한통운 개인택배', kg: 25, book: 20, sum: 160, side: 100, at: ['kg', 'sum', 'side'], src: 'https://www.cjlogistics.com/ko/support/faq?searchFaqSubCd=D002001', m: '책과 곡물 등은 20kg까지예요.', ai: 'cj' },
  { id: 'epost_pickup', slug: 'epost', n: '우체국', full: '우체국 방문택배', kg: 30, sum: 160, side: 100, src: 'https://parcel.epost.go.kr/parcel/use_guide/parcelInfo.html', m: '집으로 가지러 오는 방문접수 기준이에요.', ai: 'epost' },
  { id: 'hanjin_general', slug: 'hanjin', n: '한진', full: '한진택배', kg: 20, sum: 160, side: 120, src: 'https://www.hanjin.com/kor/CMS/Contents/Contents.do?mCode=MN130', m: '중형 이상은 규격 외 할증이 붙을 수 있어요.', ai: 'hanjin' },
  { id: 'lotte_personal', slug: 'lotte', n: '롯데', full: '롯데택배', kg: 20, sum: 160, side: 120, at: ['kg', 'sum'], src: 'https://lotteglogis.com/home/customs/faq?tab=0', m: '노트북, 모니터 같은 전자제품은 거절될 수 있어요.', ai: 'lotte' },
];
export const ITEMS = [
  { slug: 'shoes', n: '신발 상자', l: 33, a: 20, b: 12, w: 1 },
  { slug: 'keyboard', n: '키보드 상자', l: 46, a: 18, b: 6, w: 1.5 },
  { slug: 'blanket', n: '겨울 이불', l: 60, a: 50, b: 45, w: 4 },
  { slug: 'rug', n: '말아 둔 러그', l: 101, a: 25, b: 20, w: 8 },
  { slug: 'books', n: '책 한 상자', l: 40, a: 30, b: 30, w: 21, book: true },
];
export const AI_NAMES = { cj: 'CJ', epost: '우체국', hanjin: '한진', lotte: '롯데', kyungdong: '경동', emart24: '이마트24', gs25: 'GS25', cu: 'CU' };

export function judge(r, s) {
  const sum = s.l + s.a + s.b, kg = s.book && r.book ? r.book : r.kg, over = [], ask = [];
  const t = (k, v, lim) => {
    if (lim == null) return;
    if (v > lim) over.push([k, Math.round((v - lim) * 10) / 10]);
    else if (v === lim && r.at?.includes(k)) ask.push(k);
  };
  t('kg', s.w, kg); t('side', Math.max(s.l, s.a, s.b), r.side); t('sum', sum, r.sum);
  return { r, over, ask, kg, st: over.length ? 'over' : ask.length ? 'ask' : 'ok',
    max: s.w > kg || (r.side != null && Math.max(s.a, s.b) > r.side) ? -1 : Math.min(r.side ?? 1e9, r.sum - s.a - s.b) };
}
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function topic(word) { const c = word.charCodeAt(word.length - 1); return c >= 0xac00 && (c - 0xac00) % 28 ? '은' : '는'; }
export function headline(js) {
  const ok = js.filter(j => j.st === 'ok').length, ask = js.filter(j => j.st === 'ask').length;
  return ok ? `${ok}곳에 보낼 수 있어요` : ask ? `${ask}곳에 물어봐야 해요` : '받아 주는 곳이 없어요';
}
export function subline(js, s) {
  const next = js.filter(j => j.st !== 'over' && j.max >= s.l).sort((p, q) => p.max - q.max)[0];
  const names = next ? js.filter(j => j.st !== 'over' && j.max === next.max).map(j => j.r.n) : [];
  const heavy = js.filter(j => s.w > j.kg).length;
  return (next ? `${Math.round((next.max - s.l + 1) * 10) / 10}cm 더 길어지면 ${names.join(', ')}${topic(names.at(-1))} 안 받아요.` : '상자를 줄이거나 화물 택배를 알아보세요.')
    + (heavy ? ` 무게 때문에 ${heavy}곳이 빠졌어요.` : '');
}
export function listHtml(js, s, ans) {
  const why = { kg: v => `${v}kg 초과`, side: v => `한 변 ${v}cm 초과`, sum: v => `세 변 합 ${v}cm 초과` }, rank = { ok: 0, ask: 1, over: 2 };
  const heard = k => { const h = ans.questions.heavy, n = h.counts[k]; return n ? ` 무거운 택배를 물은 AI 답변 ${h.total}편 중 ${n}편에 나왔어요.` : ` 무거운 택배를 물은 AI 답변 ${h.total}편에는 없었어요.`; };
  return [...js].sort((p, q) => rank[p.st] - rank[q.st] || !!q.r.price - !!p.r.price).map(j =>
    `<li class="${j.st === 'over' ? 'no' : ''}"><b>${j.r.n}</b><span>${j.st === 'ok' ? j.r.price || '규격 안' : j.st === 'ask' ? '딱 한계, 확인 필요' : j.over.map(o => why[o[0]](o[1])).join(', ')}</span><p>${j.r.m}${s.w > 10 && j.r.ai ? heard(j.r.ai) : ''} <a href="${j.r.src}" target="_blank" rel="noopener">공식 안내</a></p></li>`).join('');
}
// 택배사 페이지와 질문 페이지에만 붙는 내용
export function extraHtml(page, ans, week) {
  if (page.kind === 'carrier') {
    const r = RULES.find(x => x.slug === page.slug), q = r.ai ? Object.values(ans.questions) : [];
    return `<h2>${r.full} 접수 규격</h2><dl><div><dt>무게</dt><dd>${r.kg}kg</dd></div><div><dt>세 변 합</dt><dd>${r.sum}cm</dd></div><div><dt>가장 긴 변</dt><dd>${r.side ? r.side + 'cm' : '따로 없음'}</dd></div></dl><p>${r.m}${r.at ? ' 한계와 딱 맞는 상자는 접수할 때 확인해 주세요.' : ''} <a href="${r.src}" target="_blank" rel="noopener">공식 안내</a></p>`
      + q.map(x => `<p>“${esc(x.text)}”라고 물은 AI 답변 ${x.total}편 중 ${x.counts[r.ai]}편에 나왔어요. <a href="${esc(x.url)}" target="_blank" rel="noopener">답변 원문</a> (${week} 측정)</p>`).join('');
  }
  if (page.kind === 'ask') {
    const q = ans.questions[page.slug];
    return `<h2>“${esc(q.text)}”</h2><p>이렇게 물은 AI 답변 ${q.total}편에서 이름이 나온 답변 수예요. 품질이나 판매 순위가 아니에요.</p><ol>${Object.entries(AI_NAMES).map(([k, n]) => [n, q.counts[k]]).sort((p, r) => r[1] - p[1]).map(([n, c]) => `<li><span>${n}</span><i style="width:${c / q.total * 100}%"></i><b>${c}편</b></li>`).join('')}</ol><p><a href="${esc(q.url)}" target="_blank" rel="noopener">답변 원문</a> (${week} 측정, 출처: GenRank.com)</p>`;
  }
  return '';
}
