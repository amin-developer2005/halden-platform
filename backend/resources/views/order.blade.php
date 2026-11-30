<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Your order | Halden Arc</title>
<meta name="description" content="Look up your demo Halden Arc order with its order number and checkout email.">
<meta name="theme-color" content="#171310">
<meta name="color-scheme" content="dark">
<script>window.HaldenBootstrap = @json($bootstrap);</script>
<link rel="preload" href="/assets/fonts/instrument-serif-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/integration.css">
</head>
<body>

<a class="skip" href="#cart-main">Skip to content</a>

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

<main id="order-main" class="page-main">

  <section class="section page-head">
    <div class="wrap">
      <p class="label">ORDER / 03</p>
      <h1 class="display page-title">Your order.</h1>
      <p class="lead narrow">Look up a demo order with the number and email you used at checkout.</p>
      <div class="checkout-steps" aria-label="Checkout progress">
        <span class="is-done">01 / Cart</span>
        <span class="is-done">02 / Checkout</span>
        <span class="is-current">03 / Confirmation</span>
      </div>
    </div>
  </section>

  <section class="section cart-page">
    <div class="wrap cart-layout">

      <form class="checkout-form" id="order-lookup-form" novalidate>
        <p class="checkout-section-label">Find your order</p>
        <div class="field"><label for="lookup-order">Order number</label><input id="lookup-order" name="order" type="text" autocomplete="off" placeholder="HDN-20261125-XXXXX" required></div>
        <div class="field"><label for="lookup-email">Email used at checkout</label><input id="lookup-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required></div>
        <button class="btn btn-solid" type="submit">Find order <span aria-hidden="true">↗</span></button>
        <p class="form-state" id="order-state" role="status" aria-live="polite"></p>
      </form>

      <aside class="cart-summary checkout-summary" id="order-summary" aria-label="Your order" hidden>
        <p class="summary-label" id="order-summary-label">Order details</p>
        <div class="checkout-items" id="order-items"></div>
        <div class="summary-row"><span>Status</span><span id="order-status">—</span></div>
        <div class="summary-row"><span>Total</span><span id="order-total">—</span></div>
        <p class="summary-note" id="order-payment">Simulated payment — no real transaction was made.</p>
        <a class="btn btn-text" href="/#top">Back to the Arc <span aria-hidden="true">↗</span></a>
      </aside>

      <div class="cart-empty checkout-empty" id="order-not-found" hidden>
        <p class="cart-empty-label">Not found</p>
        <h2 class="display cart-empty-title">No order matched.</h2>
        <p class="cart-empty-copy">Check the order number and use the same email you entered at checkout.</p>
        <a class="btn btn-text" href="/cart">Back to your cart <span aria-hidden="true">↗</span></a>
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
<script src="/order.js" defer></script>
</body>
</html>
