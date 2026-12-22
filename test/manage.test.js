import test from 'node:test';
import assert from 'node:assert/strict';
import { isAdmin, summarize } from '../api/manage.js';

const principal = roles => Buffer.from(JSON.stringify({ identityProvider: 'github', userDetails: 'someone', userRoles: roles })).toString('base64');

test('管理画面の数字は admin の役割がある人だけが読める', () => {
  assert.ok(isAdmin(principal(['anonymous', 'authenticated', 'admin'])));
  assert.ok(!isAdmin(principal(['anonymous', 'authenticated'])));
  for (const header of [null, undefined, '', 'admin', Buffer.from('{"userRoles":"admin"}').toString('base64')]) assert.ok(!isAdmin(header), String(header));
});

test('回ごと・日ごと・ページごとにまとめる', () => {
  const { episodes, daily, pages } = summarize({
    downloads: [['2026-12-21', 1, 3], ['2026-12-22', 1, 2], ['2026-12-22', 2, 1]],
    views: [['2026-12-21', '/', 10], ['2026-12-22', '/1/', 4], ['2026-12-22', '/', 5]],
    listens: [['2026-12-22', 1, 0, 6], ['2026-12-22', 1, 25, 3], ['2026-12-22', 1, 100, 1], ['2026-12-22', 1, 33, 9]],
    claps: [{ partitionKey: '1', count: 10 }, { partitionKey: '1', count: 2 }],
  });
  assert.deepEqual(episodes, [
    { episode: 2, downloads: 1, views: 0, listens: { 0: 0, 25: 0, 50: 0, 75: 0, 100: 0 }, claps: 0, clappers: 0 },
    { episode: 1, downloads: 5, views: 4, listens: { 0: 6, 25: 3, 50: 0, 75: 0, 100: 1 }, claps: 12, clappers: 2 },
  ]);
  assert.deepEqual(daily, [
    { day: '2026-12-22', downloads: 3, views: 9, plays: 6 },
    { day: '2026-12-21', downloads: 3, views: 10, plays: 0 },
  ]);
  assert.deepEqual(pages, [{ path: '/', views: 15 }, { path: '/1/', views: 4 }]);
});
