# Shivam Electronics

A responsive electronics storefront built with React, TypeScript, Vite, SCSS, and Supabase. The storefront uses live database records; it does not include a client-side mock product catalog.

## Local setup

### Requirements

- Node.js 18 or newer
- A Supabase project

### Install and configure

```bash
npm ci
cp .env.example .env
```

Set the project URL and **anon/public** key in `.env`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Never put a Supabase service-role key in the browser app or a `VITE_` variable.

### Database setup

Run these scripts in the Supabase SQL Editor, in order:

1. `supabase/electronics-schema.sql`
2. `supabase/seed.sql`
3. `supabase/rbac-schema.sql`
4. `supabase/migrations/202611300001_commerce.sql`

The commerce migration adds customer profiles, variants, addresses, carts, wishlists, reviews, coupons, orders, stock-safe order placement, and customer/admin RLS policies. The existing electronics schema creates the public image buckets and catalog tables.

The seed adds eight categories only. No product names, brands, prices, or image URLs are fabricated. Add real brands under **Brands → Add Brand**, then enter inventory under **Products → Add Product** after setup; the editors support product details, pricing, stock, images, and variants.

Create an authentication user in Supabase before granting staff access. Customer sign-ups do **not** receive an admin role. To grant the first administrator, run this statement in the SQL Editor after replacing the email:

```sql
UPDATE public.users AS u
SET role_id = r.id, status = 'ACTIVE'
FROM public.roles AS r, auth.users AS a
WHERE a.id = u.id
  AND a.email = 'admin@example.com'
  AND r.name = 'SUPER_ADMIN';
```

Enable the Google provider in Supabase Authentication and add the deployed site URL (including its `#/account` redirect) to the Auth redirect allowlist to use Google sign-in.

### Start the app

```bash
npm run dev
```

The dev server runs at `http://localhost:3000`. The storefront uses hash routes, including `/#/products`, `/#/cart`, `/#/checkout`, `/#/account`, and `/#/design-system`.

## Commerce behavior

- Catalog filtering, sorting, search, and pagination run against Supabase.
- Guest carts are saved locally and merged into the signed-in customer cart.
- `place_order()` validates current product and variant stock, snapshots the order lines/address, deducts stock in one transaction, and is idempotent for a given request key.
- No payment is captured by this app. Orders remain pending while the showroom confirms the selected payment preference.
- Product and customer records are read/written through feature services; row-level security is enforced in PostgreSQL.
- Anon-key-only deployment is supported. Configure actual business catalog rows, licensed images, and prices in Supabase; no sample inventory is automatically published.

## Design tokens and themes

Design tokens live under `src/styles/tokens/`:

- `_01-primitives.scss` contains raw palette, spacing, typography, radius, shadow, and breakpoint scales.
- `_02-semantic-tokens.scss` maps application meaning to primitives.
- `_03-themes.scss` remaps semantic tokens for dark mode.
- `_04-component-styles.scss` contains shared component styles.

Use semantic variables (for example `var(--surface-raised)` or `var(--space-4)`) in component styles rather than raw colors or spacing values. To add a theme, define a theme selector in `_03-themes.scss` and remap semantic tokens only; do not redefine primitives or add component-specific colors.

## Validation

```bash
npm run typecheck
npm run build
```

Public and admin pages are loaded on demand, with framework, animation, and Supabase dependencies split into cacheable vendor chunks.
