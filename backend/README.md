# Halden Platform — Laravel backend

A modular Laravel 13 / PHP 8.3 / MySQL 8 backend for the Halden Arc storefront. It replaces the static site's "checkout link coming" placeholder with a real product catalogue, a persistent cart and a **simulated** three-step checkout.

> **Demo boundary:** no real payment provider is contacted and no money moves. Stock values in the seeder are demo inventory, not a published product claim. Product copy is the owner-approved copy from `../.10k/design-package.md`; only the two real finishes exist (Wood & Cream, All Black).

---

## 1. Directory structure

```
backend/
├── app/
│   ├── Http/
│   │   ├── Controllers/
│   │   │   ├── Api/                     ProductController, CartController,
│   │   │   │                            CheckoutController, OrderController
│   │   │   ├── SiteController.php       Renders /, /cart, /checkout, /order
│   │   │   └── Concerns/ResolvesCart.php
│   │   ├── Requests/                    AddCartItemRequest, UpdateCartItemRequest,
│   │   │                                PrepareCheckoutRequest,
│   │   │                                CreatePaymentIntentRequest, PlaceOrderRequest
│   │   └── Responses/ApiResponse.php    Single JSON envelope
│   ├── Models/                          Product, Cart, CartItem, Order, OrderItem, User
│   ├── Modules/                         ← modular clean architecture
│   │   ├── Shared/
│   │   │   ├── Money.php                Integer minor-unit value object
│   │   │   └── Exceptions/DomainException.php
│   │   ├── Catalog/
│   │   │   ├── Contracts/ProductRepositoryInterface.php
│   │   │   ├── Repositories/EloquentProductRepository.php
│   │   │   ├── Services/ProductService.php
│   │   │   ├── Data/ProductData.php
│   │   │   └── Exceptions/ProductNotFoundException.php
│   │   ├── Cart/
│   │   │   ├── Contracts/CartRepositoryInterface.php
│   │   │   ├── Repositories/EloquentCartRepository.php
│   │   │   ├── Services/CartService.php
│   │   │   ├── Data/{CartContext, CartSnapshot}.php
│   │   │   └── Exceptions/{InsufficientStock, EmptyCart, CartItemNotFound}Exception.php
│   │   ├── Checkout/
│   │   │   ├── Contracts/OrderRepositoryInterface.php
│   │   │   ├── Repositories/EloquentOrderRepository.php
│   │   │   ├── Services/CheckoutService.php
│   │   │   ├── Data/{CustomerData, CheckoutSession, OrderData}.php
│   │   │   └── Exceptions/{StaleCheckout, PaymentDeclined}Exception.php
│   │   └── Payments/
│   │       ├── Contracts/PaymentGatewayInterface.php
│   │       ├── Drivers/SimulatedPaymentGateway.php
│   │       ├── PaymentGatewayManager.php
│   │       ├── Data/{PaymentDetails, PaymentIntent, PaymentResult}.php
│   │       ├── Enums/PaymentStatus.php
│   │       └── Exceptions/UnsupportedPaymentMethodException.php
│   └── Providers/ModuleServiceProvider.php   Only place interfaces map to classes
├── bootstrap/{app.php, providers.php}         Global JSON exception renderer, provider list
├── config/{cart.php, payments.php}
├── database/
│   ├── migrations/                           products, carts, cart_items, orders, order_items
│   └── seeders/{DatabaseSeeder, ProductSeeder}.php
├── routes/web.php                            Pages + all API endpoints, web/CSRF middleware
├── resources/views/                          Copies of the front-end pages, rendered by Blade
│   └── {index, cart, checkout, order}.blade.php
├── public/                                   Copied assets + API client files
│   ├── assets/                               Owner-supplied images, fonts and hero film
│   ├── {scene, fx, filmtype, style, pages}.css  Shipped engines unchanged
│   ├── {scene, fx, filmtype, script, cart, checkout}.js
│   ├── {halden-api, cart-store, product-sync, order}.js
│   └── integration.css                       Small additions for the demo order state
├── review/{integration, motion, stock, capture-integrated}.mjs
├── tests/Feature/{ProductApiTest, CartApiTest, CheckoutApiTest,
│                   EdgeCaseTest, SitePagesTest}.php
├── .php-test/sqlite.ini                      Optional local test-only SQLite extension toggle
└── composer.json
```

