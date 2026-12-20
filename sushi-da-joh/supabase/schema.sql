-- Sushi da Joh · banco de dados
-- Cole tudo isto no Supabase: SQL Editor > New query > Run.
-- Pode rodar de novo sem medo: o script não apaga dados.

create extension if not exists pgcrypto;

-- Categorias do cardápio
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- Pratos
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '' check (char_length(description) <= 600),
  price numeric(10,2) check (price is null or price >= 0),
  price_note text not null default '',
  pieces int check (pieces is null or pieces >= 0),
  image_url text not null default '',
  badges text[] not null default '{}',
  available boolean not null default true,
  featured boolean not null default false,
  made_to_order boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists items_category_idx on public.items(category_id);

-- Configurações (uma linha só, id = 1)
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.settings (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- Quem pode editar (só os usuários listados aqui)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists items_touch on public.items;
create trigger items_touch before update on public.items
  for each row execute function public.touch_updated_at();
drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- Segurança: todo mundo lê, só admin escreve
alter table public.categories enable row level security;
alter table public.items enable row level security;
alter table public.settings enable row level security;
alter table public.admins enable row level security;

drop policy if exists "leitura publica" on public.categories;
create policy "leitura publica" on public.categories for select using (true);
drop policy if exists "admin escreve" on public.categories;
create policy "admin escreve" on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "leitura publica" on public.items;
create policy "leitura publica" on public.items for select using (true);
drop policy if exists "admin escreve" on public.items;
create policy "admin escreve" on public.items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "leitura publica" on public.settings;
create policy "leitura publica" on public.settings for select using (true);
drop policy if exists "admin escreve" on public.settings;
create policy "admin escreve" on public.settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin ve admins" on public.admins;
create policy "admin ve admins" on public.admins for select to authenticated
  using (public.is_admin());

-- Fotos: bucket público "cardapio", só admin envia/apaga
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cardapio', 'cardapio', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- O Supabase só apaga/substitui arquivos que o usuário consegue "ler" pela API.
drop policy if exists "cardapio admin le" on storage.objects;
create policy "cardapio admin le" on storage.objects for select to authenticated
  using (bucket_id = 'cardapio' and public.is_admin());
drop policy if exists "cardapio admin envia" on storage.objects;
create policy "cardapio admin envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'cardapio' and public.is_admin());
drop policy if exists "cardapio admin atualiza" on storage.objects;
create policy "cardapio admin atualiza" on storage.objects for update to authenticated
  using (bucket_id = 'cardapio' and public.is_admin());
drop policy if exists "cardapio admin apaga" on storage.objects;
create policy "cardapio admin apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'cardapio' and public.is_admin());

-- ============================================================
-- PASSO FINAL (depois de criar o usuário da dona em
-- Authentication > Users > Add user): troque o e-mail abaixo e rode só esta linha.
--
-- insert into public.admins (user_id)
--   select id from auth.users where email = 'EMAIL-DA-DONA@exemplo.com'
--   on conflict do nothing;
-- ============================================================
