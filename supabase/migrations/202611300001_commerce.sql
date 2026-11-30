-- Apply after electronics-schema.sql and rbac-schema.sql.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS effective_price numeric(12, 2)
  GENERATED ALWAYS AS (COALESCE(offer_price, selling_price, mrp)) STORED;
CREATE INDEX IF NOT EXISTS products_active_effective_price_idx
  ON public.products(effective_price) WHERE status = 'ACTIVE';

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users AS u
    JOIN public.roles AS r ON r.id = u.role_id
    WHERE u.id = auth.uid()
      AND u.status = 'ACTIVE'
      AND r.name IN (
        'SUPER_ADMIN',
        'CONTENT_ADMIN',
        'EDITOR',
        'BOOKING_MANAGER',
        'MEDIA_MANAGER',
        'SEO_MANAGER'
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users AS u
    JOIN public.roles AS r ON r.id = u.role_id
    WHERE u.id = auth.uid()
      AND u.status = 'ACTIVE'
      AND r.name = 'SUPER_ADMIN'
  );
$$;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name text NOT NULL,
  sku text UNIQUE,
  options jsonb NOT NULL DEFAULT '{}'::jsonb,
  price numeric(12, 2) CHECK (price IS NULL OR price >= 0),
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, name)
);

CREATE TABLE IF NOT EXISTS public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text NOT NULL,
  address_line_1 text NOT NULL,
  address_line_2 text,
  city text NOT NULL,
  state text NOT NULL,
  postal_code text NOT NULL,
  country text NOT NULL DEFAULT 'India',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS addresses_one_default_per_user
  ON public.addresses(user_id) WHERE is_default;

CREATE TABLE IF NOT EXISTS public.carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  variant_key uuid GENERATED ALWAYS AS (COALESCE(variant_id, '00000000-0000-0000-0000-000000000000'::uuid)) STORED,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cart_id, product_id, variant_key)
);

