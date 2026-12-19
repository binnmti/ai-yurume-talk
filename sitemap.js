import { show } from './pages.js';

export const sitemap = episodes => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/subscribe/', ...episodes.map(({ number }) => `/${number}/`)].map(path => `<url><loc>${show.url}${path}</loc></url>`).join('\n')}
</urlset>
`;
