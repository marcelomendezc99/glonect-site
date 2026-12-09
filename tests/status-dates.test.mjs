// Date logic for the sample status card. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStatusDates, formatShort, formatWeekday, formatDue } from '../assets/js/status-dates.js';

const d = (y, m, day) => new Date(y, m - 1, day);

test('midweek', () => {
  const r = computeStatusDates(d(2026, 12, 9), 45); // Wednesday
  assert.deepEqual(r.aduana, d(2026, 12, 8));
  assert.deepEqual(r.salida, d(2026, 12, 11)); // Friday
  assert.deepEqual(r.bodega, d(2026, 12, 14)); // Monday
  assert.deepEqual(r.vence, d(2026, 12, 21));
  assert.deepEqual(r.fabrica, d(2026, 10, 30));
  assert.deepEqual(r.zarpe, d(2026, 11, 6));
  assert.deepEqual(r.arribo, d(2026, 12, 5));
});

test('weekend roll-forward', () => {
  const r = computeStatusDates(d(2026, 12, 10), 45); // Thursday: +2 = Saturday
  assert.deepEqual(r.salida, d(2026, 12, 14)); // Monday
  assert.deepEqual(r.bodega, d(2026, 12, 17));
  assert.equal(r.vence.getDay() % 6 !== 0, true);
});

test('year boundary', () => {
  const r = computeStatusDates(d(2026, 12, 30), 45);
  assert.deepEqual(r.salida, d(2027, 1, 1));
  assert.deepEqual(r.bodega, d(2027, 1, 4));
});

test('order always holds', () => {
  for (let i = 0; i < 400; i++) {
    const r = computeStatusDates(new Date(2026, 0, 1 + i), 45);
    assert.ok(
      r.fabrica < r.zarpe && r.zarpe < r.arribo && r.arribo < r.aduana &&
      r.aduana < r.salida && r.salida < r.bodega && r.bodega < r.vence, `day ${i}`);
    for (const k of ['salida', 'bodega', 'vence']) assert.ok(r[k].getDay() !== 0 && r[k].getDay() !== 6, `${k} day ${i}`);
  }
});

test('short door-to-door still ordered', () => {
  const r = computeStatusDates(d(2026, 12, 9), 12);
  assert.deepEqual(r.fabrica, d(2026, 12, 2));
  assert.deepEqual(r.zarpe, d(2026, 12, 4)); // clamped to arribo − 1
  assert.deepEqual(r.arribo, d(2026, 12, 5));
});

test('a time of day on "today" does not shift the dates', () => {
  const r = computeStatusDates(new Date(2026, 11, 9, 23, 59), 45);
  assert.deepEqual(r.aduana, d(2026, 12, 8));
  assert.deepEqual(r.bodega, d(2026, 12, 14));
});

test('unusable door-to-door falls back to 45 days', () => {
  for (const bad of [NaN, undefined, 0, -3])
    assert.deepEqual(computeStatusDates(d(2026, 12, 9), bad), computeStatusDates(d(2026, 12, 9), 45), String(bad));
});

test('formats', () => {
  assert.equal(formatShort(d(2026, 11, 12)), '12 nov');
  assert.equal(formatWeekday(d(2026, 12, 11)), 'viernes 11');
  assert.equal(formatWeekday(d(2026, 12, 16)), 'miércoles 16');
  assert.equal(formatDue(d(2026, 12, 8)), '08/12');
});
