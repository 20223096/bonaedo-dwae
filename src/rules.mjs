// 빌드와 브라우저가 같은 규격과 같은 판정, 같은 문장을 쓴다.
export const RULES = [
  { id: 'gs25_half', slug: 'gs25-half', n: 'GS25 반값', full: 'GS25 반값택배', kg: 5, sum: 80, side: null, src: 'https://www.gspostbox.com/service/slow-delivery/covering/contentsid/276/index.do', m: '받는 사람이 GS25에서 찾아가요. 식품, 액체, 유리는 안 받아요.' },
  { id: 'cu_half', slug: 'cu-half', n: 'CU 반값', full: 'CU 반값택배', kg: 5, sum: 100, side: null, src: 'https://www.cupost.co.kr/postbox/store/general/reservationNote.cupost', m: '받는 사람이 CU에서 찾아가요.' },
  { id: 'emart24_allright', slug: 'emart24', n: '이마트24', full: '이마트24 올라잇택배', kg: 20, sum: 160, side: 100, at: ['side'], price: '3,200원', src: 'https://emart24.co.kr/service/life/parcel', m: '앱으로 예약할 때 가격이에요. 제주는 3,000원 추가.', ai: 'emart24' },
  { id: 'gs25_general', slug: 'gs25', n: 'GS25 국내', full: 'GS25 국내택배', kg: 20, sum: 160, side: 100, src: 'https://www.gspostbox.com/service/national-delivery/covering/contentsid/438/index.do', m: '김치와 반찬은 4~10월에 안 받아요.', ai: 'gs25' },
  { id: 'cj_personal', slug: 'cj', n: 'CJ', full: 'CJ대한통운 개인택배', kg: 25, book: 20, sum: 160, side: 100, at: ['kg', 'sum', 'side'], src: 'https://www.cjlogistics.com/ko/support/faq?searchFaqSubCd=D002001', m: '책과 곡물 등은 20kg까지예요.', ai: 'cj' },
  { id: 'epost_pickup', slug: 'epost', n: '우체국', full: '우체국 방문택배', kg: 30, sum: 160, side: 100, src: 'https://parcel.epost.go.kr/parcel/use_guide/parcelInfo.html', m: '집으로 가지러 오는 방문접수 기준이에요.', ai: 'epost' },
  { id: 'hanjin_general', slug: 'hanjin', n: '한진', full: '한진택배', kg: 20, sum: 160, side: 120, src: 'https://www.hanjin.com/kor/CMS/Contents/Contents.do?mCode=MN130', m: '중형 이상은 규격 외 할증이 붙을 수 있어요.', ai: 'hanjin' },
  { id: 'lotte_personal', slug: 'lotte', n: '롯데', full: '롯데택배', kg: 25, soft: 20, sum: 160, side: 120, at: ['kg', 'sum'], src: 'https://lotteglogis.com/home/customs/faq?tab=0', m: '예약 안내는 25kg까지, 자주 묻는 질문은 20kg까지라고 적혀 있어요. 노트북, 모니터 같은 전자제품은 거절될 수 있어요.', ai: 'lotte' },
];
export const ITEMS = [
  { slug: 'shoes', n: '신발 상자', l: 33, a: 20, b: 12, w: 1 },
  { slug: 'keyboard', n: '키보드 상자', l: 46, a: 18, b: 6, w: 1.5 },
  { slug: 'blanket', n: '겨울 이불', l: 60, a: 50, b: 45, w: 4 },
  { slug: 'rug', n: '말아 둔 러그', l: 101, a: 25, b: 20, w: 8 },
  { slug: 'tools', n: '공구 상자', l: 50, a: 40, b: 30, w: 28 },
  { slug: 'books', n: '책 한 상자', l: 40, a: 30, b: 30, w: 21, book: true },
];
export const AI_NAMES = { cj: 'CJ', epost: '우체국', hanjin: '한진', lotte: '롯데', kyungdong: '경동', emart24: '이마트24', gs25: 'GS25', cu: 'CU' };

