# MEGATRONICS store

Electronics web shop. One Node/Express server provides the API **and** serves the storefront; data lives in Supabase (PostgreSQL + Auth).

```
Browser (public/)  ──fetch /api/*──▶  Express (src/)  ──service-role key──▶  Supabase
```

The browser never talks to Supabase directly, so no database key is ever exposed to visitors.

## Run it

1. **Database** (Supabase → SQL editor), in this order:
   - fresh project: `database/schema.sql`, then `database/place_order.sql` and `database/admin_functions.sql`, then (optional, dev only) `database/seed.sql`
   - tables already exist: `database/migrate_existing.sql`, then `database/place_order.sql` and `database/admin_functions.sql`
2. **Auth settings** (Supabase → Authentication):
   - To keep the 6-digit "Verification" step: *Providers → Email → Confirm email* ON, and in *Email Templates → Confirm signup* use `{{ .Token }}` in the body (the default template sends a link instead of a code).
   - Do the same for *Reset Password* (*Email Templates → Reset password*): put `{{ .Token }}` in the body, e.g. `<p>Your password reset code is: <b>{{ .Token }}</b></p>`. The "Forgot password?" page asks for this code.
   - To skip email verification while developing: turn *Confirm email* OFF. Signup then logs the user in directly.
   - Supabase's built-in email sender is limited to a few emails per hour. For real use, add your own SMTP (*Authentication → Emails → SMTP Settings*).
   - Also raise *Authentication → Sign In / Providers → Email → Minimum password length* to 8 so Supabase enforces the same minimum as the app.
3. `cp .env.example .env` and fill in the keys from Supabase's **Connect** button: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`. The **secret key is private**: it only ever lives in `.env` on the server (the old names `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` still work). The `SUPABASE_JWKS_URL` shown in the dialog is not needed: the backend asks Supabase Auth to check each login token.
4. `npm install` then `npm start` → http://localhost:3000
5. Make the first admin: sign up, then in the SQL editor run `UPDATE profiles SET role='admin' WHERE id = (SELECT id FROM auth.users WHERE email = 'you@example.com');` and log in again. An **Admin** link now appears in the menu. Later admins can be promoted from the Admin page → Users.

## Folder map

| Path | Owner | What it is |
|---|---|---|
| `database/` | DB team | `schema.sql`, `place_order.sql` (atomic checkout), `admin_functions.sql` (order status / cancel), `seed.sql` (dev data), `migrate_existing.sql`, `add_search_history.sql`, `backfill_profiles.sql` |
| `src/` | Backend | Express API: `routes/api.js` (all routes), `controllers/`, `middleware/auth.js`, `config/`, `recommendation/` (BST, hash map, recommender) |
| `test/` | Backend | `npm test` runs the unit tests for the data structures and the recommender |
| `public/` | Frontend | `index.html`, `css/`, `js/` (`api.js` = the only file that calls the backend) |

## API

