# What was kept, changed and deleted (and why)

## Deleted
| File / thing | Why |
|---|---|
| `public/js/data.js` | All mock: 8 fake products, fake category counts ("1428 items"), fake brand counts. Real data now comes from the database. Sample rows moved to `database/seed.sql`. |
| Mock mode everywhere (`MOCK_MODE`, `mockDb`, `hasSupabaseConfig` fallbacks, `PLACED_MOCK` status) | The server required `db/mockData`, which was never uploaded, so **it crashed on startup**. Two code paths per function also doubled the bugs. |
| `src/routes/*Routes.js` (5 files), `productController.js` | Merged into `routes/api.js` and `catalogController.js`. |
| Supabase calls + keys in the browser (`public/js/api.js`, `<script supabase-js>`) | A second, competing way to reach the database. Everything now goes through the backend. |
| Header-based login (`x-user-id`, `x-user-role`) | **Anyone could send `x-user-role: admin`** and edit products. Replaced by real Supabase tokens. |
| `public.users` table | Stored plain-text passwords next to Supabase Auth. Unused now. |
| Coupons (`MAKER10`), Hot Deals page/nav/section, sale badges, old prices, product specs, fake "popular" flag, thumbnails strip of one repeated image, 4 of 5 placeholder SVG icons | The database has nothing behind them. See README "Known limits" to bring them back properly. |
| `cors` dependency | Frontend and API are served from the same origin. |

## Changed
| Area | Change |
|---|---|
| Backend controllers | Rewritten against the real schema (`name_en`, `stock_qty`, `profiles`, `carts`→`cart_items`, `addresses`, `orders.total`…). The old code used columns that don't exist (`name`, `stock`, `total_amount`, `cart_items.user_id`…). |
| Signup | Used to accept `role` from the request (anyone could sign up as admin) and stored the raw password. Now Supabase Auth hashes it; role is always `customer`. |
| Checkout | Now one atomic database function: checks stock, creates address/order/items/payment, lowers stock, empties the cart. Prices come from the DB. |
| Cart | Guests: kept in the browser. Logged in: stored in `carts`/`cart_items`; the guest cart is merged at login. |
| Checkout form | Name/email fields dropped (no column; email comes from the account). Address is now governorate/city/street/phone to match `addresses`. |
| Contact form | Was a fake "Message sent" toast; now saves to `special_requests`. |
| Text from the database | Escaped before display (was inserted as raw HTML). |

## Kept as-is
All HTML/CSS/design, `css/*`, `motion.js`, the page-render structure (`pages/*.js`), the `.env.example` idea, `package.json` scripts, Express + supabase-js stack, the controller/route layering.

## Added
`database/` (schema, atomic checkout, migration, seed, `search_history` table), `src/recommendation/` + `test/` (BST, hash map, recommender and their tests), account page (profile, order history, logout), product reviews, admin order/special-request endpoints, `README.md`.
