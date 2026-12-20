// Montagem do HTML dinâmico (cardápio, destaques, encomendas, informações).

import { esc, money, safeImg, hoursText, openState, formatPhone, pad2 } from '../lib/format.js';

const ICON_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const ICON_MINUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>';
const KANJI = ['寿', '司', '手', '作', '愛', '品'];

export const placeholder = (item) => `<div class="ph" role="img" aria-label="${esc(item.name)} (sem foto)"><span>${KANJI[(item.name || '').length % KANJI.length]}</span></div>`;

export function media(item, { sizes = '', eager = false } = {}) {
  const src = safeImg(item.image_url);
  if (!src) return placeholder(item);
  return `<img src="${esc(src)}" alt="${esc(item.name)}" ${eager ? '' : 'loading="lazy"'} decoding="async" ${sizes ? `sizes="${sizes}"` : ''} />`;
}

export const pieces = (item) => (item.pieces ? `${item.pieces} ${item.pieces === 1 ? 'un.' : 'peças'}` : '');

export function priceHTML(item) {
  if (typeof item.price === 'number') {
    return `${item.price_note ? `<small>${esc(item.price_note)}</small>` : ''}${money(item.price)}`;
  }
  return esc(item.price_note || 'Sob orçamento');
}

const tagClass = (t) => (/mais pedido|novo|picante/i.test(t) ? 'tag tag--hot' : 'tag');

export function actionHTML(item, qty) {
  if (!item.available) return '<span class="dish__off">Esgotado hoje</span>';
  if (item.made_to_order) {
    return `<button class="add add--wa" type="button" data-custom="${esc(item.id)}" aria-label="Encomendar ${esc(item.name)} pelo WhatsApp"><span>Encomendar</span></button>`;
  }
  if (qty > 0) {
    return `<div class="stepper" data-stepper="${esc(item.id)}">
      <button type="button" data-dec aria-label="Tirar um ${esc(item.name)}">${ICON_MINUS}</button>
      <output aria-live="polite">${qty}</output>
      <button type="button" data-inc aria-label="Mais um ${esc(item.name)}">${ICON_PLUS}</button>
    </div>`;
  }
  return `<button class="add" type="button" data-add="${esc(item.id)}" aria-label="Adicionar ${esc(item.name)} ao pedido">${ICON_PLUS}<span>Adicionar</span></button>`;
}

export function dishHTML(item, qty) {
  const tags = item.badges.map((b) => `<span class="${tagClass(b)}">${esc(b)}</span>`).join('');
  return `<article class="dish${item.available ? '' : ' off'}" data-dish="${esc(item.id)}" data-cursor-label="Ver" tabindex="0" aria-label="${esc(item.name)}">
    <div class="dish__media">${media(item, { sizes: '(max-width: 900px) 116px, 33vw' })}${tags ? `<div class="dish__tags">${tags}</div>` : ''}</div>
    <div class="dish__body">
      ${tags ? `<div class="dish__tags dish__tags--inline">${tags}</div>` : ''}
      <div class="dish__title"><h4>${esc(item.name)}</h4>${pieces(item) ? `<span class="dish__pcs">${pieces(item)}</span>` : ''}</div>
      ${item.description ? `<p class="dish__desc">${esc(item.description)}</p>` : ''}
      <div class="dish__foot"><span class="dish__price">${priceHTML(item)}</span><span data-action="${esc(item.id)}">${actionHTML(item, qty)}</span></div>
    </div>
  </article>`;
}

export function renderChips(el, categories) {
  el.innerHTML = [`<button class="chip" role="tab" aria-selected="true" data-chip="">Tudo</button>`]
    .concat(categories.map((c) => `<button class="chip" role="tab" aria-selected="false" data-chip="${esc(c.id)}">${esc(c.name)}</button>`))
    .join('');
}

