# Halden Platform

Premium web experience for **Halden Arc**, a $249 Bluetooth headphone with real wood accents, studio-quality voicing and an included cable for passive wired listening.

## Repository structure

- `site/` — standalone static site: home page, cart and checkout pages, styles, scripts and delivery media.
- `backend/` — Laravel application serving the same experience, with cart/checkout APIs and clean module boundaries.
- `assets/source/` — owner-supplied source photography and hero film.
- `.10k/` — plan, design package and shipped review/encode tooling.
- `review/` — functional, motion and screenshot verification scripts.

## Local preview

```bash
node .10k/tools/preview.mjs site --port 8080
```

Then open `http://127.0.0.1:8080/`.

## Verification

```bash
node .10k/tools/check.mjs site review
node review/functional.mjs
```

For the Laravel backend:

```bash
cd backend
php artisan test
```

The checkout is a design preview: it takes no payment and places no real order.
