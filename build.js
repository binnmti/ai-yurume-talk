import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { parseEpisode } from './episode.js';
import { feed } from './feed.js';
import { adminPage, episodePage, forbiddenPage, homePage, notFoundPage, subscribePage } from './pages.js';
import { sitemap } from './sitemap.js';

const episodes = readdirSync('episodes')
  .map(file => parseEpisode(parseInt(file), readFileSync(`episodes/${file}`, 'utf8')))
  .sort((a, b) => b.number - a.number);

rmSync('site', { recursive: true, force: true });
cpSync('public', 'site', { recursive: true });
write('', homePage(episodes));
write('subscribe/', subscribePage());
writeFileSync('site/404.html', notFoundPage());
writeFileSync('site/403.html', forbiddenPage());
write('admin/', adminPage(episodes));
writeFileSync('site/feed.xml', feed(episodes));
writeFileSync('site/sitemap.xml', sitemap(episodes));
episodes.forEach(episode => write(`${episode.number}/`, episodePage(episode)));

function write(path, html) {
  mkdirSync(`site/${path}`, { recursive: true });
  writeFileSync(`site/${path}index.html`, html);
}
