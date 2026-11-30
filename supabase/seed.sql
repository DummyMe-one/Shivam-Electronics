-- Seed the full category taxonomy without inventing store inventory or pricing.
-- Product, variant, and image rows should be loaded from the store's authorized catalog.
INSERT INTO public.categories (name, slug, description, featured, sort_order, status)
VALUES
  ('Televisions', 'televisions', 'Smart televisions and home entertainment displays.', true, 1, 'ACTIVE'),
  ('Smartphones', 'smartphones', 'Smartphones and mobile essentials.', true, 2, 'ACTIVE'),
  ('Refrigerators', 'refrigerators', 'Refrigerators and food storage appliances.', true, 3, 'ACTIVE'),
  ('Washing Machines', 'washing-machines', 'Laundry appliances for everyday care.', true, 4, 'ACTIVE'),
  ('Air Conditioners', 'air-conditioners', 'Cooling solutions for home and office.', true, 5, 'ACTIVE'),
  ('Home Appliances', 'home-appliances', 'Practical appliances for daily living.', true, 6, 'ACTIVE'),
  ('Audio', 'audio', 'Speakers, soundbars, headphones, and audio systems.', true, 7, 'ACTIVE'),
  ('Computers', 'computers', 'Laptops, desktops, and computing accessories.', true, 8, 'ACTIVE')
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description,
    featured = EXCLUDED.featured,
    sort_order = EXCLUDED.sort_order,
    status = EXCLUDED.status;
