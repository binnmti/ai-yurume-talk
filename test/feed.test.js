import test from 'node:test';
import assert from 'node:assert/strict';
import { feed } from '../feed.js';

const episode = {
  number: 2, title: 'A & B', date: '2026-12-19T10:04:04+09:00', recorded: '2026-08-29', duration: '1:14:16',
  audio: 'https://example.com/2.m4a', bytes: 100, summary: '1 < 2',
  notes: [{ text: 'リンク', url: 'https://example.com/?a=1&b=2' }, { text: 'リンクなし' }],
  chapters: [{ time: '0:00', title: 'はじめ' }],
};

test('公開日時は RSS の書式で世界標準時にする', () => {
  assert.match(feed([episode]), /<pubDate>Sat, 19 Dec 2026 01:04:04 GMT<\/pubDate>/);
});

test('説明文は収録日から始まる', () => {
  assert.ok(feed([episode]).includes('<description>&lt;p&gt;2026年8月29日収録&lt;/p&gt;'));
});

test('収録方法があれば収録日に添える', () => {
  assert.ok(feed([{ ...episode, recording: '通話録音' }]).includes('&lt;p&gt;2026年8月29日収録（通話録音）&lt;/p&gt;'));
});

test('guid は指定があればそのまま、なければページの URL', () => {
  assert.match(feed([{ ...episode, guid: 'abc' }]), /<guid isPermaLink="false">abc<\/guid>/);
  assert.match(feed([episode]), /<guid isPermaLink="false">https:\/\/\S+\/2\/<\/guid>/);
});

test('タイトルは1回、HTML の説明文は2回エスケープされる', () => {
  const xml = feed([episode]);
  assert.ok(xml.includes('<title>2: A &amp; B</title>'));
  assert.ok(xml.includes('&lt;p&gt;1 &amp;lt; 2&lt;/p&gt;'));
  assert.ok(xml.includes('a=1&amp;amp;b=2'));
});

test('配信サービスの所有確認に使うメールアドレスが入る', () => {
  assert.match(feed([episode]), /<itunes:owner>.*<itunes:email>\S+@\S+<\/itunes:email><\/itunes:owner>/);
});

test('Spotify から移すとき、Apple に新しい RSS の場所を伝える', () => {
  assert.match(feed([episode]), /<itunes:new-feed-url>https:\/\/\S+\/feed\.xml<\/itunes:new-feed-url>/);
});
