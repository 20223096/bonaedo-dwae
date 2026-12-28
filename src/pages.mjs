import { RULES, ITEMS, AI, topic } from './rules.mjs';
const HOME = { l: 101, a: 25, b: 20, w: 8, book: false };
const box = ({ l, a, b, w, book }) => ({ l, a, b, w, book: !!book });
export const pages = data => [
  { kind: 'home', slug: '', path: '/', og: 'home', box: HOME, h1: '보내도 돼?',
    title: '보내도 돼? AI가 권한 택배사가 내 상자를 받아 주는지 확인',
    desc: 'AI 6개에게 무거운 택배를 물은 답변대로 내 상자를 보내면 어디서 퇴짜를 맞는지, 공식 접수 규격과 맞춰 봅니다. 상자를 끌어 크기를 바꿔 보세요.' },
  ...ITEMS.map(x => ({ kind: 'item', slug: x.slug, path: `/item/${x.slug}`, og: `item-${x.slug}`, box: box(x), h1: `${x.n}, 택배로 보내도 돼?`, nav: x.n,
    title: `${x.n} 택배로 보내기, 받아 주는 곳 확인 | 보내도 돼?`,
    desc: `${x.n} 예시 크기 ${x.l}×${x.a}×${x.b}cm, ${x.w}kg으로 택배사 8곳의 접수 규격을 비교합니다. 내 상자 크기로 바꿔 볼 수 있어요.` })),
  ...RULES.map(r => ({ kind: 'carrier', slug: r.slug, path: `/carrier/${r.slug}`, og: `carrier-${r.slug}`, box: r.sum <= 100 ? { l: 30, a: 20, b: 15, w: 3, book: false } : HOME, h1: `${r.full}, 어디까지 받아 줄까?`, nav: r.full,
    title: `${r.full} 크기와 무게 제한 | 보내도 돼?`,
    desc: `${r.full}는 무게 ${r.kg}kg${r.soft ? `(${r.soft}kg을 넘으면 확인 필요)` : ''}, 세 변 합 ${r.sum}cm${r.side ? `, 가장 긴 변 ${r.side}cm` : ''}까지 받습니다. 내 상자가 들어가는지, 몇 cm를 줄여야 하는지 확인하세요.` })),
  ...Object.keys(AI).map(k => ({ kind: 'ai', slug: k, path: `/ai/${k}`, og: `ai-${k}`, box: { l: 50, a: 40, b: 30, w: 28, book: false }, h1: `${AI[k]} 말대로 보내도 돼?`, nav: AI[k],
    title: `${AI[k]} 말대로 택배를 보내면? 말한 택배사와 무게 한도 확인 | 보내도 돼?`,
    desc: `${AI[k]}${topic(AI[k])} 무거운 택배를 물었을 때 어느 택배사부터 말했는지, 말한 무게 한도가 공식 안내와 같은지 확인합니다.` })),
  ...Object.entries(data.questions).map(([k, q]) => ({ kind: 'ask', slug: k, path: `/ask/${k}`, og: `ask-${k}`, box: k === 'heavy' ? { l: 50, a: 40, b: 30, w: 21, book: false } : HOME, h1: q.text, nav: q.text,
    title: `“${q.text}” AI 답변에 나온 택배사 | 보내도 돼?`,
    desc: `“${q.text}”라고 물은 AI 답변에서 어떤 택배사 이름이 몇 번 나왔는지 세고, 실제 접수 규격과 나란히 보여 줍니다.` })),
];
