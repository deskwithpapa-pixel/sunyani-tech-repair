-- Broad shop categories for a general online store.
-- Only adds categories that do not exist yet (matched by slug or by name),
-- puts the new ones first, and keeps the existing ones in their current order after them.
with wanted(slug, name, description, icon, sort_order) as (
  values
    ('fashion',              'Fashion',               'Clothing for men, women and kids',          'shirt',         1),
    ('shoes-bags',           'Shoes & Bags',          'Sneakers, sandals, handbags and backpacks', 'footprints',    2),
    ('beauty-personal-care', 'Beauty & Personal Care','Skincare, hair care, fragrance and grooming','sparkles',      3),
    ('kitchen-dining',       'Kitchen & Dining',      'Cookware, small appliances and tableware',  'cooking-pot',   4),
    ('electronics',          'Electronics',           'TVs, audio, computers and gadgets',         'tv',            5),
    ('health-wellness',      'Health & Wellness',     'Everyday health and wellbeing products',    'heart-pulse',   6),
    ('baby-kids',            'Baby & Kids',           'Baby care, kids essentials and school needs','baby',         7),
    ('sports-fitness',       'Sports & Fitness',      'Gym gear, sportswear and outdoor fun',      'dumbbell',      8)
),
new_rows as (
  insert into public.categories (slug, name, description, icon, sort_order)
  select w.slug, w.name, w.description, w.icon, w.sort_order
  from wanted w
  where not exists (
    select 1 from public.categories c
    where c.slug = w.slug or lower(trim(c.name)) = lower(trim(w.name))
  )
  returning id
)
update public.categories c
set sort_order = c.sort_order + 10
where exists (select 1 from new_rows)
  and c.id not in (select id from new_rows);
