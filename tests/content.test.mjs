// Guards the page's content rules. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(root + p, 'utf8');

// Numeric character references are decoded so an emoji written as &#128230; is still seen.
const html = read('index.html')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
// The address and the mailbox are the accepted exceptions to "no old name".
const text = html.replaceAll('mc@glonect.com.mx', '').replaceAll('glonect.com.mx', '');

test('no old name', () => assert.doesNotMatch(text, /glonect/i));

test('no route or retired claims', () => {
  for (const w of ['Long Beach', 'Manzanillo', 'Lázaro Cárdenas', 'frontera', 'cruce', 'ISF', 'Monterrey'])
    assert.doesNotMatch(html, new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, 'iu'), w);
});

test('no banned phrases', () => {
  for (const w of ['solución logística integral', 'transparencia absoluta'])
    assert.doesNotMatch(html, new RegExp(w, 'i'), w);
});

test('emoji pattern ignores the typographic marks the page uses', () =>
  assert.doesNotMatch('China → México · Status', /\p{Extended_Pictographic}/u));

test('no emoji', () =>
  // ©, ® and ™ are Extended_Pictographic but are not emoji; the footer needs ©.
  assert.doesNotMatch(html.replace(/[©®™]/g, ''), /\p{Extended_Pictographic}/u));

test('no placeholders', () => assert.doesNotMatch(html, /\[0|\[Cliente\]|0,000/));

test('no old logo folders', () => assert.doesNotMatch(html, /2\. png|3\. jpg/));

test('language', () => assert.match(html, /<html[^>]*lang="es-MX"/));

test('title', () =>
  assert.match(html, /<title>GANTRA — Importación China → México, con fecha<\/title>/));

test('one h1 with the headline', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(html, /<h1[^>]*>De la fábrica a tu bodega\. Con fecha\.<\/h1>/);
});

test('five stages in order', () =>
  assert.match(html, /Fábrica[\s\S]*Zarpe[\s\S]*Arribo[\s\S]*Aduana[\s\S]*Tu bodega/));

test('status card is an example', () => assert.match(html, /Status · Ejemplo/i));

test('whatsapp link', () => assert.match(html, /https:\/\/wa\.me\/523111746404/));

test('form works without scripts', () =>
  assert.match(html, /<form[^>]*action="https:\/\/wa\.me\/523111746404"/));

test('only palette colours in css', () => {
  const css = read('assets/css/site.css');
  const ok = new Set(['#022a94', '#011d6b', '#ed743a', '#d4622e', '#fefaf9', '#1a1a2e', '#fff', '#ffffff']);
  for (const hex of css.match(/#[0-9a-f]{3,8}\b/gi) || []) assert.ok(ok.has(hex.toLowerCase()), hex);
});
