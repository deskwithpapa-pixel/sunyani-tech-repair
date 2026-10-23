        ('Modern Lamp', 'modern-lamp', 'HomeDecor', 250, 220, 'Desk lamp', 'home-kitchen', ARRAY['https://images.unsplash.com/photo-1507473885765-e6ed257f78ae'], 15, false)
) AS data(name, slug, brand, price, sale_price, description, cat_slug, images, stock, featured)
JOIN cat_map c ON c.slug = data.cat_slug
ON CONFLICT (slug) DO UPDATE SET 
    price = EXCLUDED.price, 
    stock_quantity = EXCLUDED.stock_quantity,
    images = EXCLUDED.images;
-- Seed Categories
INSERT INTO public.categories (name, slug, description, sort_order, is_active)
VALUES 
  ('Electronics & Tech', 'electronics-tech', 'Smartphones, Laptops, Audio', 1, true),
  ('Tech Repair & Spare Parts', 'tech-repair-parts', 'Replacement Screens, Batteries, Toolkits', 2, true),
  ('Men''s Fashion', 'mens-fashion', 'Shirts, Trousers, Sneakers, Watches', 3, true),
  ('Women''s Fashion', 'womens-fashion', 'Dresses, Handbags, Heels, Jewelry', 4, true),
  ('Health & Beauty', 'health-beauty', 'Fragrances, Skincare', 5, true),
  ('Home & Kitchen', 'home-kitchen', 'Small Appliances, Decor', 6, true)
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

-- Seed Products
WITH cat_map AS (
    SELECT id, slug FROM public.categories
)
INSERT INTO public.products (
    name, slug, brand, price, sale_price, description, category_id, images, stock_quantity, status, is_featured
)
SELECT 
    data.name, 
    data.slug, 
    data.brand, 
    data.price, 
    data.sale_price,
    data.description, 
    c.id, 
    data.images, 
    data.stock, 
    'active', 
    data.featured
FROM (
    VALUES 
        -- Electronics
        ('iPhone 15 Pro', 'iphone-15-pro', 'Apple', 15000, 14500, 'Latest iPhone', 'electronics-tech', ARRAY['https://images.unsplash.com/photo-1695653422715-996ec3a0e03a'], 10, true),
        ('Samsung Galaxy S24', 'samsung-s24', 'Samsung', 12000, NULL, 'Flagship Android', 'electronics-tech', ARRAY['https://images.unsplash.com/photo-1707010729792-51368c7e6c46'], 15, true),
        ('Sony WH-1000XM5', 'sony-xm5', 'Sony', 2500, 2300, 'Noise cancelling headphones', 'electronics-tech', ARRAY['https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb'], 20, true),
        -- Repair
        ('iPhone 13 Screen', 'iphone-13-screen', 'Generic', 800, NULL, 'Replacement screen', 'tech-repair-parts', ARRAY['https://images.unsplash.com/photo-1591337676887-a217a6970a8a'], 5, false),
        ('MacBook Battery', 'macbook-battery', 'Generic', 600, 550, 'Replacement battery', 'tech-repair-parts', ARRAY['https://images.unsplash.com/photo-1610484826961-09cb69a80089'], 8, false),
        -- Men's Fashion
        ('Classic Suit', 'classic-suit', 'TailorMade', 900, 800, 'Formal suit', 'mens-fashion', ARRAY['https://images.unsplash.com/photo-1594938298603-c8148c4dae35'], 10, true),
        ('Streetwear T-Shirt', 'streetwear-tee', 'StreetWear', 120, NULL, 'Graphic tee', 'mens-fashion', ARRAY['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab'], 100, true),
        ('Leather Watch', 'leather-watch', 'Chronos', 350, 300, 'Classic leather watch', 'mens-fashion', ARRAY['https://images.unsplash.com/photo-1524592094714-0f0654e20314'], 25, false),
        -- Women's Fashion
        ('Evening Gown', 'evening-gown', 'Elegant', 1200, 1000, 'Stunning gown', 'womens-fashion', ARRAY['https://images.unsplash.com/photo-1572804013309-59a88b7e92f1'], 5, true),
        ('Leather Handbag', 'leather-handbag', 'Luxury', 500, NULL, 'Classic handbag', 'womens-fashion', ARRAY['https://images.unsplash.com/photo-1584917865442-de89df76afd3'], 15, true),
        ('Casual Heels', 'casual-heels', 'ShoeCo', 200, 180, 'Comfortable heels', 'womens-fashion', ARRAY['https://images.unsplash.com/photo-1543163521-1bf539c55dd2'], 20, false),
        -- Health & Beauty
        ('Classic Fragrance', 'classic-fragrance', 'PerfumeCo', 300, 270, 'Signature scent', 'health-beauty', ARRAY['https://images.unsplash.com/photo-1595536768395-5f504358a36d'], 40, false),
        ('Skin Cream', 'skin-cream', 'BeautyCare', 150, 130, 'Daily moisturizer', 'health-beauty', ARRAY['https://images.unsplash.com/photo-1608248543803-ba4f8c70a0b7'], 60, true),
        -- Home