| Method & path | Auth | Purpose |
|---|---|---|
| `GET /api/products`, `/products/:id`, `/categories`, `/brands`, `/config` | public | catalogue |
| `GET/POST /api/products/:id/reviews` · `GET /products/:id/review-eligibility` | GET public, rest login | reviews: one per user per product, and only for customers who bought it |
| `POST /api/auth/signup`, `/auth/verify`, `/auth/resend`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` · `GET /auth/me` | – / login | accounts (Supabase Auth) |
| `GET /api/cart` · `POST /cart/items` · `PATCH/DELETE /cart/items/:productId` | login | server-side cart |
| `POST /api/orders/checkout` · `GET /orders`, `/orders/:id` | login | place / list orders |
| `POST /api/contact` | optional | contact form → `special_requests` |
| `GET /api/recommendations/sorted?by=price\|rating&order=asc\|desc` | public | product ids in order, read from a binary search tree |
| `GET /api/products/:id/similar` | public | similar products (category hash map) |
| `GET /api/recommendations/for-you` | login | suggestions from the user's search history |
| `POST /api/search-history` · `DELETE /api/search-history` | login | record / clear the user's searches |
| `/api/admin/*` : `stats`, `products`, `categories`, `brands`, `orders`, `special-requests`, `users`, `upload` | admin | everything the Admin page does (see below) |

## Admin page

Log in with an admin account and click **Admin** in the menu (customers never see it, and the server refuses admin requests from anyone else).

| Tab | What you can do |
|---|---|
| Dashboard | revenue, order counts, low-stock list, latest orders |
| Products | search / filter; change **category, brand, price, stock or visibility** right in the table; add and edit products (name, Arabic name, SKU, description, image upload or URL); hide / show |
| Categories | add, rename, move under another category (loops are blocked), delete (blocked while it still has products or subcategories) |
| Brands | add, rename, logo (upload or URL), delete (blocked while products use it) |
| Orders | filter by status, see items and address, change status. **Cancelling returns the items to stock**; "paid" (or "delivered" for cash on delivery) marks the payment as paid; cancelled orders are locked |
| Messages | contact-form messages with a New / In progress / Done status |
| Users | see accounts (and unconfirmed emails), promote / demote admins. You cannot change your own role |

Notes: products are never hard-deleted (past orders refer to them): "Hide" removes them from the shop. Uploaded pictures go to a public Supabase Storage bucket called `product-images`, which the server creates on the first upload.

## Recommendation system (`src/recommendation/`)

Written by hand, no libraries. The products are loaded into memory once (refreshed every 60 s or when an admin changes a product), and these structures are built from them:

| Structure | File | Used for | Cost |
|---|---|---|---|
| **Binary search tree** keyed by price | `BinarySearchTree.js` | "Price low to high / high to low": in-order and reverse in-order traversal | build O(n·h), read sorted list O(n) |
| **Binary search tree** keyed by rating | same class, different comparator | "Top rated" sort, top-rated fallback | same |
| **Hash map** `categoryId → products` | `HashMap.js` | "Similar products": jump straight to the products of the same category | lookup O(1) average |
| **Hash map** `brandId → products`, `word → products`, `productId → product` | same | brand matches, matching search words to products, instant id lookup | O(1) average |

`h` is the tree height: about log₂(n) for typical data, n in the worst case (a catalogue inserted already sorted). Traversals are iterative so even that worst case cannot crash. A self-balancing tree (AVL / red-black) would fix the worst case; it is the natural "future work" item.

**How the three features work**
1. **Sort** – the shop's sort options call `GET /recommendations/sorted`; the server walks the tree and returns product ids in order; the page arranges the (already filtered) products by that order.
2. **Similar products** – look up the product's category in the hash map, add products of the parent/sibling/child categories if there are too few, then rank by: same category, same brand, closeness of price, rating, and in stock.
3. **Personalised suggestions** – logged-in searches are saved in `search_history` (newest 200 kept). The last 20 searches are split into words; newer searches weigh more (×0.85 per step back). Words are matched to products through the `word → products` hash map (partial words like "esp" match "esp32"), categories the user keeps searching in get a bonus, and each suggestion carries a reason ("Because you searched …"). With no history the home page simply shows no "Recommended for you" block. Customers can delete their history on the account page.

## Passwords

New passwords (signup and reset) must pass `src/passwordPolicy.js`: at least 8 characters, a letter and a number, not on the common-password list (123456, password1, qwerty123 …), not a sequence (12345678, abcdefgh) or one repeated character, and not containing the person's name or email name. Covered by `test/password.test.js`.

## Rules so merging stops hurting

- **No mock data in `src/` or `public/`.** Sample data belongs in `database/seed.sql` only.
- The frontend only calls the backend through `public/js/api.js`. If a page needs new data, add an endpoint, not a Supabase call.
- Prices, stock and totals are always decided by the server/database, never trusted from the browser.
- Schema changes go in a new `database/` SQL file and are announced to the backend team.
- Never commit `.env`.

## Known limits / next steps

- **Wishlist** is saved in the visitor's browser only (the schema has no wishlist table). Add a `wishlist` table if it should follow the account.
- **Coupons, "Hot Deals", old-price/sale badges and product specs were removed**: there are no columns/tables for them. Each needs a schema change first (`coupons` table, `old_price` column, `specs` jsonb).
- **No admin screen**: products/orders are managed through the `/api/admin/*` endpoints or the Supabase dashboard. Categories and brands are added in the Supabase dashboard.
- **Wallet / card payments are only recorded** (`payments.status = 'pending'`); nothing charges money.
- The shop loads up to 1000 products in one request and filters in the browser. If the catalogue grows beyond that, add server-side filtering and paging in `catalogController.listProducts`.
- Login tokens last as long as Supabase's JWT expiry (1 hour by default); after that the user is asked to log in again.
