import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/inter-tight';
import '../styles/base.css';
import '../styles/site.css';

import logoSvg from '../assets/logo.svg?raw';
import { rollSVG } from './roll.js';
import { loadPublicData } from '../lib/store.js';
import { IS_DEMO } from '../config.js';
import { esc, money, openState } from '../lib/format.js';
import { waLink, orderMessage, customOrderMessage, helloMessage } from '../lib/whatsapp.js';
import { createCart, loadForm, saveForm } from './cart.js';
import {
  renderChips, renderMenu, renderFeatured, renderMade, renderInfo, renderBands,
  actionHTML, sheetHTML, applySettings, media, pieces,
} from './ui.js';
import {
  initSmooth, preloader, heroIntro, initMotion, featured, menuSpy, revealDishes, reveals,
  parallaxImages, magnetic, scrollToEl, lockScroll, refresh, pulse, flyToCart,
} from './motion.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- peças fixas ---------- */
$$('[data-logo]').forEach((el) => { el.innerHTML = logoSvg; });
$$('[data-logo-badge]').forEach((el) => { el.innerHTML = '<img src="/img/logo-selo.png" alt="" width="40" height="40" />'; });
const roll = $('[data-roll]');
if (roll) roll.innerHTML = rollSVG({ grains: window.innerWidth < 700 ? 340 : 520 });
$$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
if (IS_DEMO) {
  // Aviso visível enquanto o banco não estiver ligado (some sozinho com as chaves do Supabase).
  $('.hero__eyebrow')?.insertAdjacentHTML('beforebegin', '<p class="demo-pill" data-hero-fade>Versão de teste · preços de exemplo</p>');
  $('[data-fine]')?.insertAdjacentHTML('beforebegin', '<p class="drawer__demo">Site em teste: o pedido chega marcado como TESTE no WhatsApp.</p>');
}

initSmooth();
const dataPromise = loadPublicData();

let state = null;
let cart = null;
let itemsById = new Map();
let query = '';

/* ---------- toast ---------- */
let toastTimer;
function toast(msg, type = '') {
  const t = $('[data-toast]');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = 'toast'; }, 2600);
}

/* ---------- WhatsApp ---------- */
// Sem Supabase o site mostra preços de exemplo: o pedido chega marcado como teste
// para a Joh não confundir com um pedido de verdade.
const TEST_TAG = '*[TESTE] Site em demonstração, preços de exemplo. Ignore este pedido.*\n\n';
const forWa = (text) => (IS_DEMO ? TEST_TAG + text : text);

function openWhatsApp(text) {
  const url = waLink(state.settings.whatsapp, forWa(text));
  const win = window.open(url, '_blank', 'noopener');
  if (!win) window.location.href = url;
}

function wireStaticLinks() {
  const s = state.settings;
  $$('[data-wa-hello]').forEach((a) => { a.href = waLink(s.whatsapp, forWa(helloMessage())); });
  $$('[data-wa-custom]').forEach((a) => { a.href = waLink(s.whatsapp, forWa('Olá, Sushi da Joh! Quero fazer uma encomenda especial (Box Love, buquê ou bolo de sushi). Pode me ajudar?')); });
}

/* ---------- carrinho: atualizar a tela ---------- */
function updateActions(id) {
  const item = itemsById.get(id);
  if (!item) return;
  $$(`[data-action="${CSS.escape(id)}"]`).forEach((el) => { el.innerHTML = actionHTML(item, cart.qty(id)); });
}

function updateCounters() {
  const n = cart.count();
  const total = money(cart.total());
  $$('[data-cart-count]').forEach((el) => { el.textContent = n; });
  $('[data-cartbar-count]').textContent = n;
  $('[data-cartbar-total]').textContent = total;
  const bar = $('[data-cartbar]');
  bar.hidden = false;
  requestAnimationFrame(() => bar.classList.toggle('show', n > 0 && !drawerOpen));
  document.body.classList.toggle('cart-has-items', n > 0);
}

/* ---------- gaveta do pedido ---------- */
let drawerOpen = false;
const drawer = $('[data-drawer]');

function renderDrawer() {
  const lines = cart.lines();
  const list = $('[data-lines]');
  const empty = !lines.length;
  $('[data-empty]').hidden = !empty;
  $('[data-checkout]').hidden = empty;
  $('[data-foot]').hidden = empty;
  list.innerHTML = lines.map((l) => `
    <li data-line="${esc(l.id)}">
      <div class="lines__img">${media(l.item)}</div>
      <div>
        <h4>${esc(l.item.name)}</h4>
        <small>${typeof l.item.price === 'number' ? money(l.item.price * l.qty) : esc(l.item.price_note || 'Sob orçamento')}${pieces(l.item) ? ` · ${pieces(l.item)}` : ''}</small>
        <input class="lines__note" data-line-note value="${esc(l.note || '')}" placeholder="+ observação" maxlength="140" aria-label="Observação para ${esc(l.item.name)}" />
      </div>
      <div class="stepper" data-stepper="${esc(l.id)}">
        <button type="button" data-dec aria-label="Tirar um"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>
        <output>${l.qty}</output>
        <button type="button" data-inc aria-label="Mais um"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
      </div>
    </li>`).join('');
  $('[data-subtotal]').textContent = money(cart.total());
  const st = openState(state.settings);
  const closed = $('[data-closed-note]');
  closed.hidden = st.open || empty;
  closed.textContent = `Estamos fechados agora (${st.label.replace(/^Fechado · /, '')}). Você pode enviar mesmo assim que a gente responde e agenda.`;
  $('[data-fine]').textContent = state.settings.delivery_fee || 'Taxa de entrega combinada pelo WhatsApp.';
}

