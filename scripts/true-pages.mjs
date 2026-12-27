// 빌드 맨 끝 단계(2026-12-27) — 확인된 사실로 새로 쓴 본문(scripts/true-pages.json)을 dist 쪽에 넣는다.
//   지어낸 손님 수 · 후기 · 투표 · 할인 · 걸리는 시간이 든 옛 틀의 <main> 안을 바꾸고, JSON-LD 문답을 보이는 문답과 같게 맞춘다.
//   주소 · canonical · robots · 담당 연락처 칸(첫 화면) · 관계 알림 문단은 그대로 둔다. 찾을 자리가 하나라도 없으면 종료 1(빌드 실패 = 올리기 0).
import fs from 'node:fs';
import path from 'node:path';

const TAG = '[true-pages]';
const root = process.cwd();
const dist = path.resolve(root, process.argv.find((a) => a.startsWith('--dist='))?.slice(7) || 'dist');
const data = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'true-pages.json'), 'utf8'));
const MARK = '<!-- true-pages -->';
const bad = [];
const outs = [];
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const text = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const count = (h, re) => (h.match(re) || []).length;

function cutBox(h, re) { // 여는 태그부터 짝이 맞는 닫는 태그까지 뺀다
  const m = h.match(re);
  if (!m) return h;
  const tr = /<(\/?)div\b[^>]*>/g; tr.lastIndex = m.index;
  let depth = 0, t;
  while ((t = tr.exec(h))) { depth += t[1] ? -1 : 1; if (depth === 0) return h.slice(0, m.index) + h.slice(t.index + t[0].length); }
  return h;
}
const BOXES = [/<div class="var-reward"[^>]*id="varReward"[^>]*>/, /<div class="slide-up-banner"[^>]*id="slideUpBanner"[^>]*>/, /<div class="scroll-banner"[^>]*id="scrollBanner"[^>]*>/];

for (const [p, o] of Object.entries(data)) {
  const f = path.join(dist, ...p.split('/').filter(Boolean), 'index.html');
  const no = (m) => bad.push(`${p} ${m}`);
  if (!fs.existsSync(f)) { no('쪽이 없음'); continue; }
  let h = fs.readFileSync(f, 'utf8');
  if (h.includes(MARK)) continue;
  const one = (label, re, to) => { const n = count(h, new RegExp(re.source, 'g')); if (n !== 1) { no(`${label} ${n}개(기대 1)`); return; } h = h.replace(re, () => to); };
  if (count(h, /<main\b/g) !== 1 || count(h, /<\/main>/g) !== 1) { no('main 이 하나가 아님'); continue; }
  const s = h.indexOf('>', h.indexOf('<main')) + 1;
  const e = h.indexOf('</main>');
  const inner = h.slice(s, e);
  const notices = inner.match(/<p class="ad-notice"[^>]*>[\s\S]*?<\/p>/g) || [];
  if (o.adv && notices.length !== 1) no(`관계 알림 문단 ${notices.length}개(기대 1)`);
  if (!o.adv && notices.length) no('알림 문단이 있는 쪽인데 자료에 표시가 없음');
  let head = '';
  if (o.keep) {
    const k = inner.indexOf('</section>');
    if (k < 0 || !inner.slice(0, k).includes('<h1')) { no('첫 화면 칸을 못 찾음'); continue; }
    head = inner.slice(0, k + '</section>'.length);
    if (o.nonick) head = head.replace(/<p class="vh-nick"[^>]*>담당:[^<]*<\/p>/, '');
    if (o.h1) head = head.replace(/(<h1\b[^>]*>)[^<]*(<\/h1>)/, (_, a, b) => a + text(o.h1) + b);
  }
  h = h.slice(0, s) + head + o.body + notices.join('') + h.slice(e);
  if (count(h, /<h1\b/g) !== 1) no('h1 이 하나가 아님');
  if (o.title) {
    one('제목', /<title>[^<]*<\/title>/, `<title>${text(o.title)}</title>`);
    one('og 제목', /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${attr(o.title)}">`);
    one('twitter 제목', /<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${attr(o.title)}">`);
  }
  if (o.desc) {
    one('설명', /<meta name="description" content="[^"]*">/, `<meta name="description" content="${attr(o.desc)}">`);
    one('og 설명', /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${attr(o.desc)}">`);
    one('twitter 설명', /<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${attr(o.desc)}">`);
  }
  // 구조 데이터
  const lds = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (lds.length !== 1) no(`JSON-LD 덩이 ${lds.length}개(기대 1)`);
  else {
    let d = JSON.parse(lds[0][1]);
    if (!Array.isArray(d)) { no('JSON-LD 가 목록이 아님'); d = [d]; }
    d = d.filter((n) => !(n['@type'] === 'ItemList' && (n.itemListElement || []).some((x) => x.item && x.item['@type'] === 'Event')));
    const faq = (o.faq || []).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }));
    const old = d.find((n) => n['@type'] === 'FAQPage');
    if (old && faq.length) old.mainEntity = faq;
    else if (old) d = d.filter((n) => n !== old);
    else if (faq.length) d.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq });
    if (o.keep) {
      const biz = d.find((n) => n['@type'] === 'NightClub' || n['@type'] === 'LocalBusiness');
      if (!biz) no('JSON-LD 가게 칸 없음');
      else {
        for (const k of ['keywords', 'aggregateRating', 'review', 'priceRange', 'openingHours']) delete biz[k];
        biz.description = (h.match(/<meta name="description" content="([^"]*)"/) || ['', ''])[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
        biz.address = o.addr;
        if (o.hours) biz.openingHoursSpecification = o.hours;
      }
    }
    h = h.slice(0, lds[0].index) + `<script type="application/ld+json">${JSON.stringify(d).replace(/<\//g, '<\\/')}</script>` + h.slice(lds[0].index + lds[0][0].length);
  }
  h = h.replace('</body>', `${MARK}</body>`);
  outs.push([f, h]);
}

