insert into public.categories (slug, name_gu, name_en, icon, sort_order) values
  ('gujarat',       'ગુજરાત',         'Gujarat',        '🗺️', 2),
  ('national',      'રાષ્ટ્રીય',       'National',       '🇮🇳', 3),
  ('international', 'આંતરરાષ્ટ્રીય',   'International',  '🌐', 4),
  ('entertainment', 'મનોરંજન',        'Entertainment',  '🎬', 5),
  ('sports',        'રમતગમત',         'Sports',         '🏏', 6),
  ('lifestyle',     'જીવનશૈલી',       'Lifestyle',      '❤️', 7),
  ('business',      'વ્યવસાય',        'Business',       '💹', 8),
  ('technology',    'ટેકનોલોજી',      'Technology',     '💻', 9),
  ('gk',            'જનરલ નોલેજ',    'GK',             '💡', 10)
on conflict (slug) do nothing;

insert into public.site_settings (key, value) values
  ('payment_qr', '{"path": null, "amount": "", "upi_id": "", "note_gu": "", "note_en": ""}'),
  ('featured_slots', '[]'),
  ('page_about', '{"title_gu": "અમારા વિશે", "title_en": "About us", "body_gu": "<p>RepublicIndiaToday ગુજરાત અને દેશના સમાચાર આપે છે.</p>", "body_en": "<p>RepublicIndiaToday brings you news from Gujarat and across India.</p>"}'),
  ('page_contact', '{"title_gu": "સંપર્ક", "title_en": "Contact", "body_gu": "<p>ઇમેઇલ: contact@republicindiatoday.co</p>", "body_en": "<p>Email: contact@republicindiatoday.co</p>"}')
on conflict (key) do nothing;
