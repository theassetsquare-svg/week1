// 가게 전용 사이트(dd) — 빌드 맨 끝 단계. 대표님 지시 2026-09-27 「홈화면은 나이트 내용 0 · 건전한 정보」.
//   ① dedicated/home.html(건전 홈 · 정적) → dist/index.html
//   ② 키워드마다 대표 페이지 하나만 dist/sitemap.xml 에 남긴다(번호 붙은 중복은 제외)
//   ③ 중복 쪽 canonical 은 대표 쪽으로 돌린다. 대표 주소가 없으면 존재하는 가장 낮은 번호 쪽이 대표다(404 로 돌리지 않는다)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const HOST = 'https://dd.nolcool.com';
const 쪽들 = readdirSync('public', { withFileTypes: true })
  .filter((e) => e.isDirectory() && /^(busan-asiad-night(-\d+)?|oncheonjang-map-notes)$/.test(e.name) && existsSync(`public/${e.name}/index.html`))
  .map((e) => e.name).sort();
const 번호 = (d) => { const m = d.match(/-(\d+)$/); return m ? +m[1] : 0; };
const 바탕 = (d) => d.replace(/-\d+$/, '');
const 대표 = {};
for (const d of 쪽들) { const b = 바탕(d); if (!대표[b] || 번호(d) < 번호(대표[b])) 대표[b] = d; }
const 대표들 = new Set(Object.values(대표));
writeFileSync('dist/index.html', readFileSync('dedicated/home.html', 'utf8'));
for (const d of 쪽들) {
  if (대표들.has(d)) continue;
  const p = `dist/${d}/index.html`;
  if (!existsSync(p)) continue;
  const h = readFileSync(p, 'utf8').replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${HOST}/${대표[바탕(d)]}/$2`);
  writeFileSync(p, h);
}
let sm = readFileSync('dist/sitemap.xml', 'utf8');
sm = sm.replace(/<url>(?:(?!<\/url>).)*-\d+\/<\/loc>(?:(?!<\/url>).)*<\/url>/gs, '');
const 오늘 = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
let 더함 = 0;
for (const d of 대표들) {
  const loc = `${HOST}/${d}/`;
  if (sm.includes(`<loc>${loc}</loc>`)) continue;
  sm = sm.replace('</urlset>', `  <url><loc>${loc}</loc><lastmod>${오늘}</lastmod></url>\n</urlset>`); 더함++;
}
writeFileSync('dist/sitemap.xml', sm);
console.log(`[dedicated-home] 홈 교체 · 사이트맵 +${더함} (쪽 ${쪽들.length} · 대표 ${[...대표들].join(',')})`);