CREATE TABLE IF NOT EXISTS public.wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  idempotency_key uuid NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
  payment_method text NOT NULL CHECK (payment_method IN ('UPI', 'CARD', 'SHOWROOM')),
  payment_status text NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID', 'FAILED', 'REFUNDED')),
  shipping_address jsonb NOT NULL,
  subtotal numeric(12, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  sku text,
  variant_name text,
  unit_price numeric(12, 2) NOT NULL CHECK (unit_price >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text,
  body text,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_type text NOT NULL CHECK (discount_type IN ('PERCENTAGE', 'FIXED')),
  discount_value numeric(12, 2) NOT NULL CHECK (discount_value > 0),
  minimum_order numeric(12, 2) NOT NULL DEFAULT 0 CHECK (minimum_order >= 0),
  usage_limit integer CHECK (usage_limit IS NULL OR usage_limit >= 0),
  usage_count integer NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (starts_at IS NULL OR expires_at IS NULL OR starts_at < expires_at)
);

CREATE INDEX IF NOT EXISTS product_variants_product_active_idx
  ON public.product_variants(product_id, is_active);
CREATE INDEX IF NOT EXISTS addresses_user_created_idx ON public.addresses(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS cart_items_cart_idx ON public.cart_items(cart_id);
CREATE INDEX IF NOT EXISTS wishlists_user_created_idx ON public.wishlists(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_user_created_idx ON public.orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS reviews_product_status_idx ON public.reviews(product_id, status);
CREATE INDEX IF NOT EXISTS coupons_active_code_idx ON public.coupons(lower(code)) WHERE is_active;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'profiles', 'product_variants', 'addresses', 'carts', 'cart_items',
    'orders', 'reviews', 'coupons'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS touch_%I_updated_at ON public.%I', table_name, table_name);
    EXECUTE format(
      'CREATE TRIGGER touch_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at()',
      table_name, table_name
    );
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_customer_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.users (id, email, name, status)
  VALUES (NEW.id, COALESCE(NEW.email, ''), NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''), 'ACTIVE')
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS create_customer_profile_after_signup ON auth.users;
CREATE TRIGGER create_customer_profile_after_signup
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_customer_profile();

INSERT INTO public.profiles (id, full_name)
SELECT id, NULLIF(raw_user_meta_data ->> 'full_name', '')
FROM auth.users
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.users (id, email, name, status)
SELECT id, email, NULLIF(raw_user_meta_data ->> 'full_name', ''), 'ACTIVE'
FROM auth.users
WHERE email IS NOT NULL
ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;

CREATE OR REPLACE FUNCTION public.place_order(
  p_items jsonb,
  p_shipping_address jsonb,
  p_payment_method text,
  p_idempotency_key uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_variant public.product_variants%ROWTYPE;
  v_product_id uuid;
  v_variant_id uuid;
  v_quantity integer;
  v_unit_price numeric(12, 2);
  v_subtotal numeric(12, 2) := 0;
  v_item_count integer := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to place an order.';
  END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Order must contain between 1 and 100 items.';
  END IF;
  IF jsonb_typeof(p_shipping_address) <> 'object'
    OR COALESCE(p_shipping_address ->> 'fullName', '') = ''
    OR COALESCE(p_shipping_address ->> 'phone', '') = ''
    OR COALESCE(p_shipping_address ->> 'addressLine1', '') = ''
    OR COALESCE(p_shipping_address ->> 'city', '') = ''
    OR COALESCE(p_shipping_address ->> 'state', '') = ''
    OR COALESCE(p_shipping_address ->> 'postalCode', '') = ''
    OR COALESCE(p_shipping_address ->> 'country', '') = '' THEN
    RAISE EXCEPTION 'A complete shipping address is required.';
  END IF;
  IF p_payment_method NOT IN ('UPI', 'CARD', 'SHOWROOM') THEN
    RAISE EXCEPTION 'Unsupported payment method.';
  END IF;
  IF p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'An idempotency key is required.';
  END IF;

  INSERT INTO public.orders (user_id, idempotency_key, payment_method, shipping_address)
  VALUES (v_user_id, p_idempotency_key, p_payment_method, p_shipping_address)
  ON CONFLICT (user_id, idempotency_key) DO NOTHING
  RETURNING id INTO v_order_id;

  IF v_order_id IS NULL THEN
    SELECT id INTO v_order_id
    FROM public.orders
    WHERE user_id = v_user_id AND idempotency_key = p_idempotency_key;
    RETURN v_order_id;
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    v_item_count := v_item_count + 1;
    v_product_id := (v_item ->> 'productId')::uuid;
    v_variant_id := NULLIF(v_item ->> 'variantId', '')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;
    IF v_quantity < 1 OR v_quantity > 100 THEN
      RAISE EXCEPTION 'Item quantity must be between 1 and 100.';
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = v_product_id AND status = 'ACTIVE'
    FOR UPDATE;
    IF NOT FOUND OR v_product.price_display_mode <> 'SHOW_PRICE' THEN
      RAISE EXCEPTION 'A product is unavailable for online checkout.';
    END IF;

    IF v_variant_id IS NOT NULL THEN
      SELECT * INTO v_variant
      FROM public.product_variants
      WHERE id = v_variant_id AND product_id = v_product_id AND is_active
      FOR UPDATE;
      IF NOT FOUND
        OR v_product.availability <> 'IN_STOCK'
        OR v_variant.stock_quantity < v_quantity
        OR v_product.stock_quantity < v_quantity THEN
        RAISE EXCEPTION 'A selected product option is out of stock.';
      END IF;
      v_unit_price := COALESCE(v_variant.price, v_product.offer_price, v_product.selling_price, v_product.mrp);
      UPDATE public.product_variants
      SET stock_quantity = stock_quantity - v_quantity
      WHERE id = v_variant_id;
      UPDATE public.products
      SET stock_quantity = stock_quantity - v_quantity,
          availability = CASE WHEN stock_quantity - v_quantity = 0 THEN 'OUT_OF_STOCK' ELSE availability END
      WHERE id = v_product_id;
    ELSE
      IF v_product.availability <> 'IN_STOCK' OR v_product.stock_quantity < v_quantity THEN
        RAISE EXCEPTION 'A product is out of stock.';
      END IF;
      v_unit_price := COALESCE(v_product.offer_price, v_product.selling_price, v_product.mrp);
      UPDATE public.products
      SET stock_quantity = stock_quantity - v_quantity,
          availability = CASE WHEN stock_quantity - v_quantity = 0 THEN 'OUT_OF_STOCK' ELSE availability END
      WHERE id = v_product_id;
    END IF;

    IF v_unit_price IS NULL OR v_unit_price < 0 THEN
      RAISE EXCEPTION 'A product is missing a valid price.';
    END IF;

    INSERT INTO public.order_items (
      order_id, product_id, variant_id, product_name, sku, variant_name, unit_price, quantity
    ) VALUES (
      v_order_id, v_product.id, v_variant_id, v_product.name, v_product.sku,
      CASE WHEN v_variant_id IS NULL THEN NULL ELSE v_variant.name END,
      v_unit_price, v_quantity
    );
    v_subtotal := v_subtotal + (v_unit_price * v_quantity);
  END LOOP;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item.';
  END IF;

  UPDATE public.orders SET subtotal = v_subtotal WHERE id = v_order_id;
  RETURN v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(jsonb, jsonb, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb, jsonb, text, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.sync_cart(p_items jsonb, p_merge boolean DEFAULT false)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_cart_id uuid;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_variant public.product_variants%ROWTYPE;
  v_product_id uuid;
  v_variant_id uuid;
  v_quantity integer;
  v_stock_limit integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to sync a cart.';
  END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'A cart may contain at most 100 distinct items.';
  END IF;

  INSERT INTO public.carts (user_id)
  VALUES (v_user_id)
  ON CONFLICT (user_id) DO UPDATE SET updated_at = now()
  RETURNING id INTO v_cart_id;

  IF NOT p_merge THEN
    DELETE FROM public.cart_items WHERE cart_id = v_cart_id;
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item ->> 'productId')::uuid;
    v_variant_id := NULLIF(v_item ->> 'variantId', '')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;
    IF v_quantity < 1 OR v_quantity > 100 THEN
      RAISE EXCEPTION 'Cart item quantity must be between 1 and 100.';
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = v_product_id AND status = 'ACTIVE' AND price_display_mode = 'SHOW_PRICE'
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'A cart item is unavailable for purchase.';
    END IF;

    IF v_variant_id IS NULL THEN
      v_stock_limit := v_product.stock_quantity;
    ELSE
      SELECT * INTO v_variant
      FROM public.product_variants
      WHERE id = v_variant_id AND product_id = v_product_id AND is_active
      FOR UPDATE;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'A selected product option is unavailable.';
      END IF;
      v_stock_limit := LEAST(v_product.stock_quantity, v_variant.stock_quantity);
    END IF;
    IF v_stock_limit < 1 THEN
      RAISE EXCEPTION 'A cart item is out of stock.';
    END IF;

    INSERT INTO public.cart_items (cart_id, product_id, variant_id, quantity)
    VALUES (v_cart_id, v_product_id, v_variant_id, LEAST(v_quantity, v_stock_limit))
    ON CONFLICT (cart_id, product_id, variant_key) DO UPDATE SET
      quantity = LEAST(
        v_stock_limit,
        CASE WHEN p_merge THEN GREATEST(public.cart_items.quantity, EXCLUDED.quantity) ELSE EXCLUDED.quantity END
      ),
      updated_at = now();
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_cart(jsonb, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_cart(jsonb, boolean) TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_read_own_or_admin ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());
CREATE POLICY profiles_update_own_or_admin ON public.profiles
  FOR UPDATE USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

CREATE POLICY variants_public_read_active ON public.product_variants
  FOR SELECT USING (
    is_active AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.status = 'ACTIVE')
  );
CREATE POLICY variants_admin_manage ON public.product_variants
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY addresses_owner_manage ON public.addresses
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

CREATE POLICY carts_owner_manage ON public.carts
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());
CREATE POLICY cart_items_owner_manage ON public.cart_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND (c.user_id = auth.uid() OR public.is_admin()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND (c.user_id = auth.uid() OR public.is_admin()))
  );

