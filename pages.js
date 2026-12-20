import { readFileSync } from 'node:fs';

export const show = JSON.parse(readFileSync('show.json', 'utf8'));

const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = text => String(text).replace(/[&<>"]/g, c => escapes[c]);

// 接続文字列は deploy.ps1 が渡す。手元のビルドでは空で、何も計測しない
const connectionString = process.env.APPLICATIONINSIGHTS_CONNECTION_STRING;
const analytics = connectionString ? `<script defer src="https://js.monitor.azure.com/scripts/b/ai.3.gbl.min.js" crossorigin="anonymous"></script>
<script defer src="/analytics.js" data-connection="${esc(connectionString)}"></script>
` : '';

const wave = [26, 60, 44, 16, 46, 42, 16, 20, 24];
const bubble = `<svg class="bubble" viewBox="0 0 264 121" aria-hidden="true">
  <path d="M32 0h200a32 32 0 0 1 32 32v26a32 32 0 0 1-32 32H52L21 121l6-31A32 32 0 0 1 0 58V32A32 32 0 0 1 32 0z"/>
  ${wave.map((h, i) => `<rect x="${31 + i * 22.5}" y="${45 - h / 2}" width="12" height="${h}" rx="6"/>`).join('')}
</svg>`;

const layout = ({ path, title, description, image, body }) => `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="google-site-verification" content="4NpiEjiVy8QRgNHIn29w25FgKxAbBXdvYP27JcfnCBs">
<meta name="theme-color" content="#0c0d10">
<link rel="canonical" href="${show.url}${path}">
<meta property="og:url" content="${show.url}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(show.title)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${show.url}${image ?? '/cover.png'}">
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<link rel="icon" href="/icon.png">
<link rel="alternate" type="application/rss+xml" title="${esc(show.title)}" href="${esc(show.services.find(s => s.name === 'RSS').url)}">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&display=swap">
<link rel="stylesheet" href="/style.css">
${analytics}</head>
<body>
<header>
  <a class="logo" href="/" aria-label="${esc(show.title)}"><b>AI</b>${bubble}<span>ゆるめトーク</span></a>
  <p>${esc(show.tagline)}</p>
  <nav>${tabs(path)}</nav>
</header>
<main>
${body}
</main>
<footer>
  <section><h2>${esc(show.title)}</h2><p>${esc(show.about)}</p><p>${esc(show.disclaimer)}</p></section>
  <section><h2>Subscribe</h2>${services()}</section>
</footer>
</body>
</html>
`;

// 各回のページでは Episodes を選択中にする
const tabs = path => [['/', 'Episodes'], ['/subscribe/', 'Subscribe']].map(([href, name]) =>
  `<a href="${href}"${(href === '/subscribe/') === (path === '/subscribe/') ? ' aria-current="true"' : ''}>${name}</a>`).join('');

const services = () => `<ul class="services">${show.services.map(({ name, url }) =>
  `<li>${url ? `<a href="${esc(url)}">${esc(name)}</a>` : `<span>${esc(name)}（準備中）</span>`}</li>`).join('')}</ul>`;

export const recordedOn = ({ recorded }) => {
  const [year, month, day] = recorded.split('-').map(Number);
  return `${year}年${month}月${day}日収録`;
};

const picture = ({ image }) => image ? `<img class="picture" src="${esc(image)}" alt="" width="1200" height="630">` : '';

const heading = ({ number, title, date, badge }) => {
  const [year, month, day] = date.slice(0, 10).split('-').map(Number);
  return `<time datetime="${date}">${month}/${day}<small>${year}</small></time>${badge ? `<b class="badge">${esc(badge)}</b>` : ''}
  <h1><a href="/${number}/">${number}: ${esc(title)}</a></h1>`;
};

// トップと各回のページで同じものを出す。トップでは詳しい部分をたたんでおく
const article = (episode, { folded }) => `<article class="episode">
  ${heading(episode)}
  ${folded ? `<a href="/${episode.number}/" tabindex="-1">${picture(episode)}</a>` : picture(episode)}
  <audio controls preload="none" src="${esc(episode.audio)}"></audio>
  <p class="info">${recordedOn(episode)} ・ ${episode.duration} ・ <a href="${esc(episode.audio)}">音声ファイル（${Math.round(episode.bytes / 1e6)}MB）</a></p>
  <p class="clap"><button class="claps" data-episode="${episode.number}">👏 拍手 <b></b></button><small aria-live="polite"></small></p>
  <p>${esc(episode.summary)}</p>
  ${folded ? `<details><summary>Show Notes と Chapters</summary>${details(episode)}</details>` : details(episode)}
</article>`;

const details = ({ notes, chapters }) => `
  <h2>Show Notes</h2>
  <ul class="notes">${notes.map(({ text, url }) =>
    `<li>${url ? `<a href="${esc(url)}">${esc(text)}</a>` : esc(text)}</li>`).join('\n')}</ul>
  <h2>Chapters</h2>
  <ol class="chapters">${chapters.map(({ time, title, seconds }) =>
    `<li><button data-seconds="${seconds}"><span>${time}</span>${esc(title)}</button></li>`).join('\n')}</ol>
`;

const scripts = `
<script src="/player.js"></script>
<script src="/claps.js"></script>`;

export const homePage = episodes => layout({
  path: '/',
  title: show.title,
  description: show.tagline,
  body: `<ul class="intro">${show.hosts.map(host => `<li>
  <img src="${esc(host.face)}" alt="" width="320" height="320">
  <div><p><b>${esc(host.name)}</b>${esc(host.role)}</p>
  <strong>${esc(host.catch)}</strong>
  <p>${esc(host.bio)}</p></div>
</li>`).join('')}</ul>
${episodes.map(episode => article(episode, { folded: true })).join('\n')}${scripts}`,
});

export const episodePage = episode => layout({
  path: `/${episode.number}/`,
  title: `${episode.number}: ${episode.title} - ${show.title}`,
  description: episode.summary,
  image: episode.image,
  body: article(episode, { folded: false }) + scripts,
});

export const subscribePage = () => layout({
  path: '/subscribe/',
  title: `Subscribe - ${show.title}`,
  description: `${show.title}を聴けるサービスの一覧`,
  body: `<article class="episode plain">
  <h1>Subscribe</h1>
  <p>ふだん使っているアプリで登録すると、新しい回が自動で届きます。</p>
  ${services()}
</article>`,
});
