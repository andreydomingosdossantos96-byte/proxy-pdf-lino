// Estado do pedido (carrinho), salvo no aparelho do cliente.

const KEY = 'sdj:cart:v1';
const FORM_KEY = 'sdj:form:v1';

export function createCart(itemsById) {
  let lines = [];
  const subs = new Set();

  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    lines = raw.filter((l) => itemsById.has(l.id) && itemsById.get(l.id).available && !itemsById.get(l.id).made_to_order && l.qty > 0);
  } catch { lines = []; }

  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* sem espaço: segue só na memória */ } };
  const emit = (change) => { persist(); subs.forEach((fn) => fn(change)); };

  const api = {
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
    qty(id) { return lines.find((l) => l.id === id)?.qty || 0; },
    add(id, n = 1, note) {
      const l = lines.find((x) => x.id === id);
      if (l) { l.qty = Math.min(99, l.qty + n); if (note) l.note = note; }
      else lines.push({ id, qty: Math.min(99, n), note: note || '' });
      emit({ type: 'add', id });
    },
    set(id, qty) {
      const l = lines.find((x) => x.id === id);
      if (!l && qty > 0) return api.add(id, qty);
      if (!l) return;
      if (qty <= 0) lines = lines.filter((x) => x.id !== id);
      else l.qty = Math.min(99, qty);
      emit({ type: 'set', id });
    },
    note(id, text) {
      const l = lines.find((x) => x.id === id);
      if (l) { l.note = text.slice(0, 140); persist(); }
    },
    clear() { lines = []; emit({ type: 'clear' }); },
    lines() {
      return lines.filter((l) => itemsById.has(l.id)).map((l) => ({ ...l, item: itemsById.get(l.id) }));
    },
    count() { return lines.reduce((s, l) => s + l.qty, 0); },
    total() {
      return api.lines().reduce((s, l) => s + (typeof l.item.price === 'number' ? l.item.price * l.qty : 0), 0);
    },
  };
  return api;
}

export function loadForm() {
  try { return JSON.parse(localStorage.getItem(FORM_KEY) || '{}'); } catch { return {}; }
}
export function saveForm(data) {
  try {
    if (data) localStorage.setItem(FORM_KEY, JSON.stringify(data));
    else localStorage.removeItem(FORM_KEY);
  } catch { /* ignora */ }
}