CREATE POLICY wishlists_owner_manage ON public.wishlists
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

CREATE POLICY orders_owner_or_admin_read ON public.orders
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY orders_admin_manage ON public.orders
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY order_items_owner_or_admin_read ON public.order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin()))
  );
CREATE POLICY order_items_admin_manage ON public.order_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY reviews_public_read_approved ON public.reviews
  FOR SELECT USING (status = 'APPROVED');
CREATE POLICY reviews_owner_read ON public.reviews
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY reviews_owner_insert_pending ON public.reviews
  FOR INSERT WITH CHECK (user_id = auth.uid() AND status = 'PENDING');
CREATE POLICY reviews_owner_update_pending ON public.reviews
  FOR UPDATE USING (user_id = auth.uid() AND status = 'PENDING')
  WITH CHECK (user_id = auth.uid() AND status = 'PENDING');
CREATE POLICY reviews_admin_manage ON public.reviews
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY coupons_admin_manage ON public.coupons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Replace legacy self-referencing RBAC policies that recurse through RLS.
DROP POLICY IF EXISTS "Super admins can manage roles" ON public.roles;
DROP POLICY IF EXISTS "Super admins can manage permissions" ON public.permissions;
DROP POLICY IF EXISTS "Super admins can manage role_permissions" ON public.role_permissions;
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Admins can view all users" ON public.users;
DROP POLICY IF EXISTS "Super admins can manage users" ON public.users;
DROP POLICY IF EXISTS "Admins can view all audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Super admins can view all audit logs" ON public.audit_logs;

