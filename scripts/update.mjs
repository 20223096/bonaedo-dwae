import { writeFile, readFile } from 'node:fs/promises';
import { fetchAnswers, BASE } from '../lib/genrank.mjs';
const file = new URL('../data/answers.json', import.meta.url);
try {
  const old = JSON.parse(await readFile(file, 'utf8'));
  const now = await fetchAnswers({ key: process.env.GENRANK_API_KEY?.trim(), base: process.env.GENRANK_BASE || BASE, timeout: 30000 });
  // 주가 바뀌면 지난주 순서와 한도만 남겨 '달라진 말'을 만든다
  const previous = old.week === now.week ? old.previous : { week: old.week, ais: old.ais };
  if (previous) now.previous = previous;
  await writeFile(file, JSON.stringify(now, null, 2) + '\n');
  console.log(old.week === now.week ? `${now.week} 주 답변을 다시 저장했습니다.` : `새 측정 주입니다: ${old.week} → ${now.week}`);
  for (const a of now.ais) console.log(a.id, a.order.join(' > '), a.limits);
  console.log(`무거운 택배 답변 ${now.questions.heavy.total}편:`, now.questions.heavy.counts);
} catch (error) {
  console.error(`갱신하지 못했습니다 (${error.code ?? error.name}): ${error.message}\n저장된 파일은 그대로 두었습니다.`);
  process.exitCode = 1;
}