**Dependency direction:** `Controller → Service → RepositoryInterface → EloquentRepository → Model`.
Controllers only validate (Form Requests) and format (`ApiResponse`). Services own all business rules. Models are thin entities with explicit `$fillable` lists, so mass assignment is blocked by default. `ModuleServiceProvider` is the only composition root.

---

## 2. Setup

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Create an empty MySQL database named `halden` (or change `DB_DATABASE` in `.env`), then:

```bash
php artisan migrate --seed
php artisan serve            # http://127.0.0.1:8000
```

Open `/` for the storefront, `/cart` for the cart, `/checkout` for the demo checkout and `/order` for order lookup. All pages are rendered by Laravel; assets and the API client are served from `public/`. The old `.html` URLs issue a 301 redirect to the clean path.

The checked-in `.env` already targets MySQL (`127.0.0.1:3306`, database `halden`, user `root`). **In this workspace the MySQL client is installed but no MySQL server was running**, so verification used the in-memory SQLite test database instead; no schema-specific SQL is used, so the same migrations run on MySQL 8.

Run the tests:

```bash
php artisan test
# On this machine SQLite is installed but disabled in php.ini:
PHP_INI_SCAN_DIR="<absolute path to backend/.php-test>" php artisan test
```

Result after the frontend integration: **27 passed, 157 assertions**.

---

## 3. API

Routes use the `web` middleware group on purpose: CSRF protection and sessions stay on.

### CSRF and cart identity

1. `GET /csrf-token` → `{ "success": true, "data": { "token": "..." } }` and sets the session cookie.
2. Send `X-CSRF-TOKEN: <token>` on every POST/PATCH/DELETE.
3. Guest carts are DB-backed. Every cart/checkout response returns a high-entropy token in `X-Cart-Token` **and** a `halden_cart` cookie. Send `X-Cart-Token` on later requests (cookie is the browser fallback).
4. Authenticated carts are keyed by `user_id`. If an authenticated request still carries a guest token, its lines are merged into the user cart (capped at stock) and the guest cart is deleted.

| Method | Path | Body | Purpose |
|---|---|---|---|
| GET | `/products` | — | Active products (two finishes), prices as integer minor units |
| POST | `/cart/add` | `product_slug`, `quantity` | Add/merge a line with stock validation |
| GET | `/cart` | — | Cart lines, item count, subtotal |
| PATCH | `/cart/items/{id}` | `quantity` (0 removes) | Change a line in the current cart only |
| DELETE | `/cart/items/{id}` | — | Remove a line in the current cart only |
| POST | `/checkout/prepare` | `name`, `email`, `payment_method`, optional address fields | Step 1: validate, price and freeze a 30-minute snapshot |
| POST | `/checkout/payment-intent` | `checkout_id` | Step 2: driver creates an intent |
| POST | `/checkout` | `checkout_id`, `payment_intent_id` | Step 3: recheck stock, capture (simulated), create order, clear cart |
| GET | `/orders/{order_number}?email=…` | — | Order lookup (email for guests, login for users) |

All responses share one envelope:

```json
{ "success": true, "data": { }, "meta": { } }
{ "success": false, "error": { "code": "insufficient_stock", "message": "…", "details": { } } }
```

Example — add to cart:

```bash
TOKEN=$(curl -c cookies.txt http://127.0.0.1:8000/csrf-token | jq -r .data.token)
CART=$(curl -b cookies.txt -c cookies.txt -H "X-CSRF-TOKEN: $TOKEN" \
  -H 'Content-Type: application/json' -d '{"product_slug":"halden-arc-wood-cream","quantity":1}' \
  http://127.0.0.1:8000/cart/add)
GUEST=$(echo "$CART" | jq -r .data.cart_token)
```

Error codes: `validation_failed` (422), `product_not_found` (404), `insufficient_stock` (409), `currency_mismatch` (422), `empty_cart` (422), `cart_item_not_found` (404), `stale_checkout` (409), `payment_declined` (402), `unsupported_payment_method` (422), `unauthenticated` (401), `csrf_token_mismatch` (419), `not_found` (404), `http_error` (other HTTP failures), `internal_error` (500).

---

## 4. Frontend integration (Laravel-rendered pages)

