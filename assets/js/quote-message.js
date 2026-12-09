// Turns the quote form into a WhatsApp message. Nothing is stored or sent
// anywhere else: submitting opens a chat with the message already written.

const WHATSAPP = 'https://wa.me/523111746404';
const LIMIT = 120;
const LIMIT_PRODUCTO = 300;

// Trim, collapse whitespace and line breaks, and cut by code points so an
// emoji or accented letter is never split in half.
function clean(value, limit) {
  // Half of an emoji (a lone surrogate, as a cut-off paste can leave) would make
  // the link impossible to encode, so it is dropped first.
  const whole = String(value ?? '').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
  const text = whole.replace(/\s+/g, ' ').trim();
  return Array.from(text).slice(0, limit).join('');
}

export function buildQuoteMessage(fields = {}) {
  const lines = [
    'Hola, quiero cotizar una importación.',
    `Nombre: ${clean(fields.nombre, LIMIT)}`,
    `Origen: ${clean(fields.origen, LIMIT)}`,
    `Tipo de carga: ${clean(fields.tipo, LIMIT)}`,
    `Destino: ${clean(fields.destino, LIMIT)}`,
  ];
  const producto = clean(fields.producto, LIMIT_PRODUCTO);
  if (producto) lines.push(`Producto: ${producto}`);
  return lines.join('\n');
}

export function buildWhatsAppUrl(fields = {}) {
  return `${WHATSAPP}?text=${encodeURIComponent(buildQuoteMessage(fields))}`;
}

export function attachQuoteForm(form) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(form));
    const url = buildWhatsAppUrl(fields);
    const opened = window.open(url, '_blank');
    if (opened) opened.opener = null;
    else window.location.href = url; // in-app browsers that block new tabs
  });
}

if (typeof document !== 'undefined') {
  const form = document.getElementById('form-cotizar');
  if (form) attachQuoteForm(form);
}
