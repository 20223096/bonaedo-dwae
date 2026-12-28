# 보내도 돼?

상자를 늘리면 그 크기를 받지 않는 택배사가 하나씩 떨어지는 규격 확인 서비스입니다. 줄자로 잰 상자를 접수하기 전에, 받아 주는 곳과 줄여야 할 길이를 알려 줍니다.

## 실행

Node.js 20 이상이 필요합니다. 설치할 패키지는 없습니다.

```bash
read -s "GENRANK_API_KEY?API 키 붙여넣고 엔터: "; export GENRANK_API_KEY   # 맥 기본 터미널(zsh)
npm run update   # GenRank 답변을 읽어 data/answers.json 저장
npm run dev      # http://localhost:3000
npm test
```

키가 없어도 `npm run dev`는 저장된 답변으로 열립니다.

## 쓰는 GenRank.com API

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/questions/results?slugs=…&language=ko` | 택배 질문 2개의 AI 답변에서 택배사 이름이 나온 답변 수 |

- 답변 원문은 저장하거나 다시 배포하지 않고, 센 숫자와 원문 링크만 씁니다. 출처 목록에만 나온 이름은 세지 않습니다.
- `/api/answers`가 응답을 6시간 저장해 두고 쓰며, 새 측정 주가 나오면 숫자와 문장이 함께 바뀝니다.
- 연결이 안 되면 마지막으로 저장한 주의 답변을 보여 주고 그 사실을 화면에 적습니다.
- 키는 서버 환경변수 `GENRANK_API_KEY`에서만 읽습니다.

## 한계

크기와 무게만 비교하므로 실제 접수를 보장하지 않습니다. 택배사 규격은 2026년 12월 27~28일에 확인한 값입니다.

출처: GenRank.com