function openDrawer() {
  renderDrawer();
  drawer.hidden = false;
  drawerOpen = true;
  lockScroll(true);
  requestAnimationFrame(() => requestAnimationFrame(() => drawer.classList.add('open')));
  $('[data-cartbar]').classList.remove('show');
  setTimeout(() => $('.drawer__head .icon-btn').focus({ preventScroll: true }), 100);
}
function closeDrawer() {
  drawer.classList.remove('open');
  drawerOpen = false;
  lockScroll(false);
  setTimeout(() => { if (!drawerOpen) drawer.hidden = true; }, 600);
  updateCounters();
}

function fillForm() {
  const f = $('[data-checkout]');
  const saved = loadForm();
  ['name', 'address', 'district', 'reference'].forEach((k) => { if (saved[k]) f.elements[k].value = saved[k]; });
  if (saved.payment) {
    const r = [...f.elements.payment].find((x) => x.value === saved.payment);
    if (r) r.checked = true;
  }
  togglePaymentChange();
}
function togglePaymentChange() {
  const f = $('[data-checkout]');
  $('[data-change]').hidden = f.elements.payment.value !== 'Dinheiro';
}

function sendOrder() {
  const f = $('[data-checkout]');
  const get = (k) => (f.elements[k]?.value || '').trim();
  const required = ['name', 'address'];
  let firstBad = null;
  required.forEach((k) => {
    const field = f.elements[k].closest('.field');
    const bad = !get(k);
    field.classList.toggle('invalid', bad);
    if (bad && !firstBad) firstBad = f.elements[k];
  });
  if (firstBad) { firstBad.focus(); toast('Preencha seu nome e endereço para a entrega.', 'error'); return; }
  const form = {
    name: get('name'), address: get('address'), district: get('district'), reference: get('reference'),
    payment: f.elements.payment.value, change: get('change'), notes: get('notes'),
  };
  if (f.elements.remember.checked) saveForm({ name: form.name, address: form.address, district: form.district, reference: form.reference, payment: form.payment });
  else saveForm(null);
  const st = openState(state.settings);
  openWhatsApp(orderMessage({ lines: cart.lines(), form, closedLabel: st.open ? '' : st.label }));
  toast('Abrimos o WhatsApp com o seu pedido. É só tocar em enviar!');
}

/* ---------- detalhe do prato ---------- */
const sheet = $('[data-sheet]');
let sheetItem = null;
function openSheet(id) {
  const item = itemsById.get(id);
  if (!item) return;
  sheetItem = item;
  sheet.innerHTML = sheetHTML(item, 1);
  sheet.setAttribute('data-lenis-prevent', '');
  updateSheetTotal();
  lockScroll(true);
  if (typeof sheet.showModal === 'function') sheet.showModal(); else sheet.setAttribute('open', '');
}
function closeSheet() {
  if (sheet.open && typeof sheet.close === 'function') sheet.close(); else sheet.removeAttribute('open');
}
sheet.addEventListener('close', () => { lockScroll(drawerOpen); sheetItem = null; });
sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
function updateSheetTotal() {
  const out = $('[data-sheet-qty] output', sheet);
  const tot = $('[data-sheet-total]', sheet);
  if (!out || !tot || !sheetItem) return;
  tot.textContent = typeof sheetItem.price === 'number' ? ` · ${money(sheetItem.price * Number(out.textContent))}` : '';
}

