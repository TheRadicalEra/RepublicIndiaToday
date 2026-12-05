create or replace function public.search_articles(q text, lang text default null, lim int default 30)
returns setof public.articles
language sql stable security invoker set search_path = ''
as $$
  select a.*
  from public.articles a
  where a.status = 'published'
    and (lang is null or a.language = lang)
    and (
      a.search @@ websearch_to_tsquery('simple'::regconfig, q)
      or a.title ilike '%' || replace(replace(q, '%', ''), '_', '') || '%'
    )
  order by ts_rank(a.search, websearch_to_tsquery('simple'::regconfig, q)) desc,
           a.published_at desc
  limit least(greatest(lim, 1), 50);
$$;

grant execute on function public.search_articles(text, text, int) to anon, authenticated;

create index if not exists articles_published_idx
  on public.articles (status, published_at desc);
drop index if exists public.articles_feed_idx;

update public.articles set language = 'gu' where language <> 'gu';
