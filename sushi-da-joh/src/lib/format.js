import { TIMEZONE } from '../config.js';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const money = (v) => brl.format(Number(v) || 0).replace(/\u00a0/g, ' ');

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Só aceita endereços de imagem seguros (https, caminho local ou data:image). */
export function safeImg(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  if (u.startsWith('/') && !u.startsWith('//')) return u;
  if (/^https:\/\//i.test(u)) return u;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(u)) return u;
  return '';
}

export const digits = (s) => String(s || '').replace(/\D/g, '');

export function formatPhone(raw) {
  const d = digits(raw).replace(/^55/, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return raw || '';
}

export const pad2 = (n) => String(n).padStart(2, '0');

/* ---------------- horário de funcionamento ---------------- */

export const DAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const DAY_LONG = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const toMin = (hhmm) => {
  const [h, m] = String(hhmm || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};
export const hourLabel = (hhmm) => {
  const [h, m] = String(hhmm || '').split(':');
  if (!h) return '';
  return `${Number(h)}h${m && m !== '00' ? m : ''}`;
};

export function daysLabel(days = []) {
  const set = new Set(days.map(Number));
  if (set.size === 7) return 'Todos os dias';
  if (!set.size) return 'Fechado';
  const runs = [];
  let run = [];
  for (const d of WEEK_ORDER) {
    if (set.has(d)) run.push(d);
    else if (run.length) { runs.push(run); run = []; }
  }
  if (run.length) runs.push(run);
  const parts = runs.map((r) => (r.length >= 3 ? `${DAY_SHORT[r[0]]} a ${DAY_SHORT[r[r.length - 1]].toLowerCase()}` : r.map((d) => DAY_SHORT[d]).join(', ')));
  const text = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}` : parts[0];
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function hoursText(settings) {
  const s = settings.schedule || {};
  return `${daysLabel(s.days)} · ${hourLabel(s.open)} às ${hourLabel(s.close)}`;
}

function nowParts() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, min: (Number(get('hour')) % 24) * 60 + Number(get('minute')) };
}

/** { open: boolean, label: string } considerando o fuso de Rondônia e a escolha manual da dona. */
export function openState(settings) {
  const s = settings.schedule || {};
  const days = new Set((s.days || []).map(Number));
  const o = toMin(s.open);
  const c = toMin(s.close);
  const { day, min } = nowParts();
  const until = `até ${hourLabel(s.close)}`;

  if (settings.status === 'open') return { open: true, label: 'Aberto agora' };
  if (settings.status === 'closed') return { open: false, label: 'Fechado hoje' };

  let open;
  if (c > o) open = days.has(day) && min >= o && min < c;
  else open = (days.has(day) && min >= o) || (days.has((day + 6) % 7) && min < c);
  if (open) return { open: true, label: `Aberto agora · ${until}` };

  if (!days.size) return { open: false, label: 'Fechado' };
  if (days.has(day) && min < o) return { open: false, label: `Fechado · abre hoje às ${hourLabel(s.open)}` };
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    if (days.has(d)) {
      const when = i === 1 ? 'amanhã' : DAY_LONG[d];
      return { open: false, label: `Fechado · abre ${when} às ${hourLabel(s.open)}` };
    }
  }
  return { open: false, label: 'Fechado' };
}