export function judge(r, s) {
  const sum = s.l + s.a + s.b, kg = s.book && r.book ? r.book : r.kg, over = [], ask = [];
  const t = (k, v, lim) => {
    if (lim == null) return;
    if (v > lim) over.push([k, Math.round((v - lim) * 10) / 10]);
    else if ((v === lim && r.at?.includes(k)) || (k === 'kg' && r.soft && v > r.soft)) ask.push(k);
  };
  t('kg', s.w, kg); t('side', Math.max(s.l, s.a, s.b), r.side); t('sum', sum, r.sum);
  return { r, over, ask, kg, st: over.length ? 'over' : ask.length ? 'ask' : 'ok',
    max: s.w > kg || (r.side != null && Math.max(s.a, s.b) > r.side) ? -1 : Math.min(r.side ?? 1e9, r.sum - s.a - s.b) };
}
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function topic(word) { const c = word.charCodeAt(word.length - 1); return c >= 0xac00 && (c - 0xac00) % 28 ? '은' : '는'; }
export const AI = { claude: 'Claude', gemini: 'Gemini', gpt: 'GPT', google: '구글 AI 개요', 'naver-tab': '네이버 AI탭', 'naver-briefing': '네이버 AI 브리핑' };
const NAME = { cj: 'CJ', epost: '우체국', hanjin: '한진', lotte: '롯데', kyungdong: '경동', daesin: '대신', logen: '로젠', emart24: '이마트24', gs25: 'GS25', cu: 'CU' };
export const nameOf = k => NAME[k];
// 경동택배 자주 묻는 질문: 20kg이나 한 변 1m를 넘어 다른 택배사가 못 나르는 물건이 경동으로 넘어온다. 최대 한도는 적혀 있지 않다.
const CARGO = 'https://kdexp.com/cs/faq.do';
const big = s => s.w > 20 || Math.max(s.l, s.a, s.b) > 100;
export const subj = w => w + (topic(w) === '은' ? '이' : '가');
export const ruleOf = k => RULES.find(r => r.ai === k);
const WHY = { kg: v => `${v}kg 초과`, side: v => `긴 변 ${v}cm 초과`, sum: v => `세 변 합 ${v}cm 초과` };

