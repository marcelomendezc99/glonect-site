// Date logic for the sample status card. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStatusDates, statusValues, formatShort, formatWeekday, formatDue } from '../assets/js/status-dates.js';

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

test('year boundary skips 1 January', () => {
  const r = computeStatusDates(d(2026, 12, 30), 45); // +2 = Friday 1 January
  assert.deepEqual(r.salida, d(2027, 1, 4)); // Monday
  assert.deepEqual(r.bodega, d(2027, 1, 7));
});

test('never promises a delivery on a fixed public holiday', () => {
  const holidays = new Set(['1/1', '1/5', '16/9', '25/12']);
  for (let i = 0; i < 800; i++) {
    const r = computeStatusDates(new Date(2026, 11, 1 + i), 45);
    for (const k of ['salida', 'bodega', 'vence'])
      assert.ok(!holidays.has(`${r[k].getDate()}/${r[k].getMonth() + 1}`), `${k} on visit day ${i}`);
  }
  // The launch month: a visit on 23 December must not show «entrega el viernes 25».
  assert.deepEqual(computeStatusDates(d(2026, 12, 23), 45).salida, d(2026, 12, 28));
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
  // Non-breaking space: «viernes» and «11» must never end up on different lines.
  assert.equal(formatWeekday(d(2026, 12, 11)), 'viernes\u00a011');
  assert.equal(formatWeekday(d(2026, 12, 16)), 'miércoles\u00a016');
  assert.equal(formatDue(d(2026, 12, 8)), '08/12');
});

test('the card gets one text per date hook', () => {
  assert.deepEqual(statusValues(d(2026, 12, 9), 45), {
    hoy: '9 dic 2026',
    fabrica: '30 oct',
    zarpe: '6 nov',
    arribo: '5 dic',
    aduana: '8 dic',
    bodega: '14 dic',
    'salida-dia': 'viernes\u00a011',
    'bodega-dia': 'lunes\u00a014',
    vence: '21/12',
  });
});