The static pages were **copied** into this Laravel app; nothing in `../site/` was modified. Blade serves the pages, `public/` serves the copied CSS/JS/media, and the browser talks only to the API described above.

| Page | URL | Source copy |
|---|---|---|
| Home | `/` | `resources/views/index.blade.php` |
| Cart | `/cart` | `resources/views/cart.blade.php` |
| Checkout | `/checkout` | `resources/views/checkout.blade.php` |
| Order details | `/order` | `resources/views/order.blade.php` |

Clean page URLs are deliberate: `GET /cart` serves the page to a browser (`Accept: text/html`) and the cart JSON to an API client (`Accept: application/json`), so the original `GET /cart` API contract is preserved without a `.html` suffix. `POST /checkout` remains the API endpoint; `GET /checkout` is the page.

**Data flow**

1. `SiteController` reads `ProductService` on each page request and injects one `window.HaldenBootstrap` JSON object (catalogue + CSRF token + page paths). The page and `/products` therefore share one source of truth.
2. `public/halden-api.js` owns CSRF (including a one-time retry on token rotation), the `X-Cart-Token` guest header, the `ApiResponse` envelope, API errors and integer-minor-unit money formatting.
3. `public/cart-store.js` replaces the old localStorage store with the database-backed cart. It keeps the `window.HaldenCart` surface, dispatches `halden:cart` events and serialises mutations.
4. `public/product-sync.js` updates finish names, approved descriptions, images, price and availability from the catalogue. The shipped `scene.js` / `fx.js` engines and the film-cue logic in `script.js` are untouched apart from the add-to-cart handler.
5. `public/cart.js` renders real cart lines and calls add/update/remove. `public/checkout.js` runs `prepare → payment-intent → confirm`, then shows the order number, total and simulated-payment note with a link to the persisted order page.
6. `public/order.js` looks up `GET /orders/{number}?email=` on `/order`; the confirmation link carries the number and email so a refresh does not lose the order. A wrong email shows the not-found state rather than leaking the order.

**Verification (from `backend/`, with the SQLite test database and server running)**

```bash
php artisan test
node review/integration.mjs      # 58 browser checks: cart, checkout, order page, CSRF, breakpoints
node review/motion.mjs           # 11 design checks: film-frame determinism, CTA, FAQ, listen diagram
node review/capture-integrated.mjs  # screenshots in review/shots/
```

For the out-of-stock UI check, set the seed stock to 0, run `node review/stock.mjs`, then restore it.

**Manual browser pass:** the app was also driven interactively in a real Chromium session (`agent-browser`) through the complete journey — finish switch → add both finishes → cart quantity/removal → demo checkout → order confirmation → order lookup with correct and wrong email — plus mobile 375px and desktop 1440px layout checks. No application defects were found; screenshots are in `review/shots/browser-*.png`. The only automation gotcha was that a click below the fold is refused until the element is scrolled into view; it is not a page behaviour issue.

---

## 5. Core logic

### `CartService` (`app/Modules/Cart/Services/CartService.php`)

- `resolve()` picks the user cart or creates/finds a guest cart; merges guest lines on login; expires stale guest carts.
- `add()`, `updateQuantity()`, `remove()` run in transactions with a row lock on the cart and on the product. Adding `existing + requested > stock` throws `InsufficientStockException` before any write.
- `snapshot()` returns an immutable `CartSnapshot` with line prices copied into the cart and subtotals computed with `Money`.
- Item lookups are always scoped by `cart_id`, so a guessed item id from another cart cannot be edited.

### `CheckoutService` (`app/Modules/Checkout/Services/CheckoutService.php`)

- `prepare()` validates stock, checks the method against the gateway, and caches a `CheckoutSession` bound to a cart key (`guest:<token>` or `user:<id>`). The cached value is a **plain array**, rehydrated on read — Laravel 13's default `cache.serializable_classes=false` would otherwise turn cached DTO objects into incomplete objects and make every checkout look expired.
- `createIntent()` delegates to the configured gateway and stores the intent on the session.
- `placeOrder()` re-locks the cart and products, compares the snapshot with the current cart, re-checks stock, captures the payment, performs a guarded stock decrement, writes the order and its immutable line items, then clears the cart — all in one transaction.

### Money and stock precision

