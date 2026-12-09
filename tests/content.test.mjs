// Guards the page's content rules. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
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

test('no prices anywhere on the page', () =>
  assert.doesNotMatch(html, /USD|MXN|\$\s?\d|\d[\d,.]*\s?(dólares|pesos)/i));

test('the sample card says the client owes nothing after customs', () => {
  assert.match(html, /<dt>Qué falta<\/dt>\s*<dd>De tu lado: nada hasta agendar tu entrega\.<\/dd>/);
  assert.match(html, /<dt>Saldo<\/dt>\s*<dd>Al corriente\. Sin pagos pendientes\.<\/dd>/);
  assert.doesNotMatch(html, /data-date="vence"/);
});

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

test('both logo links go to the very top of the page', () =>
  assert.equal((html.match(/class="logo" href="#"/g) || []).length, 2));

test('required text fields reject spaces-only answers', () => {
  for (const name of ['nombre', 'origen', 'destino'])
    assert.match(html, new RegExp(`<input[^>]*name="${name}"[^>]*pattern=".*\\\\S.*"[^>]*required`), name);
});

test('visitors without scripts are told the form will not carry their answers', () => {
  assert.match(html, /<noscript>\s*<p class="form-note">[^<]*sin tus respuestas/);
  assert.match(html, /<p class="form-note js-only">/);
  assert.match(html, /<noscript><style>\.js-only\s*\{\s*display:\s*none/);
});

test('the current stage is announced once', () => assert.doesNotMatch(html, /etapa actual/));

test('the door-to-door figure and the sample card agree', () => {
  const card = html.match(/data-door-to-door="(\d+)"/)[1];
  const figure = html.match(/<strong class="num">(\d+) días<\/strong>/)[1];
  assert.equal(card, figure);
});

test('every image file is used by the page', () => {
  for (const file of readdirSync(root + 'assets/img')) assert.ok(html.includes(file), file);
});

test('every class in the stylesheet exists in the page', () => {
  const css = read('assets/css/site.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const classes = new Set([...css.matchAll(/\.([a-z][a-z0-9-]*)/g)].map((m) => m[1]));
  for (const name of classes) assert.match(html, new RegExp(`class="[^"]*\\b${name}\\b`), name);
});
