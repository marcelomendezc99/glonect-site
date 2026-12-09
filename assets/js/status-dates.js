// Dates for the sample status card, computed from the visitor's day so the
// example never looks stale. Everything except fillStatusCard is pure.

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DEFAULT_DOOR_TO_DOOR = 45;

const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);

// Deliveries and due dates never land on a weekend: move forward to Monday.
function toWeekday(date) {
  const day = date.getDay();
  if (day === 6) return addDays(date, 2);
  if (day === 0) return addDays(date, 1);
  return date;
}

export function computeStatusDates(today, doorToDoorDays) {
  const days = Number.isFinite(doorToDoorDays) && doorToDoorDays > 0 ? doorToDoorDays : DEFAULT_DOOR_TO_DOOR;
  const hoy = addDays(today, 0); // local midnight

  const aduana = addDays(hoy, -1);
  const salida = toWeekday(addDays(hoy, 2));
  const bodega = toWeekday(addDays(salida, 3));
  const vence = toWeekday(addDays(bodega, 7));
  const fabrica = addDays(bodega, -days);
  const arribo = addDays(aduana, -3);
  const zarpeIdeal = addDays(fabrica, 7);
  const zarpeLatest = addDays(arribo, -1);
  const zarpe = zarpeIdeal < zarpeLatest ? zarpeIdeal : zarpeLatest;

  return { fabrica, zarpe, arribo, aduana, salida, bodega, vence };
}

export const formatShort = (d) => `${d.getDate()} ${MESES[d.getMonth()]}`;
export const formatWeekday = (d) => `${DIAS[d.getDay()]} ${d.getDate()}`;
export const formatDue = (d) =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;

export function fillStatusCard(root, today = new Date()) {
  const dates = computeStatusDates(today, Number(root.dataset.doorToDoor));
  const values = {
    fabrica: formatShort(dates.fabrica),
    zarpe: formatShort(dates.zarpe),
    arribo: formatShort(dates.arribo),
    aduana: formatShort(dates.aduana),
    bodega: formatShort(dates.bodega),
    'salida-dia': formatWeekday(dates.salida),
    'bodega-dia': formatWeekday(dates.bodega),
    vence: formatDue(dates.vence),
    hoy: `${formatShort(today)} ${today.getFullYear()}`,
  };
  for (const el of root.querySelectorAll('[data-date]')) {
    const value = values[el.dataset.date];
    if (value) el.textContent = value;
  }
  // Wording that only makes sense with dates is hidden until they exist;
  // its undated fallback is hidden in exchange.
  for (const el of root.querySelectorAll('[data-needs-dates]')) el.hidden = false;
  for (const el of root.querySelectorAll('[data-without-dates]')) el.hidden = true;
}

if (typeof document !== 'undefined') {
  const card = document.getElementById('status-ejemplo');
  if (card) fillStatusCard(card);
}
