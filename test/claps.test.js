import test from 'node:test';
import assert from 'node:assert/strict';
import { isValid, totals } from '../api/claps.js';

const visitor = '3f2b8c1e-5a4d-4e6f-9a7b-1c2d3e4f5a6b';

test('拍手は1人1回につき10まで', () => {
  assert.ok(isValid('1', visitor, 1));
  assert.ok(isValid('1', visitor, 10));
  for (const count of [0, 11, -1, 1.5, '5', undefined]) assert.ok(!isValid('1', visitor, count), String(count));
});

test('回の番号と端末の印は決まった形だけ受け取る', () => {
  for (const episode of ['0', '01', 'a', '1/2', '10000']) assert.ok(!isValid(episode, visitor, 1), episode);
  assert.ok(!isValid('1', 'me', 1));
});

test('回ごとに合計する', () => {
  assert.deepEqual(totals([
    { partitionKey: '1', count: 10 },
    { partitionKey: '2', count: 3 },
    { partitionKey: '1', count: 4 },
  ]), { 1: 14, 2: 3 });
  assert.deepEqual(totals([]), {});
});