// 모든 쪽 — 떠오르는 칸을 뺀다(연락처 단계 스크립트가 찾는 자리라 틀에는 빈 칸으로 남아 있다)
const done = new Map(outs);
(function walk(d) {
  for (const n of fs.readdirSync(d)) {
    const f = path.join(d, n);
    if (fs.statSync(f).isDirectory()) walk(f);
    else if (n.endsWith('.html')) {
      const h0 = done.get(f) ?? fs.readFileSync(f, 'utf8');
      let h = h0;
      for (const re of BOXES) h = cutBox(h, re);
      if (h !== h0) done.set(f, h);
    }
  }
})(dist);

// 링크 확인 — 새 본문의 안쪽 링크는 모두 있는 쪽이고 세 개 이상(qa_funnel 은 본문을 바꾸기 앞에 돌아서 여기서 한 번 더 본다)
for (const [f, h] of outs) {
  const L = new Set([...h.slice(h.indexOf('<main'), h.indexOf('</main>')).matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]));
  for (const u of L) if (!fs.existsSync(path.join(dist, u, u.endsWith('/') ? 'index.html' : ''))) bad.push(`${path.relative(dist, f)} 없는 쪽으로 가는 링크 ${u}`);
  if (L.size < 3) bad.push(`${path.relative(dist, f)} 안쪽 링크 ${L.size}개(3개 이상이어야 함)`);
}

// 마지막 확인 — 지어낸 글이 보이는 글자에 남으면 멈춘다
const GONE = [/오늘 [\d,]+명/, /N번째|\d+번째 손님/, /실시간 (?:순위|예약)/, /지금 \d+명/, /(?:도보|차량) 약 \d+분/, /현장 리뷰|체험 후기/, /웰컴 드링크/, /30% 할인/, /[김이박최정한윤장]\*\*/];
//   (부산물나이트 두 쪽은 담당이 따로 맡은 쪽이라 이 단계가 본문을 새로 쓰지 않는다 → 이 확인도 새로 쓴 쪽과 공통 틀에만 건다)
const HANDS_OFF = new Set(['busan-mul', 'busan-yeonsan-mul'].map((x) => path.join(dist, 'venue', x, 'index.html')));
for (const [f, h] of done) {
  if (HANDS_OFF.has(f)) continue;
  const v = h.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
  for (const re of GONE) { const m = v.match(re); if (m) bad.push(`${path.relative(dist, f)} 지어낸 글 「${m[0]}」 남음`); }
}
if (bad.length) { console.error(`${TAG} 실패 —\n  ${bad.slice(0, 40).join('\n  ')}`); process.exit(1); }
for (const [f, h] of done) fs.writeFileSync(f, h);
console.log(`${TAG} 새 본문 ${outs.length}쪽 · 손본 쪽 ${done.size}`);
