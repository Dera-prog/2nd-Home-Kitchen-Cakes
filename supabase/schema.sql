-- 2nd Home Kitchen & Cakes — Supabase setup
-- Paste into Supabase → SQL Editor → Run. Safe to run more than once.

-- ---------------------------------------------------------------------------
-- Reviews (the table already exists in this project; this hardens it)
-- ---------------------------------------------------------------------------
alter table public.reviews enable row level security;

alter table public.reviews alter column id set default gen_random_uuid();
alter table public.reviews alter column created_at set default now();
alter table public.reviews alter column name set not null;
alter table public.reviews alter column rating set not null;
alter table public.reviews alter column comment set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.reviews'::regclass and conname = 'reviews_rating_range'
  ) then
    alter table public.reviews
      add constraint reviews_rating_range check (rating between 1 and 5);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.reviews'::regclass and conname = 'reviews_name_length'
  ) then
    alter table public.reviews
      add constraint reviews_name_length check (char_length(btrim(name)) between 1 and 80);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.reviews'::regclass and conname = 'reviews_comment_length'
  ) then
    alter table public.reviews
      add constraint reviews_comment_length check (char_length(btrim(comment)) between 1 and 600);
  end if;
end $$;

-- Default Supabase grants may include update/delete; the site never needs them.
revoke all on public.reviews from anon, authenticated;
grant select, insert on public.reviews to anon, authenticated;

drop policy if exists "reviews are public" on public.reviews;
create policy "reviews are public"
  on public.reviews for select
  to anon, authenticated
  using (true);

drop policy if exists "visitors can add a review" on public.reviews;
create policy "visitors can add a review"
  on public.reviews for insert
  to anon, authenticated
  with check (
    char_length(btrim(name)) between 1 and 80
    and char_length(btrim(comment)) between 1 and 600
    and rating between 1 and 5
  );

-- ---------------------------------------------------------------------------
-- Orders (written by the order page; read in the dashboard only)
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  ref text primary key,
  name text not null,
  phone text not null,
  email text,
  address text not null,
  needed_date text,
  needed_time text,
  notes text,
  items jsonb not null default '[]'::jsonb,
  customs jsonb not null default '[]'::jsonb,
  total integer not null default 0,
  status text not null default 'new'
);

alter table public.orders enable row level security;

revoke all on public.orders from anon, authenticated;
grant insert on public.orders to anon, authenticated;

drop policy if exists "visitors can place an order" on public.orders;
create policy "visitors can place an order"
  on public.orders for insert
  to anon, authenticated
  with check (
    char_length(btrim(ref)) between 1 and 40
    and char_length(btrim(name)) between 1 and 80
    and char_length(btrim(phone)) between 1 and 40
    and char_length(btrim(address)) between 1 and 300
  );

-- ---------------------------------------------------------------------------
-- Menu items (drives the menu page lists; order form stays in markup)
-- ---------------------------------------------------------------------------
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('breakfast', 'lunch', 'nigerian', 'dinner')),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (section, name)
);

alter table public.menu_items enable row level security;

revoke all on public.menu_items from anon, authenticated;
grant select on public.menu_items to anon, authenticated;

drop policy if exists "menu items are public" on public.menu_items;
create policy "menu items are public"
  on public.menu_items for select
  to anon, authenticated
  using (is_active);

insert into public.menu_items (section, name, sort_order) values
  ('breakfast', 'English breakfast — eggs, sausages, toast and baked beans.', 1),
  ('breakfast', 'Nigerian breakfast — pap, akara, yam and egg sauce.', 2),
  ('lunch', 'Jollof rice with grilled chicken and plantain.', 1),
  ('lunch', 'Fried rice with assorted protein.', 2),
  ('lunch', 'Chicken wrap with grilled chicken and vegetables.', 3),
  ('lunch', 'Coconut rice with fish or chicken.', 4),
  ('lunch', 'Ofada rice with ayamase sauce.', 5),
  ('nigerian', 'Jollof rice and fried rice.', 1),
  ('nigerian', 'Ofada rice and ayamase.', 2),
  ('nigerian', 'Egusi, efo riro and ogbono soup.', 3),
  ('nigerian', 'Pounded yam, amala, eba and semovita.', 4),
  ('nigerian', 'Ewedu, gbegiri and nsala (white soup).', 5),
  ('nigerian', 'Pepper soup and assorted meats.', 6),
  ('nigerian', 'Catfish pepper soup with scent leaf.', 7),
  ('nigerian', 'Native rice and traditional beans dishes.', 8),
  ('dinner', 'Grilled chicken with seasoned potatoes.', 1),
  ('dinner', 'Stir-fried noodles with vegetables and protein.', 2),
  ('dinner', 'Rice dishes with assorted proteins.', 3),
  ('dinner', 'Traditional Nigerian soups and swallow.', 4),
  ('dinner', 'Grilled fish with accompanying sides.', 5)
on conflict (section, name) do nothing;
