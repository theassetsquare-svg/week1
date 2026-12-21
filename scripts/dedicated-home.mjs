// 가게 전용 사이트(dd) — 빌드 맨 끝 단계. 대표님 지시 2026-09-27 「홈화면은 나이트 내용 0 · 건전한 정보」.
//   ① dedicated/home.html(건전 홈 · 정적) → dist/index.html  (prerender 가 만든 옛 홈을 덮는다)
//   ② public/ 의 대표 쪽·통로 쪽 주소만 dist/sitemap.xml 에 더한다(번호 붙은 중복은 제외하고 이미 들어간 것도 뺀다)
//   ③ 번호 붙은 중복 쪽(-2, -3 등)은 canonical 을 대표 쪽으로 돌려 키워드마다 대표 페이지 하나로 모은다
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const HOST = 'https://dd.nolcool.com';
const 쪽들 = readdirSync('public', { withFileTypes: true })
  .filter((e) => e.isDirectory() && /^(busan-asiad-night(-\d+)?|oncheonjang-map-notes)$/.test(e.name) && existsSync(`public/${e.name}/index.html`))
  .map((e) => e.name).sort();
writeFileSync('dist/index.html', readFileSync('dedicated/home.html', 'utf8'));
for (const d of 쪽들) {
  const m = d.match(/^(.*)-\d+$/);
  if (!m) continue;
  const p = `dist/${d}/index.html`;
  if (!existsSync(p)) continue;
  const h = readFileSync(p, 'utf8').replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${HOST}/${m[1]}/$2`);
  writeFileSync(p, h);
}
let sm = readFileSync('dist/sitemap.xml', 'utf8');
sm = sm.replace(/<url>(?:(?!<\/url>).)*-\d+\/<\/loc>(?:(?!<\/url>).)*<\/url>/gs, '');
const 오늘 = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
let 더함 = 0;
for (const d of 쪽들) {
  if (/-\d+$/.test(d)) continue;
  const loc = `${HOST}/${d}/`;
  if (sm.includes(`<loc>${loc}</loc>`)) continue;
  sm = sm.replace('</urlset>', `  <url><loc>${loc}</loc><lastmod>${오늘}</lastmod></url>\n</urlset>`); 더함++;
}
writeFileSync('dist/sitemap.xml', sm);
console.log(`[dedicated-home] 홈 교체 · 사이트맵 +${더함} (쪽 ${쪽들.length})`);