// AI가 말한 순서대로 내 상자를 대 본다. 규격을 확인하지 못한 화물택배는 통과로 세지 않는다.
export function follow(ai, s) {
  const steps = ai.order.map(k => { const r = ruleOf(k), j = r && judge(r, s); return { k, r, j, st: j ? j.st : 'free' }; });
  return { ai, s, first: steps[0], steps, next: steps.find(x => x.st === 'ok') };
}
export function headline(fs) {
  const no = fs.filter(f => f.first.st === 'over').length;
  return no ? `AI ${fs.length}개 중 ${no}개, 퇴짜 맞을 곳부터 말했어요` : `AI ${fs.length}개가 먼저 말한 곳 중 퇴짜는 없어요`;
}
export function plateText(f) {
  const { first: x } = f, n = NAME[x.k], said = f.ai.limits[x.k];
  if (x.st === 'free') return `${n}부터, ${big(f.s) ? '화물로 접수' : '요금 문의'}`;
  if (x.st === 'ask') return `${n}부터, 딱 한계`;
  if (x.st === 'ok') return `${n}부터, 받아요`;
  const [k, v] = x.j.over[0];
  return k === 'kg' && said > x.j.kg ? `${n} ${said}kg? 공식은 ${x.j.kg}kg` : `${n}부터, ${WHY[k](v)}`;
}
// 지금 보낼 수 있는 곳을 첫 화면에서 바로 여는 버튼
export function goHtml(js) {
  const ok = js.filter(j => j.st === 'ok');
  return ok.length ? ok.map(j => `<a href="${j.r.src}" target="_blank" rel="noopener">${j.r.n}</a>`).join('') : `<a href="${CARGO}" target="_blank" rel="noopener">경동 화물 안내</a>`;
}
export function followHtml(fs, url) {
  return fs.map(f => {
    const { first: x, next } = f, n = NAME[x.k];
    const tell = x.st === 'over' ? `${n}부터 말했지만 ${x.j.over.map(o => WHY[o[0]](o[1])).join(', ')}예요. ${next ? `뒤에 말한 곳 중 ${subj(NAME[next.k])} 받아요.` : '뒤에 말한 곳 중에도 규격 안이라고 확인된 곳이 없어요.'}`
      : x.st === 'free' ? `${n}부터 말했어요. ${x.k === 'kyungdong' ? (big(f.s) ? '경동은 20kg이나 1m를 넘어 다른 택배사가 못 나르는 물건을 화물로 받는다고 안내해요. 요금은 물어보세요.' : '화물택배라 이 크기면 일반 택배와 요금을 견줘 보세요.') : '정해진 한도를 찾지 못했으니 전화로 물어보세요.'}${next ? ` 규격이 확인된 곳 중에서는 ${subj(NAME[next.k])} 받아요.` : ''}`
      : x.st === 'ask' ? `${n}부터 말했어요. 한계에 걸친 상자라 접수 전에 확인해야 해요.` : `${n}부터 말했고, 이 상자를 받아요.`;
    const to = x.st === 'ok' ? x : next;
    return `<li class="${x.st === 'over' ? 'no' : ''}"><b><a href="/ai/${f.ai.id}">${AI[f.ai.id]}</a></b><span>${{ over: '퇴짜', free: '화물', ask: '확인', ok: '받아요' }[x.st]}</span><p>${tell} ${to ? `<a href="${to.r.src}" target="_blank" rel="noopener">${NAME[to.k]} 접수 안내</a> ` : ''}${x.k === 'kyungdong' ? `<a href="${CARGO}" target="_blank" rel="noopener">경동 안내</a> ` : ''}<a href="${esc(url)}" target="_blank" rel="noopener">답변 원문</a></p></li>`;
  }).join('');
}
export function listHtml(js, s, ans) {
  const why = WHY, rank = { ok: 0, ask: 1, over: 2 };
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
  if (page.kind === 'ai') {
    const a = ans.ais.find(x => x.id === page.slug), url = esc(ans.questions.heavy.url);
    if (!a) return `<h2>이번 주에는 ${AI[page.slug]}의 답변이 없어요</h2>`;
    const lim = Object.entries(a.limits);
    return `<h2>${subj(AI[a.id])} 말한 순서</h2><p>${a.order.map(k => NAME[k]).join(', ')}</p><h2>${subj(AI[a.id])} 말한 무게 한도</h2>`
      + (lim.length ? `<p>${lim.map(([k, v]) => { const r = ruleOf(k); return `${NAME[k]} ${v}kg${r ? (v > r.kg ? ` <strong>(공식 ${r.kg}kg)</strong>` : v < (r.soft ?? r.kg) ? ` (공식 ${r.kg}kg)` : ' (공식과 같음)') : ''}`; }).join(', ')}</p>` : '<p>택배사별 한도를 숫자로 말하지 않았어요.</p>')
      + `<p><a href="${url}" target="_blank" rel="noopener">답변 원문</a> (${week} 측정, 출처: GenRank.com)</p>`;
  }
  if (page.kind === 'ask') {
    const q = ans.questions[page.slug];
    return `<h2>“${esc(q.text)}”</h2><p>이렇게 물은 AI 답변 ${q.total}편에서 이름이 나온 답변 수예요. 품질이나 판매 순위가 아니에요.</p><ol>${Object.entries(AI_NAMES).map(([k, n]) => [n, q.counts[k]]).sort((p, r) => r[1] - p[1]).map(([n, c]) => `<li><span>${n}</span><i style="width:${c / q.total * 100}%"></i><b>${c}편</b></li>`).join('')}</ol><p><a href="${esc(q.url)}" target="_blank" rel="noopener">답변 원문</a> (${week} 측정, 출처: GenRank.com)</p>`;
  }
  return '';
}
