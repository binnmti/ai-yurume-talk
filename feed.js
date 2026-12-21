import { esc, recordedOn, show } from './pages.js';

export const feed = episodes => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(show.title)}</title>
<link>${show.url}/</link>
<atom:link href="${show.url}/feed.xml" rel="self" type="application/rss+xml"/>
<language>ja</language>
<description>${esc(`${show.tagline}です。\n\n${show.hosts.map(host => `${host.name}（${host.role}）: ${host.catch}。${host.bio}`).join('\n')}\n\n${show.about}\n\n※${show.disclaimer}`)}</description>
<itunes:author>${esc(show.author)}</itunes:author>
<itunes:owner><itunes:name>${esc(show.author)}</itunes:name><itunes:email>${esc(show.email)}</itunes:email></itunes:owner>
<itunes:image href="${show.url}/cover-v2.png"/>
<itunes:category text="Technology"/>
<itunes:explicit>false</itunes:explicit>
<itunes:type>episodic</itunes:type>
<itunes:new-feed-url>${show.url}/feed.xml</itunes:new-feed-url>
${episodes.map(item).join('\n')}
</channel>
</rss>
`;

const item = episode => {
  const link = `${show.url}/${episode.number}/`;
  return `<item>
<title>${episode.number}: ${esc(episode.title)}</title>
<link>${link}</link>
<guid isPermaLink="false">${esc(episode.guid ?? link)}</guid>
<pubDate>${new Date(episode.date).toUTCString()}</pubDate>
<description>${esc(notes(episode))}</description>
<enclosure url="${esc(episode.audio)}" length="${episode.bytes}" type="audio/x-m4a"/>
<itunes:duration>${episode.duration}</itunes:duration>
<itunes:episode>${episode.number}</itunes:episode>
<itunes:explicit>false</itunes:explicit>
</item>`;
};

// アプリに出る説明文。HTMLで書き、feed ではエスケープして入れる
const notes = ({ recorded, recording, summary, notes, chapters }) => [
  `<p>${recordedOn({ recorded, recording })}</p>`,
  `<p>${esc(summary)}</p>`,
  '<p>Show Notes</p>',
  `<ul>${notes.map(({ text, url }) => `<li>${url ? `<a href="${esc(url)}">${esc(text)}</a>` : esc(text)}</li>`).join('')}</ul>`,
  '<p>Chapters</p>',
  `<p>${chapters.map(({ time, title }) => `${time} ${esc(title)}`).join('<br>')}</p>`,
].join('\n');