export function renderMenu(el, { categories, items }, { query = '', cart }) {
  const q = query.trim().toLowerCase();
  const match = (it) => !q || `${it.name} ${it.description} ${it.badges.join(' ')}`.toLowerCase().includes(q);
  const groups = categories
    .map((c) => ({ cat: c, list: items.filter((it) => it.category_id === c.id && match(it)) }))
    .filter((g) => g.list.length);
  const orphans = items.filter((it) => !categories.some((c) => c.id === it.category_id) && match(it));
  if (orphans.length) groups.push({ cat: { id: 'outros', name: 'Outros' }, list: orphans });

  if (!groups.length) {
    el.innerHTML = q
      ? `<div class="menu__empty"><strong>Nada com “${esc(query)}”.</strong>Tente outro nome ou chame a gente no WhatsApp.</div>`
      : `<div class="menu__empty"><strong>Cardápio em atualização.</strong>Chama a gente no WhatsApp que a Joh te passa as opções de hoje.</div>`;
    return;
  }
  el.innerHTML = groups.map(({ cat, list }) => `
    <section class="cat" id="cat-${esc(cat.id)}" data-cat="${esc(cat.id)}" aria-labelledby="cat-t-${esc(cat.id)}">
      <header class="cat__head"><h3 id="cat-t-${esc(cat.id)}">${esc(cat.name)}</h3><span>${pad2(list.length)} ${list.length === 1 ? 'item' : 'itens'}</span></header>
      <div class="dishes">${list.map((it) => dishHTML(it, cart.qty(it.id))).join('')}</div>
    </section>`).join('');
}

export function renderFeatured(el, items, cart) {
  const list = items.filter((it) => it.featured && it.available);
  el.innerHTML = list.map((it, i) => `
    <article class="feat" data-dish="${esc(it.id)}" data-cursor-label="Ver" tabindex="0" aria-label="${esc(it.name)}">
      ${media(it, { sizes: '(max-width: 900px) 78vw, 30vw' })}
      <div class="feat__top"><span class="feat__idx">${pad2(i + 1)}/${pad2(list.length)}</span>${it.badges[0] ? `<span class="${tagClass(it.badges[0])}">${esc(it.badges[0])}</span>` : ''}</div>
      <div class="feat__body">
        <h3 class="feat__name">${esc(it.name)}</h3>
        <div class="feat__row">
          <span class="feat__price">${priceHTML(it)}${pieces(it) ? `<small>${pieces(it)}</small>` : ''}</span>
          <span data-action="${esc(it.id)}">${actionHTML(it, cart.qty(it.id))}</span>
        </div>
      </div>
    </article>`).join('');
  return list.length;
}

export function renderMade(el, items) {
  const list = items.filter((it) => it.made_to_order && it.available);
  el.innerHTML = list.map((it) => `
    <article class="gift" data-reveal>
      <div class="gift__media" data-parallax>${media(it, { sizes: '(max-width: 900px) 100vw, 50vw' })}</div>
      <div class="gift__body">
        <h3>${esc(it.name)}</h3>
        ${it.description ? `<p>${esc(it.description)}</p>` : ''}
        <div class="gift__row"><span class="gift__price">${priceHTML(it)}</span>
          <button class="btn btn--primary" type="button" data-custom="${esc(it.id)}"><span>Encomendar</span></button></div>
      </div>
    </article>`).join('');
  return list.length;
}

export function renderInfo(el, settings) {
  const st = openState(settings);
  const cards = [
    { k: 'Horário', h: hoursText(settings), p: `<p class="status ${st.open ? 'open' : 'closed'}"><i></i><span>${esc(st.label)}</span></p>` },
    { k: 'Entrega', h: 'Delivery', p: `<p>${esc(settings.delivery_area)}</p><p>${esc(settings.delivery_fee)}</p>` },
    { k: 'Pagamento', h: 'Como pagar', p: `<p>${esc(settings.payment)}</p>${settings.min_order ? `<p>Pedido mínimo: ${esc(settings.min_order)}</p>` : ''}` },
    { k: 'Contato', h: formatPhone(settings.whatsapp), p: `<p>Dúvidas, encomendas e pedidos grandes: chame no WhatsApp ou no Instagram @${esc(settings.instagram)}.</p>` },
  ];
  el.innerHTML = cards.map((c) => `<article class="info__card" data-reveal><span class="k">${c.k}</span><h3>${esc(c.h)}</h3>${c.p}</article>`).join('');
}

