import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/inter-tight';
import '../styles/base.css';
import '../styles/admin.css';

import logoSvg from '../assets/logo.svg?raw';
import { createAdminStore } from '../lib/store.js';
import { TEST_MODE } from '../config.js';
import { compressImage } from '../lib/image.js';
import { esc, money, safeImg, digits, formatPhone, openState, hoursText, DAY_SHORT } from '../lib/format.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
$$('[data-logo]').forEach((el) => { el.innerHTML = logoSvg; });

const PRESET_BADGES = ['Mais pedido', 'Novo', 'Picante', 'Doce', 'Vegetariano', 'Presente', 'Para festas', 'Promoção'];
const ICON = {
  up: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
};

let store;
let data = { categories: [], items: [], settings: {} };

/* ---------------- avisos ---------------- */
let toastTimer;
function toast(msg, type = '') {
  const t = $('[data-toast]');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = 'toast'; }, type === 'error' ? 4200 : 2400);
}
async function guard(fn, okMsg) {
  try {
    const r = await fn();
    if (okMsg) toast(okMsg);
    return r;
  } catch (e) {
    console.error(e);
    toast(e.message || 'Algo deu errado. Tente de novo.', 'error');
    throw e;
  }
}

/* ---------------- entrar / sair ---------------- */
function showLogin() {
  $('[data-boot]').hidden = true;
  $('[data-app]').hidden = true;
  $('[data-login]').hidden = false;
  setTimeout(() => $('[data-login-form] [name=email]').focus(), 50);
}
async function showApp(session) {
  $('[data-boot]').hidden = true;
  $('[data-login]').hidden = true;
  $('[data-app]').hidden = false;
  $('[data-user]').textContent = store.mode === 'demo' ? 'modo demonstração' : session?.user?.email || '';
  $('[data-demo]').hidden = store.mode !== 'demo';
  $('[data-testmode]').hidden = store.mode === 'demo' || !TEST_MODE;
  $('[data-password]').hidden = store.mode === 'demo';
  await reload();
}

$('[data-login-form]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const err = $('[data-login-error]');
  const btn = $('button[type=submit]', f);
  err.hidden = true;
  btn.disabled = true;
  try {
    const session = await store.signIn(f.email.value.trim(), f.password.value);
    f.password.value = '';
    await showApp(session);
  } catch (ex) {
    err.textContent = ex.message || 'Não foi possível entrar.';
    err.hidden = false;
  } finally {
    btn.disabled = false;
  }
});

$('[data-logout]').addEventListener('click', async () => {
  if (store.mode === 'demo') { toast('No modo demonstração não há login.'); return; }
  await store.signOut();
  showLogin();
});

$('[data-reset-demo]').addEventListener('click', async () => {
  if (!confirm('Apagar as mudanças deste navegador e voltar ao cardápio de exemplo?')) return;
  await store.resetDemo();
  await reload();
  toast('Cardápio de exemplo restaurado');
});

