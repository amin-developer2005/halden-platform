<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Demo checkout | Halden Arc</title>
<meta name="description" content="A demo checkout for Halden Arc with a simulated payment and a real order confirmation.">
<meta name="theme-color" content="#171310">
<meta name="color-scheme" content="dark">
<script>window.HaldenBootstrap = @json($bootstrap);</script>
<link rel="preload" href="/assets/fonts/instrument-serif-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/integration.css">
</head>
<body>

<a class="skip" href="#checkout-main">Skip to content</a>

<header class="nav" id="nav">
  <a class="wordmark" href="/#top" aria-label="Halden home">HALDEN<span class="dot">.</span></a>
  <nav class="nav-links" aria-label="Main navigation">
    <a href="/#arc">The Arc</a>
    <a href="/#details">Details</a>
    <a href="/#questions">Questions</a>
  </nav>
  <a class="nav-cart" href="/cart">Cart <span class="cart-pill" data-cart-count>0</span></a>
  <a class="nav-cta" href="/#finishes">Shop the Arc <span aria-hidden="true">↗</span></a>
  <button class="menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="menu" aria-label="Open menu">
    <span></span><span></span>
  </button>
</header>

<div class="menu" id="menu" hidden>
  <nav aria-label="Mobile navigation">
    <a href="/#arc">The Arc</a>
    <a href="/#details">Details</a>
    <a href="/#questions">Questions</a>
    <a href="/cart">View cart <span class="menu-cart-count" data-cart-count>0</span></a>
  </nav>
  <p class="menu-foot">Halden Arc — $249</p>
</div>

<main id="checkout-main" class="page-main">

  <section class="section page-head">
    <div class="wrap">
      <p class="label">CHECKOUT / 02</p>
      <h1 class="display page-title">Almost yours.</h1>
      <p class="lead narrow">A demo checkout with a simulated payment. No real transaction is made; a demo order confirmation is issued.</p>
      <div class="checkout-steps" aria-label="Checkout progress">
        <span class="is-done">01 / Cart</span>
        <span class="is-current">02 / Checkout</span>
        <span>03 / Confirmation</span>
      </div>
    </div>
  </section>

  <section class="section cart-page">
    <div class="wrap cart-layout">

      <form class="checkout-form" id="checkout-form" novalidate>
        <p class="checkout-section-label">Delivery details</p>
        <div class="field"><label for="co-name">Name</label><input id="co-name" name="name" type="text" autocomplete="name" placeholder="Your name" required></div>
        <div class="field"><label for="co-email">Email</label><input id="co-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required></div>
        <div class="field"><label for="co-address">Address</label><input id="co-address" name="address" type="text" autocomplete="street-address" placeholder="Street address" required></div>
        <div class="field-row">
          <div class="field"><label for="co-city">City</label><input id="co-city" name="city" type="text" autocomplete="address-level2" placeholder="City" required></div>
          <div class="field"><label for="co-postal">Postal code</label><input id="co-postal" name="postal" type="text" autocomplete="postal-code" placeholder="Postal code" required></div>
        </div>

        <button class="btn btn-solid" type="submit">Place demo order <span aria-hidden="true">↗</span></button>
        <p class="form-state" id="checkout-state" role="status" aria-live="polite"></p>
      </form>

      <aside class="cart-summary checkout-summary" id="checkout-summary" aria-label="Your order">
        <p class="summary-label">Your order</p>
        <div class="checkout-items" id="checkout-items"></div>
        <div class="summary-row"><span>Subtotal</span><span id="checkout-subtotal">$0</span></div>
        <p class="summary-note">Delivery and taxes are not calculated in this demo.</p>
        <a class="btn btn-text" href="/cart">Back to cart <span aria-hidden="true">↗</span></a>
      </aside>

      <div class="cart-empty checkout-empty checkout-confirmed" id="checkout-confirmed" hidden>
        <p class="cart-empty-label">Order confirmed</p>
        <h2 class="display cart-empty-title" id="confirm-order-number">—</h2>
        <p class="cart-empty-copy">Your demo order total is <strong id="confirm-order-total">—</strong>. Stock was checked and your cart is now empty.</p>
        <p class="summary-note" id="confirm-payment">Simulated payment — no real transaction was made.</p>
        <a class="btn btn-solid" id="confirm-order-link" href="/order">View order details <span aria-hidden="true">↗</span></a>
        <a class="btn btn-text" href="/#top">Back to the Arc <span aria-hidden="true">↗</span></a>
      </div>

      <div class="cart-empty checkout-empty" id="checkout-empty" hidden>
        <p class="cart-empty-label">Nothing to check out</p>
        <h2 class="display cart-empty-title">Your cart is empty.</h2>
        <p class="cart-empty-copy">Choose a finish first, then come back to review your order.</p>
        <a class="btn btn-solid" href="/#finishes">Choose your finish <span aria-hidden="true">↗</span></a>
      </div>

    </div>
  </section>

</main>

<footer class="footer">
  <div class="wrap footer-wrap">
    <div class="footer-brand">
      <a class="wordmark" href="/#top">HALDEN<span class="dot">.</span></a>
      <p>Halden Arc — $249</p>
    </div>
    <nav class="footer-links" aria-label="Footer navigation">
      <a href="/#arc">The Arc</a><a href="/#details">Details</a><a href="/#questions">Questions</a><a href="/cart">Cart</a>
    </nav>
    <p class="footer-legal">© 2026 Halden</p>
  </div>
</footer>

<script src="/halden-api.js" defer></script>
<script src="/cart-store.js" defer></script>
<script src="/script.js" defer></script>
<script src="/checkout.js" defer></script>
</body>
</html>
