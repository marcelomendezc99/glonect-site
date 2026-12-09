// Message and link for the quote form. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildQuoteMessage, buildWhatsAppUrl } from '../assets/js/quote-message.js';

const base = { nombre: 'Ana Ruiz', origen: 'Ningbo', tipo: 'Contenedor completo', destino: 'Mérida', producto: '' };

test('message without producto', () =>
  assert.equal(
    buildQuoteMessage(base),
    'Hola, quiero cotizar una importación.\nNombre: Ana Ruiz\nOrigen: Ningbo\nTipo de carga: Contenedor completo\nDestino: Mérida'));

test('producto line when given', () =>
  assert.match(buildQuoteMessage({ ...base, producto: 'Muebles' }), /\nProducto: Muebles$/));

test('trims and collapses', () =>
  assert.match(buildQuoteMessage({ ...base, nombre: '  Ana \n Ruiz  ' }), /Nombre: Ana Ruiz\n/));

test('cuts long values', () => {
  const m = buildQuoteMessage({ ...base, origen: 'x'.repeat(2000), producto: 'y'.repeat(2000) });
  assert.match(m, /Origen: x{120}\n/);
  assert.match(m, /Producto: y{300}$/);
});

test('a cut never splits an emoji in half', () => {
  const m = buildQuoteMessage({ ...base, origen: 'x'.repeat(119) + '🚢🚢' });
  assert.doesNotThrow(() => encodeURIComponent(m));
  assert.match(m, /Origen: x{119}🚢\n/u);
});

test('url round-trips awkward input', () => {
  const f = { ...base, producto: 'Tornillos & tuercas #8 + 50% 🚢 ¿ok?' };
  const u = new URL(buildWhatsAppUrl(f));
  assert.equal(u.origin + u.pathname, 'https://wa.me/523111746404');
  assert.equal(u.searchParams.get('text'), buildQuoteMessage(f));
});

test('a broken character cannot stop the link from being built', () => {
  const f = { ...base, producto: 'Lámparas \uD83D' }; // half of an emoji, as a cut-off paste can leave
  assert.doesNotThrow(() => buildWhatsAppUrl(f));
  assert.match(new URL(buildWhatsAppUrl(f)).searchParams.get('text'), /Producto: Lámparas/);
});

test('missing fields do not throw', () => assert.doesNotThrow(() => buildWhatsAppUrl({})));
