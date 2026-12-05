grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

grant select, insert, update, delete on public.categories, public.site_settings to anon, authenticated;

grant select, delete on public.articles, public.profiles to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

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
