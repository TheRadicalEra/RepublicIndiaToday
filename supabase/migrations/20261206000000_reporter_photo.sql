alter table public.profiles add column if not exists photo_path text;
alter table public.articles add column if not exists author_photo_path text;

grant update (photo_path) on public.profiles to authenticated;

create or replace function public.guard_profile_photo()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if public.is_trusted_context() or public.is_admin() then
    return new;
  end if;
  if new.photo_path is distinct from old.photo_path
     and new.photo_path is not null
     and new.photo_path not like ('avatars/' || auth.uid()::text || '/%') then
    raise exception 'invalid photo path' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger guard_profile_photo
  before update of photo_path on public.profiles
  for each row execute function public.guard_profile_photo();

create or replace function public.sync_author_name()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.name is distinct from old.name or new.photo_path is distinct from old.photo_path then
    update public.articles
      set author_name = new.name, author_photo_path = new.photo_path
      where author_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_author_name on public.profiles;
create trigger sync_author_name
  after update of name, photo_path on public.profiles
  for each row execute function public.sync_author_name();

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

  select coalesce(p.name, ''), p.photo_path into new.author_name, new.author_photo_path
  from public.profiles p where p.id = new.author_id;

  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;

  return new;
end;
$$;