/* ---------- cliques (delegação) ---------- */
document.addEventListener('click', (e) => {
  const t = e.target;
  if (!state) return;

  const add = t.closest('[data-add]');
  if (add) { e.stopPropagation(); const id = add.dataset.add; cart.add(id); flyToCart(add); toast(`${itemsById.get(id).name} no pedido`); return; }

  const custom = t.closest('[data-custom]');
  if (custom) { e.stopPropagation(); openWhatsApp(customOrderMessage(itemsById.get(custom.dataset.custom))); return; }

  const sheetQty = t.closest('[data-sheet-qty]');
  if (sheetQty) {
    const out = $('output', sheetQty);
    const n = Number(out.textContent) + (t.closest('[data-inc]') ? 1 : t.closest('[data-dec]') ? -1 : 0);
    out.textContent = Math.max(1, Math.min(99, n));
    updateSheetTotal();
    return;
  }
  const sheetAdd = t.closest('[data-sheet-add]');
  if (sheetAdd) {
    const id = sheetAdd.dataset.sheetAdd;
    const qty = Number($('[data-sheet-qty] output', sheet).textContent) || 1;
    const note = ($('[data-sheet-note]', sheet)?.value || '').trim();
    cart.add(id, qty, note);
    closeSheet();
    toast(`${qty}x ${itemsById.get(id).name} no pedido`);
    pulse($('[data-cart-count]'));
    return;
  }
  if (t.closest('[data-sheet-close]')) { closeSheet(); return; }

  const stepper = t.closest('[data-stepper]');
  if (stepper) {
    e.stopPropagation();
    const id = stepper.dataset.stepper;
    if (t.closest('[data-inc]')) cart.set(id, cart.qty(id) + 1);
    else if (t.closest('[data-dec]')) cart.set(id, cart.qty(id) - 1);
    return;
  }

  if (t.closest('[data-open-cart]')) { openDrawer(); return; }
  if (t.closest('[data-close-cart]')) {
    closeDrawer();
    if (t.closest('[data-goto-menu]')) setTimeout(() => scrollToEl('#cardapio'), 300);
    return;
  }
  if (t.closest('[data-send]')) { sendOrder(); return; }

  const chip = t.closest('[data-chip]');
  if (chip) {
    const id = chip.dataset.chip;
    const target = id ? $(`#cat-${CSS.escape(id)}`) : $('#cardapio');
    if (target) scrollToEl(target, id ? -150 : 0);
    return;
  }

  const dish = t.closest('[data-dish]');
  if (dish && !t.closest('button, a, input')) { openSheet(dish.dataset.dish); return; }

  const link = t.closest('a[href^="#"]');
  if (link && link.getAttribute('href').length > 1) {
    const target = $(link.getAttribute('href'));
    if (target) { e.preventDefault(); scrollToEl(target); }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawerOpen) closeDrawer();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-dish]')) { e.preventDefault(); openSheet(e.target.dataset.dish); }
});

document.addEventListener('input', (e) => {
  if (e.target.matches('[data-line-note]')) {
    const id = e.target.closest('[data-line]').dataset.line;
    cart.note(id, e.target.value);
  }
});
$('[data-checkout]').addEventListener('change', (e) => { if (e.target.name === 'payment') togglePaymentChange(); });
$('[data-checkout]').addEventListener('input', (e) => { e.target.closest('.field')?.classList.remove('invalid'); });

/* ---------- busca ---------- */
let searchTimer;
$('[data-search]').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    query = e.target.value;
    renderMenu($('[data-menu]'), state, { query, cart });
    menuSpy(setActiveChip);
    refresh();
  }, 160);
});

function setActiveChip(id) {
  $$('[data-chip]').forEach((c) => {
    const on = c.dataset.chip === id;
    c.setAttribute('aria-selected', on ? 'true' : 'false');
    if (on && c.parentElement.scrollWidth > c.parentElement.clientWidth) {
      c.parentElement.scrollTo({ left: c.offsetLeft - 20, behavior: 'smooth' });
    }
  });
}

/* ---------- inicialização ---------- */
async function start() {
  const [data] = await Promise.all([dataPromise, preloader()]);
  state = data;
  itemsById = new Map(state.items.map((it) => [it.id, it]));
  cart = createCart(itemsById);

  applySettings(state.settings);
  wireStaticLinks();
  renderBands($$('[data-band]'), state.categories);
  const nFeat = renderFeatured($('[data-featured]'), state.items, cart);
  if (!nFeat) $('#destaques').hidden = true;
  renderChips($('[data-chips]'), state.categories.filter((c) => state.items.some((it) => it.category_id === c.id)));
  renderMenu($('[data-menu]'), state, { query, cart });
  const nMade = renderMade($('[data-made]'), state.items);
  if (!nMade) $('[data-made]').hidden = true;
  renderInfo($('[data-info]'), state.settings);
  fillForm();
  updateCounters();

  cart.subscribe((change) => {
    if (change.id) updateActions(change.id);
    else state.items.forEach((it) => updateActions(it.id));
    updateCounters();
    if (change.type === 'add') pulse($('[data-cart-count]'));
    if (drawerOpen) {
      renderDrawer();
      if (!cart.count()) setTimeout(closeDrawer, 400);
    }
  });

  heroIntro();
  initMotion();
  featured();
  revealDishes($('[data-menu]'));
  reveals($('[data-made]'));
  reveals($('[data-info]'));
  parallaxImages($('[data-made]'));
  magnetic();
  menuSpy(setActiveChip);
  requestAnimationFrame(refresh);

  // atualiza "aberto/fechado" a cada minuto
  setInterval(() => applySettings(state.settings), 60000);

  if (state.source === 'demo') console.info('[Sushi da Joh] Modo demonstração: conecte o Supabase para publicar o cardápio de verdade.');
}

start();
