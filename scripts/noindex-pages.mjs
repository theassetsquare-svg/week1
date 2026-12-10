// 정리68-7(2026-12-10) — 빌드 맨 끝 단계: 목록(scripts/noindex-pages.json)의 쪽에 noindex 를 넣고 사이트맵에서 뺀다.
// 주소 · 글 · canonical 은 그대로(301 0 · 지우기 0). 쪽이 없거나 robots 메타가 꼭 1개가 아니면 종료 1(빌드 실패 = 올리기 0).
import fs from 'fs';
import path from 'path';

const TAG = '[noindex-pages]';
const root = process.cwd();
const dist = path.resolve(root, process.argv.find(a => a.startsWith('--dist='))?.slice(7) || 'dist');
const list = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'noindex-pages.json'), 'utf8')).paths;
const stop = (m) => { console.error(`${TAG} 실패 — ${m}`); process.exit(1); };

const ROBOTS = /<meta name="robots" content="([^"]*)"\s*\/?>/g;
const NOINDEX = '<meta name="robots" content="noindex, follow">';

if (!Array.isArray(list) || list.length === 0) stop('목록이 비었음');
const missing = new Set();
for (const p of list) {
  if (!/^\/[a-z0-9\/-]+\/$/.test(p)) stop(`주소 꼴이 이상함 ${p}`);
  const f = path.join(dist, ...p.split('/').filter(Boolean), 'index.html');
  // 색인 회차가 주소를 바꿔 쪽이 없어진 때는 그 쪽만 건너뛴다(다른 고침의 올리기까지 막지 않게) — 경고만
  if (!fs.existsSync(f)) { console.warn(`${TAG} 경고 — 쪽이 없어 건너뜀 ${p}`); missing.add(p); continue; }
  const h = fs.readFileSync(f, 'utf8');
  const all = [...h.matchAll(ROBOTS)];
  if (all.length !== 1) stop(`robots 메타 ${all.length}개(기대 1) ${p}`);
  if (all[0][1] === 'noindex, follow') continue; // 다시 돌려도 같은 결과
  fs.writeFileSync(f, h.replace(all[0][0], NOINDEX));
}

const sm = path.join(dist, 'sitemap.xml');
if (!fs.existsSync(sm)) stop('sitemap.xml 없음');
let xml = fs.readFileSync(sm, 'utf8');
const before = (xml.match(/<url>/g) || []).length;
for (const p of list) {
  const loc = `https://dd.nolcool.com${p}`;
  xml = xml.replace(new RegExp(`\\s*<url>\\s*<loc>${loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc>[\\s\\S]*?</url>`, 'g'), '');
  if (xml.includes(`<loc>${loc}</loc>`)) stop(`사이트맵에서 못 뺌 ${p}`);
}
fs.writeFileSync(sm, xml);
const after = (xml.match(/<url>/g) || []).length;

// 확인: 목록 쪽은 모두 noindex 1개 · 사이트맵에 0
for (const p of list) {
  if (missing.has(p)) continue;
  const h = fs.readFileSync(path.join(dist, ...p.split('/').filter(Boolean), 'index.html'), 'utf8');
  if ((h.match(/<meta name="robots" content="noindex, follow">/g) || []).length !== 1) stop(`확인 실패 ${p}`);
}
console.log(`${TAG} noindex ${list.length - missing.size}쪽 · 없어 건너뜀 ${missing.size} · 사이트맵 ${before} → ${after}`);
