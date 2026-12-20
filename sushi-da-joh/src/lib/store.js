// Camada de dados do site e do painel.
// - Com Supabase configurado: lê e grava no banco (Postgres + Storage).
// - Sem Supabase: "modo demonstração", salva no localStorage do navegador.

import { SUPABASE_URL, SUPABASE_KEY, IS_DEMO, BUCKET } from '../config.js';
import { DEFAULT_SETTINGS, SEED_CATEGORIES, SEED_ITEMS } from '../data/seed.js';

const LOCAL_KEY = 'sdj:data:v1';

const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0);

export function normalizeItem(it) {
  return {
    id: it.id,
    category_id: it.category_id ?? null,
    name: it.name ?? '',
    description: it.description ?? '',
    price: it.price === null || it.price === undefined || it.price === '' ? null : Number(it.price),
    price_note: it.price_note ?? '',
    pieces: it.pieces === null || it.pieces === undefined || it.pieces === '' ? null : Number(it.pieces),
    image_url: it.image_url ?? '',
    badges: Array.isArray(it.badges) ? it.badges : [],
    available: it.available !== false,
    featured: !!it.featured,
    made_to_order: !!it.made_to_order,
    position: Number(it.position ?? 0),
  };
}

function withDefaults(data) {
  return {
    categories: [...(data.categories || [])].sort(byPosition),
    items: (data.items || []).map(normalizeItem).sort(byPosition),
    settings: {
      ...DEFAULT_SETTINGS,
      ...(data.settings || {}),
      schedule: { ...DEFAULT_SETTINGS.schedule, ...((data.settings || {}).schedule || {}) },
    },
  };
}

export function seedData() {
  return withDefaults({ categories: SEED_CATEGORIES, items: SEED_ITEMS, settings: DEFAULT_SETTINGS });
}

/* ---------------- modo demonstração (localStorage) ---------------- */

function readLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) return withDefaults(JSON.parse(raw));
  } catch (e) {
    console.warn('Não consegui ler os dados locais', e);
  }
  return seedData();
}

function writeLocal(data) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
  } catch (e) {
    if (e && (e.name === 'QuotaExceededError' || e.code === 22)) {
      throw new Error('O armazenamento do navegador encheu. No modo demonstração as fotos ficam no navegador; conecte o Supabase para publicar de verdade.');
    }
    throw e;
  }
}