export function renderBands(els, categories) {
  const words = categories.length ? categories.map((c) => c.name) : ['Hot Roll', 'Uramaki', 'Sashimi', 'Temaki', 'Barcas', 'Combos'];
  const extra = ['Feito à mão', 'Box Love', 'Delivery'];
  const sep = '<svg class="band__sep" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="20" cy="20" r="8" fill="currentColor"/></svg>';
  els.forEach((el, i) => {
    const list = i % 2 ? [...extra, ...words].reverse() : [...words, ...extra];
    const group = `<div class="band__group">${list.map((w) => `<span class="band__item">${esc(w)}</span>${sep}`).join('')}</div>`;
    el.innerHTML = group + group + group;
  });
}

export function sheetHTML(item, qty) {
  const tags = item.badges.map((b) => `<span class="${tagClass(b)}">${esc(b)}</span>`).join('');
  const canAdd = item.available && !item.made_to_order;
  return `
    <div class="sheet__media">${media(item, { eager: true })}
      <button class="icon-btn sheet__close" type="button" data-sheet-close aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>
    <div class="sheet__body">
      <div class="sheet__meta">${tags}${pieces(item) ? `<span class="tag tag--soft">${pieces(item)}</span>` : ''}</div>
      <h2 id="sheet-title">${esc(item.name)}</h2>
      ${item.description ? `<p class="sheet__desc">${esc(item.description)}</p>` : ''}
      <p class="sheet__price">${priceHTML(item)}</p>
      ${canAdd ? `<label class="field"><span>Alguma observação?</span><textarea rows="2" maxlength="140" data-sheet-note placeholder="Ex.: sem cebolinha, molho à parte"></textarea></label>` : ''}
      <div class="sheet__foot">
        ${!item.available ? '<span class="dish__off">Esgotado hoje</span>' : item.made_to_order
          ? `<button class="btn btn--primary" type="button" data-custom="${esc(item.id)}"><span>Encomendar pelo WhatsApp</span></button>`
          : `<div class="stepper" data-sheet-qty><button type="button" data-dec aria-label="Menos">${ICON_MINUS}</button><output>${Math.max(1, qty || 1)}</output><button type="button" data-inc aria-label="Mais">${ICON_PLUS}</button></div>
             <button class="btn btn--primary" type="button" data-sheet-add="${esc(item.id)}"><span>Adicionar</span><strong data-sheet-total></strong></button>`}
      </div>
    </div>`;
}

export function applySettings(settings) {
  const st = openState(settings);
  document.querySelectorAll('[data-status]').forEach((el) => {
    el.classList.toggle('open', st.open);
    el.classList.toggle('closed', !st.open);
    el.querySelector('span').textContent = st.label;
  });
  const h = hoursText(settings);
  document.querySelectorAll('[data-hours]').forEach((el) => { el.textContent = h; });
  document.querySelectorAll('[data-city]').forEach((el) => { el.textContent = settings.city; });
  document.querySelectorAll('[data-instagram]').forEach((el) => { el.href = `https://www.instagram.com/${encodeURIComponent(settings.instagram)}/`; });
  document.querySelectorAll('[data-phone]').forEach((el) => { el.textContent = `WhatsApp ${formatPhone(settings.whatsapp)}`; });
  document.querySelectorAll('[data-notice]').forEach((el) => { el.textContent = settings.notice || ''; });
  return st;
}
