import type { DateFormat } from '../types';

export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
export const WEEKDAYS_MON = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
export const WEEKDAYS_SUN = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export const DATE_FORMATS: DateFormat[] = ['DD/MM/YYYY','DD-MM-YYYY','DD.MM.YYYY','MM/DD/YYYY','YYYY-MM-DD','D MMM YYYY','MMM D, YYYY'];

export function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

/** column index (0..6) of the first day of the month */
export function firstColumn(year: number, month: number, weekStart: 0 | 1) {
  const dow = new Date(year, month, 1).getDay(); // 0 = Sunday
  return weekStart === 1 ? (dow + 6) % 7 : dow;
}

export function isWeekend(year: number, month: number, day: number) {
  const d = new Date(year, month, day).getDay();
  return d === 0 || d === 6;
}

const p2 = (n: number) => String(n).padStart(2, '0');

export function formatDate(d: Date, fmt: DateFormat) {
  const D = d.getDate(), M = d.getMonth() + 1, Y = d.getFullYear();
  switch (fmt) {
    case 'DD/MM/YYYY': return `${p2(D)}/${p2(M)}/${Y}`;
    case 'DD-MM-YYYY': return `${p2(D)}-${p2(M)}-${Y}`;
    case 'DD.MM.YYYY': return `${p2(D)}.${p2(M)}.${Y}`;
    case 'MM/DD/YYYY': return `${p2(M)}/${p2(D)}/${Y}`;
    case 'YYYY-MM-DD': return `${Y}-${p2(M)}-${p2(D)}`;
    case 'D MMM YYYY': return `${D} ${MONTHS_SHORT[M - 1]} ${Y}`;
    case 'MMM D, YYYY': return `${MONTHS_SHORT[M - 1]} ${D}, ${Y}`;
  }
}

export function monthRange(year: number, month: number, fmt: DateFormat) {
  return `${formatDate(new Date(year, month, 1), fmt)} – ${formatDate(new Date(year, month, daysInMonth(year, month)), fmt)}`;
}