const uid = () =>
  (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`);

/* ---------------- leitura pública ---------------- */

async function rest(path) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    // só no cabeçalho apikey: as chaves novas (sb_publishable_...) não são JWT e dão erro no Authorization
    headers: { apikey: SUPABASE_KEY },
    signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(9000) : undefined,
  });
  if (!res.ok) throw new Error(`Supabase respondeu ${res.status}`);
  return res.json();
}

const CACHE_KEY = 'sdj:cache:v1';

/**
 * Dados do cardápio para o site público. Nunca falha: se o Supabase não responder,
 * usa a última versão real que este aparelho viu. Nunca mostra o cardápio de exemplo
 * (com preços provisórios) no site publicado.
 */
export async function loadPublicData() {
  if (IS_DEMO) return { ...readLocal(), source: 'demo' };
  try {
    const [categories, items, settingsRows] = await Promise.all([
      rest('categories?select=*&order=position.asc'),
      rest('items?select=*&order=position.asc'),
      rest('settings?select=data&id=eq.1'),
    ]);
    const raw = { categories, items, settings: settingsRows[0]?.data || {} };
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(raw)); } catch { /* sem espaço */ }
    return { ...withDefaults(raw), source: 'supabase' };
  } catch (e) {
    console.error('Falha ao carregar o cardápio do Supabase.', e);
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (cached) return { ...withDefaults(cached), source: 'cache' };
    } catch { /* ignora */ }
    return { ...withDefaults({ categories: [], items: [], settings: {} }), source: 'offline' };
  }
}

/* ---------------- painel (leitura e escrita) ---------------- */

function localAdminStore() {
  let data = readLocal();
  const save = () => writeLocal(data);
  return {
    mode: 'demo',
    async getSession() { return { user: { email: 'demo@sushidajoh' } }; },
    async signIn() { return { user: { email: 'demo@sushidajoh' } }; },
    async signOut() {},
    onAuthChange() {},
    async load() { data = readLocal(); return structuredClone(data); },
    async saveItem(item) {
      const it = normalizeItem({ ...item, id: item.id || uid() });
      const i = data.items.findIndex((x) => x.id === it.id);
      if (i >= 0) data.items[i] = it;
      else { it.position = data.items.length ? Math.max(...data.items.map((x) => x.position)) + 1 : 0; data.items.push(it); }
      save();
      return it;
    },
    async deleteItem(id) { data.items = data.items.filter((x) => x.id !== id); save(); },
    async saveCategory(cat) {
      const c = { ...cat, id: cat.id || uid() };
      const i = data.categories.findIndex((x) => x.id === c.id);
      if (i >= 0) data.categories[i] = { ...data.categories[i], ...c };
      else { c.position = data.categories.length; data.categories.push(c); }
      save();
      return c;
    },
    async deleteCategory(id) {
      data.categories = data.categories.filter((x) => x.id !== id);
      data.items = data.items.map((x) => (x.category_id === id ? { ...x, category_id: null } : x));
      save();
    },
    async reorder(table, ids) {
      const list = table === 'categories' ? data.categories : data.items;
      ids.forEach((id, pos) => { const r = list.find((x) => x.id === id); if (r) r.position = pos; });
      list.sort(byPosition);
      save();
    },
    async saveSettings(settings) { data.settings = { ...data.settings, ...settings }; save(); return data.settings; },
    async uploadImage(blob) {
      return await new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result);
        fr.onerror = reject;
        fr.readAsDataURL(blob);
      });
    },
    async removeImage() {},
    async resetDemo() { localStorage.removeItem(LOCAL_KEY); data = readLocal(); },
    async changePassword() { throw new Error('No modo demonstração não há senha.'); },
  };
}

async function supabaseAdminStore() {
  const { createClient } = await import('@supabase/supabase-js');
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  const check = ({ data, error }) => { if (error) throw new Error(traduzErro(error)); return data; };

  const storagePath = (url) => {
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const i = (url || '').indexOf(marker);
    return i >= 0 ? decodeURIComponent(url.slice(i + marker.length)) : null;
  };

  return {
    mode: 'supabase',
    async getSession() {
      const { data } = await sb.auth.getSession();
      if (!data.session) return null;
      const { data: ok, error } = await sb.rpc('is_admin');
      if (error || !ok) { await sb.auth.signOut(); return null; }
      return data.session;
    },
    async signIn(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(traduzErro(error));
      const { data: ok, error: e2 } = await sb.rpc('is_admin');
      if (e2 || !ok) { await sb.auth.signOut(); throw new Error('Esse usuário entrou, mas não está liberado como administrador. Veja o passo 4 do LEIA-ME.'); }
      return data.session;
    },
    async signOut() { await sb.auth.signOut(); },
    async changePassword(password) {
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw new Error(traduzErro(error));
    },
    onAuthChange(cb) { sb.auth.onAuthStateChange((_e, session) => cb(session)); },
    async load() {
      const [cats, items, settings] = await Promise.all([
        sb.from('categories').select('*').order('position'),
        sb.from('items').select('*').order('position'),
        sb.from('settings').select('data').eq('id', 1).maybeSingle(),
      ]);
      return withDefaults({ categories: check(cats), items: check(items), settings: check(settings)?.data || {} });
    },
    async saveItem(item) {
      const row = normalizeItem(item);
      delete row.id;
      if (item.id) return normalizeItem(check(await sb.from('items').update(row).eq('id', item.id).select().single()));
      const { data: last } = await sb.from('items').select('position').order('position', { ascending: false }).limit(1);
      row.position = last && last.length ? last[0].position + 1 : 0;
      return normalizeItem(check(await sb.from('items').insert(row).select().single()));
    },
    async deleteItem(id, imageUrl) {
      check(await sb.from('items').delete().eq('id', id));
      const p = storagePath(imageUrl);
      if (p) await sb.storage.from(BUCKET).remove([p]);
    },
    async saveCategory(cat) {
      const row = { name: cat.name };
      if (cat.id) return check(await sb.from('categories').update(row).eq('id', cat.id).select().single());
      const { data: last } = await sb.from('categories').select('position').order('position', { ascending: false }).limit(1);
      row.position = last && last.length ? last[0].position + 1 : 0;
      return check(await sb.from('categories').insert(row).select().single());
    },
    async deleteCategory(id) { check(await sb.from('categories').delete().eq('id', id)); },
    async reorder(table, ids) {
      const results = await Promise.all(ids.map((id, position) => sb.from(table).update({ position }).eq('id', id)));
      results.forEach(check);
    },
    async saveSettings(settings) {
      const current = check(await sb.from('settings').select('data').eq('id', 1).maybeSingle())?.data || {};
      const data = { ...current, ...settings };
      check(await sb.from('settings').upsert({ id: 1, data }));
      return data;
    },
    async uploadImage(blob) {
      const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
      const path = `itens/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      check(await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false }));
      return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    },
    async removeImage(url) {
      const p = storagePath(url);
      if (p) await sb.storage.from(BUCKET).remove([p]);
    },
  };
}

function traduzErro(error) {
  const msg = (error && (error.message || error.error_description)) || String(error);
  if (/Invalid login credentials/i.test(msg)) return 'E-mail ou senha incorretos.';
  if (/Email not confirmed/i.test(msg)) return 'Esse e-mail ainda não foi confirmado no Supabase.';
  if (/row-level security|permission denied|not authorized/i.test(msg)) return 'Sem permissão para salvar. Entre de novo com a conta da dona.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return 'Sem conexão com a internet. Tente de novo.';
  if (/JWT expired/i.test(msg)) return 'Sua sessão expirou. Entre de novo.';
  if (/different from the old password/i.test(msg)) return 'A nova senha precisa ser diferente da atual.';
  if (/Password should be|weak.?password/i.test(msg)) return 'Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.';
  return msg;
}

export async function createAdminStore() {
  return IS_DEMO ? localAdminStore() : supabaseAdminStore();
}
