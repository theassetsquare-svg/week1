import type { APIRoute } from 'astro';
import { venues, SITE_URL, SITE_NAME, SLOGAN } from '../data/venues';
import { TITLE_OVERRIDES } from '../data/title-overrides';

export const GET: APIRoute = () => {
  const items = venues.filter(v => TITLE_OVERRIDES[v.slug]).slice(0, 20).map(v => `
    <item>
      <title>${escapeXml(TITLE_OVERRIDES[v.slug].t)}</title>
      <link>${SITE_URL}/venue/${v.slug}/</link>
      <description>${escapeXml(TITLE_OVERRIDES[v.slug].d)}</description>
      <guid>${SITE_URL}/venue/${v.slug}/</guid>
    </item>`).join('');

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${SITE_NAME}</title>
    <link>${SITE_URL}</link>
    <description>${SLOGAN}</description>
    <language>ko</language>
    ${items}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: { 'Content-Type': 'application/xml' }
  });
};

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
