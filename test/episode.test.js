import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseEpisode, toSeconds } from '../episode.js';
import { episodePage, homePage, notFoundPage, subscribePage } from '../pages.js';

const source = `---
title: マイクガード
date: 2026-12-19
recorded: 2026-08-29
duration: 1:14:16
audio: https://example.com/1.m4a
bytes: 72136752
---

概要です。

## Show Notes

- [AIに「初めて」(仮)](https://example.com/a_(b))
- リンクのない項目

## Chapters

- 0:00 はじめ
- 1:01:48 おわり
`;

test('属性と概要を読む', () => {
  const episode = parseEpisode(1, source);
  assert.equal(episode.title, 'マイクガード');
  assert.equal(episode.audio, 'https://example.com/1.m4a');
  assert.equal(episode.bytes, 72136752);
  assert.equal(episode.summary, '概要です。');
});

test('Show Notes はリンクの有無どちらも読む', () => {
  assert.deepEqual(parseEpisode(1, source).notes, [
    { text: 'AIに「初めて」(仮)', url: 'https://example.com/a_(b)' },
    { text: 'リンクのない項目' },
  ]);
});

test('Chapters の時刻を秒にする', () => {
  assert.equal(toSeconds('2:48'), 168);
  assert.deepEqual(parseEpisode(1, source).chapters[1], { time: '1:01:48', title: 'おわり', seconds: 3708 });
});

test('改行が CRLF でも同じ結果になる', () => {
  assert.deepEqual(parseEpisode(1, source.replaceAll('\n', '\r\n')), parseEpisode(1, source));
});

test('本文の記号は HTML として解釈されない', () => {
  const page = episodePage(parseEpisode(1, source.replace('概要です。', '<script>alert(1)</script>')));
  assert.ok(!page.includes('<script>alert'));
});

test('トップでも各回のページと同じ内容が読め、違いは Show Notes が開いているかだけ', () => {
  const episode = parseEpisode(1, source);
  const inner = html => html.match(/<audio.*?<\/article>/s)[0].replace(/ hidden(?=>)| aria-expanded="\w+"/g, '');
  assert.equal(inner(homePage([episode])), inner(episodePage(episode)));
  assert.ok(homePage([episode]).includes('id="notes-1" hidden'));
  assert.ok(!episodePage(episode).includes('id="notes-1" hidden'));
});

test('どのページでも、選択中のタブのほかはヘッダーとフッターが同じ', () => {
  const episode = parseEpisode(1, source);
  const frame = html => html.match(/<header>.*<\/header>|<footer>.*<\/footer>/gs).join('').replace(' aria-current="true"', '');
  const home = frame(homePage([episode]));
  assert.equal(frame(episodePage(episode)), home);
  assert.equal(frame(subscribePage()), home);
  assert.equal(frame(notFoundPage()), home);
});

test('再生バーは、チャプターの変わり目で区切られる', () => {
  const page = episodePage(parseEpisode(1, source));
  assert.deepEqual(page.match(/<i style="[^"]+"/g), ['<i style="left:83.21%"']);
});

test('どの回もチャプターが時刻順で、収録時間に収まる', () => {
  for (const file of readdirSync('episodes')) {
    const { chapters, duration } = parseEpisode(1, readFileSync(`episodes/${file}`, 'utf8'));
    const seconds = chapters.map(chapter => chapter.seconds);
    assert.deepEqual(seconds, seconds.toSorted((a, b) => a - b), file);
    assert.ok(seconds.at(-1) < toSeconds(duration), file);
  }
});
