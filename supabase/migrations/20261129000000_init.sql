create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'reporter' check (role in ('reporter', 'admin')),
  name text not null default '',
  mobile text not null default '',
  email text not null default '',
  city text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'suspended')),
  rejection_reason text,
  payment_screenshot_path text,
  payment_submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_gu text not null,
  name_en text not null,
  icon text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.articles (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_name text not null default '',
  category_id bigint references public.categories (id) on delete set null,
  language text not null default 'gu' check (language in ('gu', 'en')),
  title text not null check (char_length(title) between 3 and 300),
  slug text not null default '',
  summary text not null default '' check (char_length(summary) <= 600),
  body text not null default '',
  cover_image_path text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  featured_requested boolean not null default false,
  is_featured boolean not null default false,
  is_breaking boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    setweight(to_tsvector('simple'::regconfig, coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(summary, '')), 'B') ||
    setweight(to_tsvector('simple'::regconfig,
      regexp_replace(coalesce(body, ''), '<[^>]*>', ' ', 'g')), 'C')
  ) stored
);

create index articles_feed_idx on public.articles (language, status, published_at desc);
create index articles_category_idx on public.articles (category_id, status, published_at desc);
create index articles_author_idx on public.articles (author_id, updated_at desc);
create index articles_search_idx on public.articles using gin (search);

create table public.site_settings (
  key text primary key,
  value jsonb not null default 'null'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin' and status <> 'suspended'
  );
$$;

create or replace function public.is_approved_reporter()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and status = 'approved'
  );
$$;

create or replace function public.is_trusted_context()
returns boolean
language sql stable set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      or (auth.uid() is null and current_user in ('postgres', 'supabase_admin'));
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_approved_reporter() from public;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_approved_reporter() to anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name, mobile, city)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'name', ''), 120),
    left(coalesce(new.raw_user_meta_data ->> 'mobile', ''), 20),
    left(coalesce(new.raw_user_meta_data ->> 'city', ''), 80)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.guard_profile_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.updated_at := now();

  if public.is_trusted_context() or public.is_admin() then
    if new.id = auth.uid() and (new.role <> 'admin' or new.status = 'suspended') then
      raise exception 'admins cannot demote or suspend themselves';
    end if;
    return new;
  end if;

  if new.id is distinct from old.id
     or new.role is distinct from old.role
     or new.status is distinct from old.status
     or new.rejection_reason is distinct from old.rejection_reason
     or new.email is distinct from old.email
     or new.created_at is distinct from old.created_at
     or new.payment_submitted_at is distinct from old.payment_submitted_at then
    raise exception 'not allowed to change protected profile fields'
      using errcode = '42501';
  end if;

  if new.payment_screenshot_path is distinct from old.payment_screenshot_path then
    if old.status not in ('pending', 'rejected') then
      raise exception 'payment screenshot can only be changed while pending or rejected'
        using errcode = '42501';
    end if;
    if new.payment_screenshot_path is null
       or new.payment_screenshot_path not like (auth.uid()::text || '/%') then
      raise exception 'invalid screenshot path' using errcode = '42501';
    end if;
    new.status := 'pending';
    new.rejection_reason := null;
    new.payment_submitted_at := now();
  end if;

  return new;
end;
$$;

create trigger guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

create or replace function public.sync_author_name()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.name is distinct from old.name then
    update public.articles set author_name = new.name where author_id = new.id;
  end if;
  return new;
end;
$$;

create trigger sync_author_name
  after update of name on public.profiles
  for each row execute function public.sync_author_name();

create or replace function public.slugify(input text)
returns text
language sql immutable
as $$
  select coalesce(nullif(
    left(trim(both '-' from regexp_replace(lower(coalesce(input, '')),
      '[^[:alnum:]ઁ-૿]+', '-', 'g')), 80),
    ''), 'news');
$$;

create or replace function public.prepare_article()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  privileged boolean := public.is_trusted_context() or public.is_admin();
begin
  new.updated_at := now();
  new.slug := public.slugify(new.title);

  if tg_op = 'INSERT' then
    new.created_at := now();
    if not privileged then
      new.is_featured := false;
      new.is_breaking := false;
    end if;
  else
    new.created_at := old.created_at;
    if not privileged then
      new.author_id := old.author_id;
      new.is_featured := old.is_featured;
      new.is_breaking := old.is_breaking;
    end if;
  end if;

  select coalesce(p.name, '') into new.author_name
  from public.profiles p where p.id = new.author_id;

  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;

  return new;
