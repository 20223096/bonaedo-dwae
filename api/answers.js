import { fetchAnswers, BASE } from '../lib/genrank.mjs';

const HOUR = 3600_000;
let cache = null;

// 6시간 동안 저장해 두고 쓴다. 새 측정 주가 나오면 다음 갱신 때 바뀐다.
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    return res.end();
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    if (!cache || Date.now() - cache.at > 6 * HOUR) {
      cache = { at: Date.now(), data: await fetchAnswers({ key: process.env.GENRANK_API_KEY?.trim(), base: process.env.GENRANK_BASE || BASE }) };
    }
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=21600, stale-while-revalidate=86400');
    res.end(JSON.stringify(cache.data));
  } catch (error) {
    console.error('answers:', error.code ?? error.name);
    res.statusCode = error.code === 'empty' ? 404 : 502;
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60');
    res.end(JSON.stringify({ error: error.code ?? 'unknown' }));
  }
}
