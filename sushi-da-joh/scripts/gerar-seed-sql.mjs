// Gera supabase/seed.sql a partir de src/data/seed.js
// Uso: node scripts/gerar-seed-sql.mjs
import { writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { SEED_CATEGORIES, SEED_ITEMS, DEFAULT_SETTINGS } from '../src/data/seed.js';

const q = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => `array[${a.map(q).join(',')}]::text[]`;
const ids = Object.fromEntries(SEED_CATEGORIES.map((c) => [c.id, randomUUID()]));

let sql = `-- Cardápio de EXEMPLO (preços provisórios). Rode depois do schema.sql, uma vez só.\n-- Depois é só editar tudo pelo painel /admin.\n\nbegin;\n\n`;
sql += `insert into public.categories (id, name, position) values\n` +
  SEED_CATEGORIES.map((c) => `  (${q(ids[c.id])}, ${q(c.name)}, ${c.position})`).join(',\n') + ';\n\n';
sql += `insert into public.items (category_id, name, description, price, price_note, pieces, image_url, badges, available, featured, made_to_order, position) values\n` +
  SEED_ITEMS.map((i) => `  (${q(ids[i.category_id])}, ${q(i.name)}, ${q(i.description)}, ${i.price ?? 'null'}, ${q(i.price_note || '')}, ${i.pieces ?? 'null'}, ${q(i.image_url || '')}, ${arr(i.badges || [])}, ${i.available !== false}, ${!!i.featured}, ${!!i.made_to_order}, ${i.position})`).join(',\n') + ';\n\n';
sql += `update public.settings set data = ${q(JSON.stringify(DEFAULT_SETTINGS))}::jsonb where id = 1;\n\ncommit;\n`;
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql);
console.log('supabase/seed.sql gerado');