end;
$$;

create trigger prepare_article
  before insert or update on public.articles
  for each row execute function public.prepare_article();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.articles enable row level security;
alter table public.site_settings enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: admin read" on public.profiles
  for select to authenticated using ((select public.is_admin()));
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "profiles: admin update" on public.profiles
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "profiles: admin delete" on public.profiles
  for delete to authenticated using ((select public.is_admin()));

create policy "categories: public read" on public.categories
  for select to anon, authenticated using (true);
create policy "categories: admin write" on public.categories
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "articles: public read published" on public.articles
  for select to anon, authenticated using (status = 'published');
create policy "articles: author read own" on public.articles
  for select to authenticated using (author_id = (select auth.uid()));
create policy "articles: admin read" on public.articles
  for select to authenticated using ((select public.is_admin()));

create policy "articles: approved reporter insert own" on public.articles
  for insert to authenticated
  with check (author_id = (select auth.uid()) and (select public.is_approved_reporter()));
create policy "articles: approved reporter update own" on public.articles
  for update to authenticated
  using (author_id = (select auth.uid()) and (select public.is_approved_reporter()))
  with check (author_id = (select auth.uid()) and (select public.is_approved_reporter()));
create policy "articles: approved reporter delete own" on public.articles
  for delete to authenticated
  using (author_id = (select auth.uid()) and (select public.is_approved_reporter()));

create policy "articles: admin insert" on public.articles
  for insert to authenticated with check ((select public.is_admin()));
create policy "articles: admin update" on public.articles
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "articles: admin delete" on public.articles
  for delete to authenticated using ((select public.is_admin()));

create policy "settings: public read" on public.site_settings
  for select to anon, authenticated using (true);
create policy "settings: admin write" on public.site_settings
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

revoke insert, update on public.articles from anon, authenticated;
grant insert (category_id, language, title, summary, body, cover_image_path, status,
              featured_requested, is_featured, is_breaking, author_id)
  on public.articles to authenticated;
grant update (category_id, language, title, summary, body, cover_image_path, status,
              featured_requested, is_featured, is_breaking, published_at)
  on public.articles to authenticated;

revoke insert, update on public.profiles from anon, authenticated;
grant update (name, mobile, city, payment_screenshot_path, status, rejection_reason, role)
  on public.profiles to authenticated;

create or replace function public.search_articles(q text, lang text, lim int default 30)
returns setof public.articles
language sql stable security invoker set search_path = ''
as $$
  select a.*
  from public.articles a
  where a.status = 'published'
    and a.language = lang
    and (
      a.search @@ websearch_to_tsquery('simple'::regconfig, q)
      or a.title ilike '%' || replace(replace(q, '%', ''), '_', '') || '%'
    )
  order by ts_rank(a.search, websearch_to_tsquery('simple'::regconfig, q)) desc,
           a.published_at desc
  limit least(greatest(lim, 1), 50);
$$;

grant execute on function public.search_articles(text, text, int) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('payment-screenshots', 'payment-screenshots', false, 5242880,
     array['image/jpeg', 'image/png', 'image/webp']),
  ('article-images', 'article-images', true, 5242880,
     array['image/jpeg', 'image/png', 'image/webp']),
  ('site-assets', 'site-assets', true, 5242880,
     array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "payment: owner upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-screenshots'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "payment: admin read" on storage.objects
  for select to authenticated
  using (bucket_id = 'payment-screenshots' and (select public.is_admin()));
create policy "payment: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'payment-screenshots' and (select public.is_admin()));

create policy "article-images: reporter upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'article-images'
    and (
      (select public.is_admin())
      or ((select public.is_approved_reporter())
          and (storage.foldername(name))[1] = (select auth.uid())::text)
    )
  );
create policy "article-images: owner or admin read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'article-images'
    and ((select public.is_admin()) or owner_id = (select auth.uid())::text)
  );
create policy "article-images: owner or admin delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'article-images'
    and ((select public.is_admin())
         or ((select public.is_approved_reporter()) and owner_id = (select auth.uid())::text))
  );

create policy "site-assets: admin write" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-assets' and (select public.is_admin()));
create policy "site-assets: admin read" on storage.objects
  for select to authenticated
  using (bucket_id = 'site-assets' and (select public.is_admin()));
create policy "site-assets: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-assets' and (select public.is_admin()));