`products.price_minor`, `cart_items.unit_price_minor` and all order amounts are **integers** in cents (`24900` = `$249.00`). `App\Modules\Shared\Money` only does integer arithmetic and formats with `intdiv`/`str_pad`; floats never enter a total. Checkout stores a price snapshot, so a later price change makes the checkout stale instead of silently changing the charged amount.

---

## 6. Extending payment processing (Stripe / PayPal)

The application never calls a payment SDK directly. `PaymentGatewayInterface` is the seam:

```php
interface PaymentGatewayInterface
{
    public function name(): string;
    public function supports(string $method): bool;
    public function createIntent(PaymentDetails $details): PaymentIntent;
    public function capture(PaymentIntent $intent): PaymentResult;
}
```

To add Stripe:

1. `composer require stripe/stripe-php`.
2. Create `app/Modules/Payments/Drivers/StripePaymentGateway.php` implementing the interface. `createIntent()` calls `$stripe->paymentIntents->create([...])` with `$details->amount->minor` and `$details->amount->currency`; return its `id` and `client_secret` as `PaymentIntent`. `capture()` confirms the intent and returns `PaymentStatus::Captured` or `Declined` with the provider reference. Keep credentials in config, never in a service.
3. Register it in `config/payments.php`:

```php
'stripe' => [
    'class' => \App\Modules\Payments\Drivers\StripePaymentGateway::class,
    'methods' => ['card'],
    'label' => 'Stripe',
],
```

4. Set `PAYMENT_DRIVER=stripe` (or pass a driver name to `PaymentGatewayManager::driver()` in a future multi-gateway flow).

No controller, form request, service, repository or migration changes are needed. `PaymentGatewayManager` resolves the class from config at call time, and `ModuleServiceProvider` binds the default interface.

**Production note:** this demo captures inside the DB transaction. With a real gateway, prefer create intent → client-side confirmation → webhook reconciliation, and add explicit compensation (void/refund) if a later DB write fails. Do not log `PaymentDetails` (customer PII) or `client_secret`.

---

## 7. Edge cases covered

| Case | Behaviour |
|---|---|
| Out of stock while adding | 409 `insufficient_stock` with requested/available counts |
| Out of stock between prepare and confirm | Products locked and rechecked; 409, no order, stock unchanged |
| Two buyers, one unit left | Guarded `where('stock','>=',qty)->decrement()`; only one order succeeds |
| Guest → authenticated | Lines merged into the user cart, capped at stock; guest cart deleted |
| Cart item from another cart | 404 `cart_item_not_found` (scoped lookup) |
| Cart edited after prepare | 409 `stale_checkout` |
| Product/cart currency differs | 422 `currency_mismatch`; never mixes currencies in a subtotal |
| Expired guest cart token | Old cart deleted, fresh token issued on the next request |
| Expired guest token used at login | Guest lines are not merged; stale cart is discarded |
| Unknown checkout id | 409 `stale_checkout` |
| Guest order lookup with empty/wrong email | 404; user orders are never exposed to anonymous requests |
| Missing or stale CSRF token | 419 `csrf_token_mismatch` |
| Payment declined | 402, cart and stock preserved for retry |
| Currency precision | Integer minor units end-to-end; no floating-point totals |
| Invalid/malformed input | Form Requests → 422 `validation_failed` with field errors |
| Unexpected exception | Global renderer → structured 500 JSON, no stack trace in response |

---

## 8. Handover notes

- The original static site remains in `../site/` and is byte-for-byte unchanged; the rendered copies live in `backend/resources/views` and `backend/public`. Product `image_path` values point at `/assets/...`, which is served from `backend/public/assets`. No images or videos were generated.
- No checkout URL, destination inbox or audio-spec values were invented. When the owner supplies them, update the storefront separately and keep the API's product copy in `ProductSeeder` aligned.
- Laravel's default demo user is seeded (`test@example.com`) only to exercise the authenticated-cart path; remove it before launch.
- The checkout page now places a **demo** order through the simulated gateway. Nothing in the UI asks for card details and no real transaction occurs. `/order` can re-display it, but only with the checkout email.
- `../site/cart-store.js`, `../site/cart.js` and `../site/checkout.js` are the original localStorage preview files. The backend copies deliberately replace them; keep future design edits in both places until the static preview is retired.
