import fs from 'fs';
import path from 'path';

const SITE_URL = 'https://dd.nolcool.com';
const distDir = path.join(process.cwd(), 'dist');

function findHtmlFiles(dir, base = '') {
  const urls = [];
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      const relPath = base ? `${base}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        urls.push(...findHtmlFiles(fullPath, relPath));
      } else if (entry.name === 'index.html') {
        const urlPath = base === '' ? '/' : `/${base}/`;
        urls.push(urlPath);
      }
    }
  } catch (e) {}
  return urls;
}

const urls = findHtmlFiles(distDir);
const today = '2026-12-27'; // 글을 마지막으로 고친 날. 올릴 때마다 오늘로 적지 않는다(구글 사이트맵 안내). 글을 고치면 이 날짜도 고친다

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(u => `  <url>
    <loc>${SITE_URL}${u}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u === '/' ? 'daily' : 'weekly'}</changefreq>
    <priority>${u === '/' ? '1.0' : u.includes('/venue/') ? '0.8' : '0.6'}</priority>${u.startsWith('/venue/') && !['busan-hoppa-star','busan-hoppa-aura','busan-hoppa-ggantappiya','busan-hoppa-menz','geondae-hoppa-w','jangandong-hoppa-cube','gwangju-cheomdan-empa','haeundae-goguryeo','ilsan-myeongwolgwan','ilsan-room','ulsan-champion'].includes(u.split('/')[2]) ? `<image:image><image:loc>${SITE_URL}/og/${u.split('/')[2]}.png</image:loc></image:image>` : ''}
  </url>`).join('\n')}
</urlset>`;

fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml);
console.log(`Sitemap: ${urls.length} URLs`);
