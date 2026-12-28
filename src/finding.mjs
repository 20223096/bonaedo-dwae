// 서버(빌드)와 브라우저가 같은 함수로 문장을 만든다.
export function finding(data) {
  const h = data.questions.heavy, c = data.questions.cheap, e = h.counts.epost, m = h.counts.emart24;
  const title = e === h.total ? '무거운 택배를 물으면 AI는 모두 우체국을 말해요'
    : e === 0 ? '21kg도 받는 우체국, AI는 한 번도 말하지 않았어요'
    : `21kg도 받는 우체국, AI 답변 ${h.total}편 중 ${h.total - e}편에는 없었어요`;
  const body = `“${h.text}”라고 물은 답변 ${h.total}편에서 이름을 셌습니다. 우체국은 ${e}편, CJ는 ${h.counts.cj}편에 나왔습니다. `
    + '여기서 비교한 8곳 가운데 21kg 상자를 받는 곳은 이 둘뿐입니다. '
    + `20kg까지 3,200원인 이마트24는 ${m ? `${m}편에 나왔습니다` : '한 편에도 없었습니다'}. `
    + `“${c.text}”라고 물으면 ${c.total}편 중 ${c.counts.emart24}편이 이마트24를 말합니다.`;
  return { title, body };
}
export function weekText(week) {
  const [y, m, d] = week.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 주`;
}