/* ---------------- abas ---------------- */
$$('[data-tab-btn]').forEach((b) => b.addEventListener('click', () => {
  $$('[data-tab-btn]').forEach((x) => x.setAttribute('aria-selected', x === b ? 'true' : 'false'));
  $$('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tabBtn; });
  window.scrollTo({ top: 0 });
}));

/* ---------------- dados ---------------- */
async function reload() {
  data = await guard(() => store.load());
  renderItems();
  renderCats();
  fillSettings();
}

const catName = (id) => data.categories.find((c) => c.id === id)?.name || 'Sem categoria';

/* ---------------- lista de pratos ---------------- */
function renderFilterCats() {
  const sel = $('[data-filter-cat]');
  const cur = sel.value;
  sel.innerHTML = `<option value="">Todas</option>${data.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}`;
  sel.value = data.categories.some((c) => c.id === cur) ? cur : '';
}

function renderItems() {
  renderFilterCats();
  const q = $('[data-filter-q]').value.trim().toLowerCase();
  const fc = $('[data-filter-cat]').value;
  const items = data.items;
  const featured = items.filter((i) => i.featured).length;
  const off = items.filter((i) => !i.available).length;
  $('[data-stats]').textContent = `${items.length} pratos · ${featured} em destaque${off ? ` · ${off} esgotado${off > 1 ? 's' : ''}` : ''}`;

  const groups = [...data.categories, { id: null, name: 'Sem categoria' }]
    .filter((c) => !fc || c.id === fc)
    .map((c) => ({ cat: c, list: items.filter((i) => (i.category_id || null) === c.id || (c.id === null && !data.categories.some((x) => x.id === i.category_id))) }))
    .map((g) => ({ ...g, list: g.list.filter((i) => !q || `${i.name} ${i.description}`.toLowerCase().includes(q)) }))
    .filter((g) => g.list.length);

  const el = $('[data-items]');
  if (!groups.length) {
    el.innerHTML = `<div class="empty">${q ? 'Nenhum prato com esse nome.' : 'Nenhum prato ainda. Toque em “Novo prato” para começar.'}</div>`;
    return;
  }
  el.innerHTML = groups.map(({ cat, list }) => `
    <section class="group">
      <h2 class="group__title">${esc(cat.name)} <small>${list.length}</small></h2>
      <div class="rows">${list.map((it, i) => rowHTML(it, i === 0, i === list.length - 1, !!q)).join('')}</div>
    </section>`).join('');
}

function rowHTML(it, first, last, filtering) {
  const img = safeImg(it.image_url);
  const price = typeof it.price === 'number' ? money(it.price) : esc(it.price_note || 'Sob orçamento');
  return `<article class="row${it.available ? '' : ' off'}" data-row="${esc(it.id)}">
    <div class="row__img" data-edit="${esc(it.id)}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" />` : '<span class="jp">寿</span>'}</div>
    <div class="row__main" data-edit="${esc(it.id)}">
      <div class="row__name">${esc(it.name)}</div>
      <div class="row__meta"><b>${price}</b>${it.pieces ? `<span>${it.pieces} pç</span>` : ''}${it.featured ? '<span class="mini mini--star">Destaque</span>' : ''}${it.made_to_order ? '<span class="mini">Encomenda</span>' : ''}${it.available ? '' : '<span class="mini mini--off">Esgotado</span>'}</div>
    </div>
    <div class="row__side">
      <label class="switch switch--mini" title="Disponível hoje"><input type="checkbox" data-toggle-avail="${esc(it.id)}" ${it.available ? 'checked' : ''} aria-label="${esc(it.name)} disponível" /><span></span></label>
      ${filtering ? '' : `<div class="order"><button type="button" data-move="${esc(it.id)}" data-dir="-1" aria-label="Subir" ${first ? 'disabled' : ''}>${ICON.up}</button><button type="button" data-move="${esc(it.id)}" data-dir="1" aria-label="Descer" ${last ? 'disabled' : ''}>${ICON.down}</button></div>`}
      <button class="row__edit" type="button" data-edit="${esc(it.id)}" aria-label="Editar ${esc(it.name)}">${ICON.edit}</button>
    </div>
  </article>`;
}

$('[data-filter-q]').addEventListener('input', renderItems);
$('[data-filter-cat]').addEventListener('change', renderItems);

$('[data-items]').addEventListener('click', async (e) => {
  const move = e.target.closest('[data-move]');
  if (move) {
    const id = move.dataset.move;
    const dir = Number(move.dataset.dir);
    const it = data.items.find((x) => x.id === id);
    const siblings = data.items.filter((x) => (x.category_id || null) === (it.category_id || null));
    const idx = siblings.indexOf(it);
    const other = siblings[idx + dir];
    if (!other) return;
    const order = [...data.items];
    const a = order.indexOf(it);
    const b = order.indexOf(other);
    [order[a], order[b]] = [order[b], order[a]];
    data.items = order.map((x, pos) => ({ ...x, position: pos }));
    renderItems();
    await guard(() => store.reorder('items', data.items.map((x) => x.id)));
    return;
  }
  const edit = e.target.closest('[data-edit]');
  if (edit) openEditor(edit.dataset.edit);
});

$('[data-items]').addEventListener('change', async (e) => {
  const t = e.target.closest('[data-toggle-avail]');
  if (!t) return;
  const it = data.items.find((x) => x.id === t.dataset.toggleAvail);
  const updated = { ...it, available: t.checked };
  try {
    const saved = await guard(() => store.saveItem(updated), t.checked ? `${it.name} disponível` : `${it.name} marcado como esgotado`);
    data.items = data.items.map((x) => (x.id === saved.id ? saved : x));
    renderItems();
  } catch { t.checked = !t.checked; }
});

/* ---------------- editor de prato ---------------- */
const editor = $('[data-editor]');
const form = $('[data-editor-form]');
let editing = null;      // prato aberto
let newPhoto = null;     // { blob, url } foto nova ainda não enviada
let removePhoto = false;
let badges = [];

function parsePrice(v) {
  const s = String(v || '').replace(/[^\d,.-]/g, '').trim();
  if (!s) return null;
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
}
const priceInput = (n) => (typeof n === 'number' ? n.toFixed(2).replace('.', ',') : '');

function setPreview(url) {
  const p = $('[data-photo-preview]');
  p.innerHTML = url ? `<img src="${esc(url)}" alt="Foto do prato" />` : '<span class="jp">寿司</span>';
  $('[data-photo-remove]').hidden = !url;
  $('[data-photo-label]').textContent = url ? 'Trocar foto' : 'Escolher foto';
}

function renderBadges() {
  const all = [...new Set([...PRESET_BADGES, ...badges])];
  $('[data-badges]').innerHTML = all.map((b) => `<button type="button" data-badge="${esc(b)}" aria-pressed="${badges.includes(b)}">${esc(b)}</button>`).join('');
}

function openEditor(id) {
  editing = id ? data.items.find((x) => x.id === id) : null;
  const it = editing || { name: '', description: '', price: null, price_note: '', pieces: null, image_url: '', badges: [], available: true, featured: false, made_to_order: false, category_id: $('[data-filter-cat]').value || data.categories[0]?.id || null };
  newPhoto = null;
  removePhoto = false;
  badges = [...it.badges];
  $('[data-editor-title]').textContent = editing ? 'Editar prato' : 'Novo prato';
  $('[data-editor-cats]').innerHTML = `<option value="">Sem categoria</option>${data.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}`;
  form.name.value = it.name;
  form.category_id.value = it.category_id || '';
  form.pieces.value = it.pieces ?? '';
  form.price.value = priceInput(it.price);
  form.price_note.value = it.price_note || '';
  form.description.value = it.description || '';
  form.available.checked = it.available;
  form.featured.checked = it.featured;
  form.made_to_order.checked = it.made_to_order;
  $('[data-desc-count]').textContent = `${form.description.value.length}/600`;
  $('[data-editor-delete]').hidden = !editing;
  setPreview(safeImg(it.image_url));
  renderBadges();
  editor.showModal();
  editor.querySelector('.editor__body').scrollTop = 0;
}

function closeEditor() {
  if (newPhoto) URL.revokeObjectURL(newPhoto.url);
  newPhoto = null;
  editor.close();
}

$('[data-new-item]').addEventListener('click', () => openEditor(null));
$('[data-editor-close]').addEventListener('click', closeEditor);
editor.addEventListener('cancel', (e) => { e.preventDefault(); closeEditor(); });
form.description.addEventListener('input', () => { $('[data-desc-count]').textContent = `${form.description.value.length}/600`; });

$('[data-photo-input]').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const prev = $('[data-photo-preview]');
  prev.classList.add('busy');
  try {
    const blob = await compressImage(file);
    if (newPhoto) URL.revokeObjectURL(newPhoto.url);
    newPhoto = { blob, url: URL.createObjectURL(blob) };
    removePhoto = false;
    setPreview(newPhoto.url);
  } catch (ex) {
    toast(ex.message, 'error');
  } finally {
    prev.classList.remove('busy');
  }
});
$('[data-photo-remove]').addEventListener('click', () => {
  if (newPhoto) URL.revokeObjectURL(newPhoto.url);
  newPhoto = null;
  removePhoto = true;
  setPreview('');
});

$('[data-badges]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-badge]');
  if (!b) return;
  const v = b.dataset.badge;
  badges = badges.includes(v) ? badges.filter((x) => x !== v) : [...badges, v];
  renderBadges();
});
function addCustomBadge() {
  const inp = $('[data-badge-input]');
  const v = inp.value.trim();
  if (!v) return;
  if (!badges.includes(v)) badges.push(v);
  inp.value = '';
  renderBadges();
}
$('[data-badge-add]').addEventListener('click', addCustomBadge);
$('[data-badge-input]').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomBadge(); } });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = form.name.value.trim();
  if (!name) { toast('Dê um nome para o prato.', 'error'); form.name.focus(); return; }
  const price = parsePrice(form.price.value);
  if (Number.isNaN(price)) { toast('Preço inválido. Use só números, ex.: 29,90', 'error'); form.price.focus(); return; }
  const pieces = form.pieces.value.trim() ? parseInt(digits(form.pieces.value), 10) : null;

  const btn = $('[data-editor-save]');
  btn.disabled = true;
  $('span', btn).textContent = newPhoto ? 'Enviando foto…' : 'Salvando…';
  try {
    const old = editing?.image_url || '';
    let image_url = old;
    if (newPhoto) image_url = await guard(() => store.uploadImage(newPhoto.blob));
    else if (removePhoto) image_url = '';
    const item = {
      ...(editing || {}),
      id: editing?.id,
      name,
      category_id: form.category_id.value || null,
      pieces: Number.isFinite(pieces) ? pieces : null,
      price,
      price_note: form.price_note.value.trim(),
      description: form.description.value.trim(),
      badges,
      available: form.available.checked,
      featured: form.featured.checked,
      made_to_order: form.made_to_order.checked,
      image_url,
    };
    const saved = await guard(() => store.saveItem(item), editing ? 'Prato atualizado' : 'Prato criado');
    if (old && old !== image_url) store.removeImage(old).catch(() => {});
    const i = data.items.findIndex((x) => x.id === saved.id);
    if (i >= 0) data.items[i] = saved; else data.items.push(saved);
    closeEditor();
    renderItems();
  } catch { /* o aviso já apareceu */ } finally {
    btn.disabled = false;
    $('span', btn).textContent = 'Salvar prato';
  }
});

$('[data-editor-delete]').addEventListener('click', async () => {
  if (!editing) return;
  if (!confirm(`Excluir “${editing.name}” do cardápio? Isso não tem volta.`)) return;
  try {
    await guard(() => store.deleteItem(editing.id, editing.image_url), 'Prato excluído');
    data.items = data.items.filter((x) => x.id !== editing.id);
    closeEditor();
    renderItems();
  } catch { /* aviso já mostrado */ }
});

/* ---------------- categorias ---------------- */
function renderCats() {
  const el = $('[data-cats]');
  if (!data.categories.length) { el.innerHTML = '<li class="empty" style="display:block">Nenhuma categoria ainda.</li>'; return; }
  el.innerHTML = data.categories.map((c, i) => {
    const n = data.items.filter((it) => it.category_id === c.id).length;
    return `<li data-cat="${esc(c.id)}">
      <div class="order"><button type="button" data-cat-move="-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>${ICON.up}</button><button type="button" data-cat-move="1" aria-label="Descer" ${i === data.categories.length - 1 ? 'disabled' : ''}>${ICON.down}</button></div>
      <input value="${esc(c.name)}" maxlength="40" aria-label="Nome da categoria" data-cat-name />
      <span class="count">${n} ${n === 1 ? 'prato' : 'pratos'}</span>
      <button class="del" type="button" data-cat-del aria-label="Excluir categoria">${ICON.trash}</button>
    </li>`;
  }).join('');
}

$('[data-cats]').addEventListener('click', async (e) => {
  const li = e.target.closest('[data-cat]');
  if (!li) return;
  const id = li.dataset.cat;
  const move = e.target.closest('[data-cat-move]');
  if (move) {
    const i = data.categories.findIndex((c) => c.id === id);
    const j = i + Number(move.dataset.catMove);
    if (j < 0 || j >= data.categories.length) return;
    const list = [...data.categories];
    [list[i], list[j]] = [list[j], list[i]];
    data.categories = list.map((c, pos) => ({ ...c, position: pos }));
    renderCats();
    await guard(() => store.reorder('categories', data.categories.map((c) => c.id)));
    return;
  }
  if (e.target.closest('[data-cat-del]')) {
    const c = data.categories.find((x) => x.id === id);
    const n = data.items.filter((it) => it.category_id === id).length;
    const msg = n ? `Excluir “${c.name}”? Os ${n} pratos dela vão para “Sem categoria” (não somem do sistema, mas saem do cardápio até você escolher outra categoria).` : `Excluir a categoria “${c.name}”?`;
    if (!confirm(msg)) return;
    await guard(() => store.deleteCategory(id), 'Categoria excluída');
    await reload();
  }
});

$('[data-cats]').addEventListener('change', async (e) => {
  if (!e.target.matches('[data-cat-name]')) return;
  const id = e.target.closest('[data-cat]').dataset.cat;
  const name = e.target.value.trim();
  const c = data.categories.find((x) => x.id === id);
  if (!name) { e.target.value = c.name; return; }
  await guard(() => store.saveCategory({ ...c, name }), 'Nome salvo');
  c.name = name;
  renderFilterCats();
});

$('[data-cat-new]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = e.currentTarget.name.value.trim();
  if (!name) return;
  const saved = await guard(() => store.saveCategory({ name }), 'Categoria criada');
  data.categories.push(saved);
  e.currentTarget.reset();
  renderCats();
  renderFilterCats();
});

/* ---------------- ajustes ---------------- */
const sForm = $('[data-settings]');
let days = [];

function renderDays() {
  const order = [1, 2, 3, 4, 5, 6, 0];
  $('[data-days]').innerHTML = order.map((d) => `<button type="button" data-day="${d}" aria-pressed="${days.includes(d)}">${DAY_SHORT[d]}</button>`).join('');
}

function currentSettingsFromForm() {
  const v = (k) => sForm.elements[k].value.trim();
  let wa = digits(v('whatsapp'));
  if (wa.length === 10 || wa.length === 11) wa = `55${wa}`;
  return {
    status: sForm.elements.status.value || 'auto',
    schedule: { days: [...days].sort(), open: v('open') || '18:00', close: v('close') || '23:00' },
    whatsapp: wa,
    instagram: v('instagram').replace(/^@/, ''),
    city: v('city'),
    delivery_area: v('delivery_area'),
    delivery_fee: v('delivery_fee'),
    payment: v('payment'),
    min_order: v('min_order'),
    notice: v('notice'),
  };
}

function updateStatusPreview() {
  const s = { ...data.settings, ...currentSettingsFromForm() };
  const st = openState(s);
  $('[data-status-preview]').textContent = `No site agora: “${st.label}” · ${hoursText(s)}`;
}

function fillSettings() {
  const s = data.settings;
  [...sForm.elements.status].forEach((r) => { r.checked = r.value === (s.status || 'auto'); });
  days = (s.schedule?.days || []).map(Number);
  renderDays();
  sForm.elements.open.value = s.schedule?.open || '18:00';
  sForm.elements.close.value = s.schedule?.close || '23:00';
  sForm.elements.whatsapp.value = formatPhone(s.whatsapp);
  ['instagram', 'city', 'delivery_area', 'delivery_fee', 'payment', 'min_order', 'notice'].forEach((k) => { sForm.elements[k].value = s[k] || ''; });
  updateStatusPreview();
}

$('[data-days]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-day]');
  if (!b) return;
  const d = Number(b.dataset.day);
  days = days.includes(d) ? days.filter((x) => x !== d) : [...days, d];
  renderDays();
  updateStatusPreview();
});
sForm.addEventListener('input', updateStatusPreview);
sForm.addEventListener('change', updateStatusPreview);

sForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const s = currentSettingsFromForm();
  if (s.whatsapp.length < 12 || s.whatsapp.length > 13) { toast('Confira o WhatsApp: DDD + número, ex.: (69) 99922-2717', 'error'); sForm.elements.whatsapp.focus(); return; }
  const btn = $('button[type=submit]', sForm);
  btn.disabled = true;
  try {
    data.settings = await guard(() => store.saveSettings(s), 'Ajustes salvos. Já estão no site!');
    fillSettings();
  } catch { /* aviso já mostrado */ } finally { btn.disabled = false; }
});

/* ---------------- senha ---------------- */
$('[data-password]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const pw = f.elements.pw.value;
  if (pw.length < 8) { toast('A senha precisa ter pelo menos 8 caracteres.', 'error'); f.elements.pw.focus(); return; }
  if (pw !== f.elements.pw2.value) { toast('As duas senhas não são iguais.', 'error'); f.elements.pw2.focus(); return; }
  const btn = $('button[type=submit]', f);
  btn.disabled = true;
  try {
    await guard(() => store.changePassword(pw), 'Senha trocada. Use a nova no próximo login.');
    f.reset();
  } catch { /* aviso já mostrado */ } finally { btn.disabled = false; }
});

/* ---------------- início ---------------- */
(async function start() {
  try {
    store = await createAdminStore();
    const session = await store.getSession();
    if (session) await showApp(session);
    else showLogin();
    store.onAuthChange((s) => { if (!s && !$('[data-app]').hidden && store.mode !== 'demo') showLogin(); });
  } catch (e) {
    console.error(e);
    $('[data-boot]').innerHTML = `<p style="padding:24px;text-align:center">Não consegui abrir o painel: ${esc(e.message)}</p>`;
  }
})();