CREATE POLICY roles_super_admin_manage ON public.roles
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY permissions_super_admin_manage ON public.permissions
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY role_permissions_super_admin_manage ON public.role_permissions
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY users_read_own_or_super_admin ON public.users
  FOR SELECT USING (id = auth.uid() OR public.is_super_admin());
CREATE POLICY users_super_admin_manage ON public.users
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY audit_logs_super_admin_manage ON public.audit_logs
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Replace legacy policies that allowed every authenticated user to administer the catalog.
DO $$
DECLARE
  policy_name text;
  table_name text;
BEGIN
  FOR table_name, policy_name IN
    SELECT * FROM (VALUES
      ('brands', 'Admin can manage brands'),
      ('categories', 'Admin can manage categories'),
      ('category_attributes', 'Admin can manage category attributes'),
      ('products', 'Admin can manage products'),
      ('product_images', 'Admin can manage product images'),
      ('product_specifications', 'Admin can manage product specifications'),
      ('banners', 'Admin can manage banners'),
      ('offers', 'Admin can manage offers'),
      ('offer_products', 'Admin can manage offer products'),
      ('offer_categories', 'Admin can manage offer categories'),
      ('offer_brands', 'Admin can manage offer brands'),
      ('enquiries', 'Admin can view all enquiries'),
      ('enquiries', 'Admin can update enquiries'),
      ('enquiries', 'Admin can delete enquiries')
    ) AS policies(table_name, policy_name)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', policy_name, table_name);
  END LOOP;
END;
$$;

CREATE POLICY catalog_admin_manage_brands ON public.brands
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY catalog_admin_manage_categories ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY catalog_admin_manage_attributes ON public.category_attributes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY catalog_admin_manage_products ON public.products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY catalog_admin_manage_images ON public.product_images
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY catalog_admin_manage_specs ON public.product_specifications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY catalog_admin_manage_banners ON public.banners
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY catalog_admin_manage_offers ON public.offers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY catalog_admin_manage_offer_products ON public.offer_products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY catalog_admin_manage_offer_categories ON public.offer_categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY catalog_admin_manage_offer_brands ON public.offer_brands
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY enquiries_admin_read ON public.enquiries
  FOR SELECT USING (public.is_admin());
CREATE POLICY enquiries_admin_update ON public.enquiries
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY enquiries_admin_delete ON public.enquiries
  FOR DELETE USING (public.is_admin());

-- Preserve public catalog policies while preventing reads through child tables of inactive products.
DROP POLICY IF EXISTS "Public can view product images" ON public.product_images;
CREATE POLICY "Public can view product images" ON public.product_images
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.status = 'ACTIVE')
  );
DROP POLICY IF EXISTS "Public can view product specifications" ON public.product_specifications;
CREATE POLICY "Public can view product specifications" ON public.product_specifications
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.status = 'ACTIVE')
  );

-- The existing storage rules also granted write access to any signed-in user.
DROP POLICY IF EXISTS "Admin can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Admin can delete images" ON storage.objects;
CREATE POLICY catalog_admin_upload_images ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('products', 'banners', 'brands', 'categories') AND public.is_admin());
CREATE POLICY catalog_admin_update_images ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id IN ('products', 'banners', 'brands', 'categories') AND public.is_admin())
  WITH CHECK (bucket_id IN ('products', 'banners', 'brands', 'categories') AND public.is_admin());
CREATE POLICY catalog_admin_delete_images ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id IN ('products', 'banners', 'brands', 'categories') AND public.is_admin());

INSERT INTO storage.buckets (id, name, public)
VALUES ('products', 'products', true)
ON CONFLICT (id) DO NOTHING;
