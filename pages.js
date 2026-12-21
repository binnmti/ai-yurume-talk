import { readFileSync } from 'node:fs';
import { toSeconds } from './episode.js';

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
<meta property="og:image" content="${show.url}${image ?? '/images/share.png'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.png">
<link rel="alternate" type="application/rss+xml" title="${esc(show.title)}" href="${esc(show.services.find(s => s.name === 'RSS').url)}">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&display=swap">
<link rel="stylesheet" href="/style.css">
${analytics}</head>
<body>
<header>
  <a class="logo" href="/" aria-label="${esc(show.title)}"><b>AI</b>${bubble}<span>ゆるめトーク</span></a>
  <p>${esc(show.tagline)}<small>${esc(show.about)}</small></p>
  <nav>${tabs(path)}</nav>
</header>
<main>
${body}
</main>
<footer>
  <section><h2>Subscribe</h2>${services()}</section>
  <p>${esc(show.disclaimer)}</p>
</footer>
</body>
</html>
`;

// 各回のページでは Episodes を選択中にする
const tabs = path => [['/', 'Episodes'], ['/subscribe/', 'Subscribe']].map(([href, name]) =>
  `<a href="${href}"${(href === '/subscribe/') === (path === '/subscribe/') ? ' aria-current="true"' : ''}>${name}</a>`).join('');

const services = () => `<ul class="services">${show.services.map(({ name, url }) =>
  `<li>${url ? `<a href="${esc(url)}">${esc(name)}</a>` : `<span>${esc(name)}（準備中）</span>`}</li>`).join('')}</ul>`;

// 収録方法（通話録音・別録り）があれば添える
export const recordedOn = ({ recorded, recording }) => {
  const [year, month, day] = recorded.split('-').map(Number);
  return `${year}年${month}月${day}日収録${recording ? `（${esc(recording)}）` : ''}`;
};

const picture = ({ image }) => image ? `<img class="picture" src="${esc(image)}" alt="" width="1200" height="630">` : '';

const heading = ({ number, title, date, badge }) => {
  const [year, month, day] = date.slice(0, 10).split('-').map(Number);
  return `<time datetime="${date}">${month}/${day}<small>${year}</small></time>${badge ? `<b class="badge">${esc(badge)}</b>` : ''}
  <h1><a href="/${number}/">${number}: ${esc(title)}</a></h1>`;
};

const skip = (seconds, label, arrow) => `<button data-skip="${seconds}" aria-label="${label}"><svg viewBox="0 0 24 24">${arrow}<text x="12" y="16">${Math.abs(seconds)}</text></svg></button>`;

// バーの切れ目はチャプターの変わり目。動かすのは player.js で、それまではブラウザの再生バーが出る
const player = ({ duration, chapters }) => {
  const total = toSeconds(duration);
  return `<div class="player" hidden>
    <button class="play" aria-label="再生"><svg viewBox="0 0 24 24"><path class="start" d="M8 5v14l11-7z"/><path class="stop" d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg></button>
    ${skip(-15, '15秒戻る', '<path class="arc" d="M12 5a8 8 0 1 1-8 8"/><path d="M12 1v8L7 5z"/>')}
    ${skip(30, '30秒進む', '<path class="arc" d="M12 5a8 8 0 1 0 8 8"/><path d="M12 1v8l5-4z"/>')}
    <div class="position">
      <span class="now"></span><span class="clock"><span class="elapsed"><time>0:00</time> / </span>${duration}</span>
      <div class="seek">${chapters.slice(1).map(({ seconds }) => `<i style="left:${(seconds / total * 100).toFixed(2)}%"></i>`).join('')}<input type="range" min="0" max="${total}" step="1" value="0" aria-label="再生位置"><span class="hint" aria-hidden="true" hidden></span></div>
    </div>
    <button class="mute" aria-label="消音" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9z"/><path class="arc on" d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/><path class="arc off" d="m16 9 6 6m0-6-6 6"/></svg></button>
    <select class="speed" aria-label="再生速度">${[0.8, 1, 1.2, 1.5, 1.8, 2].map(rate => `<option value="${rate}"${rate === 1 ? ' selected' : ''}>${rate}x</option>`).join('')}</select>
  </div>`;
};

// トップと各回のページで同じものを出す。各回のページでは Show Notes を開いておく
const article = (episode, { open }) => `<article class="episode">
  ${heading(episode)}
  ${open ? picture(episode) : `<a href="/${episode.number}/" tabindex="-1">${picture(episode)}</a>`}
  <p class="summary">${esc(episode.summary)}</p>
  <div class="listen">
    <audio controls preload="none" src="${esc(episode.audio)}"></audio>
    ${player(episode)}
    <div class="more">
      <div class="tabs">${tab(`notes-${episode.number}`, 'Show Notes', episode.notes, open)}${tab(`chapters-${episode.number}`, 'Chapters', episode.chapters, false)}</div>
      <p class="info"><span>${recordedOn(episode)}</span><a href="${esc(episode.audio)}">音声ファイル（${Math.round(episode.bytes / 1e6)}MB）</a></p>
    </div>
    <ul class="notes" id="notes-${episode.number}"${open ? '' : ' hidden'}>${episode.notes.map(({ text, url }) =>
      `<li>${url ? `<a href="${esc(url)}">${esc(text)}</a>` : esc(text)}</li>`).join('\n')}</ul>
    <ol class="chapters" id="chapters-${episode.number}" hidden>${episode.chapters.map(({ time, title, seconds }) =>
      `<li><button data-seconds="${seconds}"><span>${time}</span>${esc(title)}</button></li>`).join('\n')}</ol>
  </div>
  <div class="clap"><button class="claps" data-episode="${episode.number}"><span role="img" aria-label="拍手">👏</span><b></b></button><small aria-live="polite"></small></div>
</article>`;

const tab = (id, name, items, open) => `<button aria-expanded="${open}" aria-controls="${id}">${name}<small>${items.length}</small></button>`;

const scripts = `
<script src="/player.js"></script>
<script src="/tabs.js"></script>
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
${episodes.map(episode => article(episode, { open: false })).join('\n')}${scripts}`,
});

export const episodePage = episode => layout({
  path: `/${episode.number}/`,
  title: `${episode.number}: ${episode.title} - ${show.title}`,
  description: episode.summary,
  image: episode.image,
  body: article(episode, { open: true }) + scripts,
});

export const notFoundPage = () => layout({
  path: '/404.html',
  title: `ページが見つかりません - ${show.title}`,
  description: show.tagline,
  body: `<article class="episode plain">
  <h1>ページが見つかりません</h1>
  <p><a href="/">Episodes に戻る</a></p>
</article>`,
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
