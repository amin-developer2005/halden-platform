<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Your cart | Halden Arc</title>
<meta name="description" content="Review your Halden Arc in Wood & Cream or All Black before checkout.">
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
  <a class="nav-cart" href="/cart" aria-current="page">Cart <span class="cart-pill" data-cart-count>0</span></a>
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

<main id="cart-main" class="page-main">

  <section class="section page-head">
    <div class="wrap">
      <p class="label">CART / 01</p>
      <h1 class="display page-title">Your bag.</h1>
      <p class="lead narrow">The Arc you chose, ready when you are. Review it here before checkout.</p>
    </div>
  </section>

  <section class="section cart-page">
    <div class="wrap cart-layout">

      <div class="cart-list" id="cart-list" aria-live="polite"></div>
      <p class="sr-only" id="cart-status" role="status" aria-live="polite"></p>

      <div class="cart-empty" id="cart-empty" hidden>
        <p class="cart-empty-label">Nothing here yet</p>
        <h2 class="display cart-empty-title">Your cart is empty.</h2>
        <p class="cart-empty-copy">Pick the Arc that feels like you — Wood &amp; Cream or All Black.</p>
        <a class="btn btn-solid" href="/#finishes">Choose your finish <span aria-hidden="true">↗</span></a>
      </div>

      <aside class="cart-summary" aria-label="Order summary">
        <p class="summary-label">Order summary</p>
        <div class="summary-row"><span>Items</span><span id="cart-items-count">0</span></div>
        <div class="summary-row"><span>Subtotal</span><span id="cart-subtotal">$0</span></div>
        <p class="summary-note">Delivery and taxes are not calculated in this demo.</p>
        <a class="btn btn-solid summary-action" id="cart-checkout" href="/checkout">Continue to checkout <span aria-hidden="true">↗</span></a>
        <a class="btn btn-text" href="/#finishes">Keep browsing <span aria-hidden="true">↗</span></a>
        <p class="preview-note">Demo checkout — payment is simulated; no real transaction is made.</p>
      </aside>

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
<script src="/cart.js" defer></script>
</body>
</html>
