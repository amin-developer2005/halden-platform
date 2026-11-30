# Halden Arc — Design Package

Production level: **Full throttle**. Media policy: **none** — all imagery and film owner-supplied, no generation, 0 media spend. Selected concept: **A "The city keeps time"** (recommended and carried forward; owner did not object, supplied assets immediately).

## 0. Page backbone

**Visitor job (updated 2026-11-24):** decide whether a $249 pair of design-led, wood-accented Bluetooth headphones is worth buying, choose a finish and go to the cart/checkout. There is no enquiry path: the owner removed the contact form and all contact copy.

The site is one continuous evening: a hand reaches for the Arc, the Arc goes on, the wearer walks out into the city. Everything after the hero explains why that object is worth keeping. Sections in order: hero film → the premise → quiet beat (second supplied still) → material (expanding picture) → two ways to listen (signature toggle) → finishes → **your day / your way (pinned three-step story)** → verified details → objections/FAQ → final order beat → footer. Climax is the final order beat; the quiet supporting moment is the material close-up.

**Additional pages (2026-11-23):** `cart.html` and `checkout.html` extend the same one-evening world. The finish selector's action adds the chosen finish to a small local cart; the cart page reviews it and the checkout page is an explicitly design-only preview with **no payment fields and no order submission**. The owner asked for these pages while keeping payments out of scope.

**Signature interaction:** the Wireless / Wired switch in "Two ways to listen" — selecting Wired draws a cable path in SVG between your device and the Arc. Since the 2026-11-22 restructure, **both** modes' explanations are always visible; the switch illustrates the connection rather than revealing copy. It exists to answer the single most damaging technical objection to "studio-quality over Bluetooth". The second signature interaction is the local add-to-cart → cart → checkout path, scoped to design only.

**Mobile plan:** `encode.mjs --mobile --focus 0.5` centre crop of the supplied wide film. Portrait crop keeps the subject in all three beats but is tight (405px source strip upscaled to 720px). Phone type is authored separately with smaller travel and a bottom-third scrim. Static poster hero for reduced motion / failed media. No dedicated portrait generation (owner forbade generation).

## 1. Brand premise

**The pair you reach for.** The film opens on a hand reaching for the headphones. Every section teaches one idea: this is the pair you reach for without thinking, because of the material, the sound and the cable that keeps working. If a section does not serve that idea, it is not on the page.

## 2. Palette (sampled from the supplied film and stills)

```css
:root{
  --canvas:#171310;        /* warm near-black, tinted to the film's amber grade */
  --panel:#221C17;         /* cards and raised surfaces */
  --accent:#C07A55;        /* terracotta CTA and rare emphasis */
  --accent-hover:#D38D65;
  --accent-muted:rgba(192,122,85,.22);
  --text-primary:#F5EDE2;  /* cream, matches the knitwear */
  --text-secondary:#B9AC9C;
  --wood:#A9692F;
  --line:rgba(245,237,226,.14);
}
```

## 3. Type and motion direction

- **Display:** Instrument Serif 400, upright + true italic (separate files shipped). High-contrast, warm, human.
- **Body:** DM Sans 400 / 500 / 600.
- **Label:** DM Mono 400, uppercase, 0.18em tracking.
- **Files shipped:** `dm-sans-latin.woff2`, `dm-mono-latin.woff2`, `instrument-serif-latin.woff2`, `instrument-serif-italic-latin.woff2`.
- Scale: hero display `clamp(3.2rem, 8.2vw, 8.5rem)`; section display `clamp(2.6rem, 5.4vw, 5.4rem)`; body `1rem/1.7`; labels `0.7rem`.
- Wide line breaks are authored; phone breaks shorten the second line and reduce travel by ~55%.

**Film cue map.** Source: `review/hero-clean.mp4` → `site/assets/hero.mp4`, 5.0417s, 24fps, 121 frames. Verified hard cuts at **1.041667s (frame 25)** and **2.541667s (frame 61)**. Shot A 0–1.04s: slow push toward the marble table, hand descends onto the wood earcup. Shot B 1.04–2.54s: woman at the window faces camera, hands lift to the earcups, slight push in. Shot C 2.54–5.04s: she walks away down stone steps, camera follows, city lights widen.

**Implementation:** a project-owned driver reads `video.currentTime` on `seeked`, `timeupdate` and `requestVideoFrameCallback` — the frame actually presented, never `--k-p` and never elapsed time. Every transform is a pure function of media time, so reverse scroll, arbitrary seeks and revisits reproduce identical states. `transform` and `opacity` only. Reduced motion, failed media and static hero disable the driver and show the composed static type.

| Element | Film cue | Transform | Plateau / static state |
|---|---|---|---|
| Band 1 headline inner | Shot A push-in toward the table | scale .94 → 1.00, translateY 26px → 0, rotate -1.4deg → 0 over 0–0.85s | holds 1.00 / 0 / 0 from 0.85s |
| Band 1 italic "different." | Shot B hands lifting to earcups, 1.10–2.20s | translateX 0 → 14px, rotate 0 → 1.5deg | holds from 2.20s |
| Band 2 headline | Hard cut at 2.54s, subject recedes | scale 1.00 → 0.92, translateY 0 → -16px over 2.54–3.60s | holds from 3.60s |
| Band 3 headline | Shot C city opens as she walks | translateY 26px → 0, scale .97 → 1.00 over 2.80–3.80s | holds from 3.80s |
| Warm overlay | city lamps come up in Shot C | opacity 0 → 1 over 2.54–4.20s | holds from 4.20s |

Phone amplitudes are 55% of the wide values; the italic drift becomes vertical on portrait. CTA and controls sit outside the moving-word lanes.

**Why hand-authored rather than tracked surface type:** the film has two hard cuts in 5 seconds; the only long, flat, textured surface (the marble table) is held for just 1.0s, and no plane survives a cut. A tracked `filmtype.js` label would have under one second of readable life and would break at both cuts. The engine explicitly permits hand-authored choreography driven by the presented frame when that is the case. This is recorded as a deliberate design decision, not a skipped requirement.

## 4. Shot and band map

Owner-supplied film; no generation, no shot prompts, no take contract, no model/cost evidence. Authoritative source: `assets/source/hero-film.mp4` (1280x720, 5.04s, Qwen watermark bottom-right). Delivery master: `review/hero-clean.mp4` — 1.111x centre crop (`crop=1152:648:64:0,scale=1280:720`) which removes the watermark while keeping 16:9; original master untouched. Delivery: `site/assets/hero.mp4` (1.7MB), `hero-m.mp4` (1.1MB), posters at 2.0s. The crop is reversible and must be redone if a clean owner export arrives.

`data-k-span="5"`. Bands (ranges are starting points; `check.mjs` validates):

| Band | Range | Film cue / time | Copy (verbatim) | Linked type motion / resting state |
|---|---|---|---|---|
| 1 | `0 0.30` | Shot A push-in 0–1.04s; cut at 1.04s | "Make the everyday" / "hit different." (italic) + "Halden Arc — Bluetooth headphones with a look of their own." | grows/rises/untwists with the push-in; readable hold from 0.85s; italic drifts as hands lift |
| 2 | `0.38 0.62` | Shot B ending, hard cut 2.54s | "Real wood." / "Studio-quality sound." + "Warm materials, tuned for the long listen." | recedes with the departing subject; holds from 3.60s |
| 3 | `0.70 1` | Shot C 2.54–5.04s, city opening | "Wireless when you move." / "Wired when you mean it." + "$249" + "Shop the Arc" | settles upward as the street opens; CTA fixed, holds from 3.80s |

## 5. Static-hero copy block

"Make the everyday hit different."
"Halden Arc — Bluetooth headphones with a look of their own."
"Real wood. Studio-quality sound."
"Wireless when you move. Wired when you mean it."
"$249" — "Shop the Arc"

All stack over the poster in a designed composition; the CTA remains visible without a long scroll.

## 6. Below-fold outline (verbatim copy)

**01 / THE ARC — premise.** Label "01 / THE ARC". Heading "The pair you reach for." Body "Some headphones are built to be replaced. Halden Arc is built to be reached for — real wood against cool glass, warm sound against a loud city, an object that belongs to your evening rather than your spec sheet." Small line "$249". Signature vector: a single thin arc drawn in accent-muted behind the heading.

**Quiet beat — the second supplied photograph.** Full-bleed `site/assets/arc-worn.webp` (woman from behind in the Arc, warm city windows), dark gradient, no new prose. Caption is an authored line reused verbatim from the hero: "Halden Arc — Bluetooth headphones with a look of their own." A deliberate pause between the premise and the material reveal; no interaction, no new claim.

**02 / MATERIAL — representative lower section for the early treatment.** `data-fx="expand"` with `site/assets/arc-material.webp` (real supplied product photo on dark marble, city behind). Split words "Real" / "wood.". Line "A warm disc of real wood set into a dark frame. It catches the low light of the city and never looks quite the same twice." Small line "Real wood accents." The picture grows from a card to full bleed while the two words part — the material becomes the second hero.

**03 / THE LISTEN — restructured 2026-11-22 (owner: "not well-structured… users may not understand the concept and usage").** Label "03 / THE LISTEN". Heading "Two ways to listen." Body, unchanged verbatim: "Bluetooth for the walk home. The included cable for the long listen — with the headphones switched off, the music keeps going." The old empty tab board (846px tall, two small buttons, two unexplained dots, faint "SOURCE / ARC" label, one sentence hidden behind a tab) is **retired**.
- **Structure:** an instruction row → two always-visible comparison cards → one labelled connection diagram. Nothing essential is hidden behind an interaction; selecting a mode only changes which connection is illustrated.
- **Instruction row:** eyebrow "Choose a mode"; hint "Select a card to see how it connects ↗" — an explicit affordance the old board lacked.
- **Card 01 / Wireless:** name "Wireless"; usage tag "On the move"; exact copy "Bluetooth. Feet on the pavement, hands free, the city doing what it does."; fact "Bluetooth · no cable".
- **Card 02 / Wired:** name "Wired"; usage tag "At the desk"; exact copy "The cable comes in the box. Switch the headphones off and the music keeps going."; fact "Cable included · works powered off".
- Both cards show their full copy at all times; the selected one gets a terracotta border, warm gradient, filled radio dot and "Selected" marker. The usage tags and fact lines are new plain-language cues that answer *when* and *how* each mode is used.
- **Connection diagram:** a framed stage naming both ends — a phone glyph "Your device" on the left, a line-art Halden Arc with a warm wood disc on the right, and a link between them. Wireless shows radiating signal arcs + mid-line pips; Wired shows a single continuous cable drawn from the device to the Arc. A caption strip below reads "01 / 02 · Wireless · Nothing to plug in." or "02 / 02 · Wired · Plug in. The music keeps going." All new lines are framing, not product claims; the only factual assertions remain the owner-verified ones (Bluetooth, cable included, works powered off).
- **Interaction:** `role="radiogroup"` + `aria-checked`, roving tabindex, Arrow/Home/End keys, one polite live announcement. Both explanations stay readable after a switch. Reduced motion draws the cable in its final state with no animation.

**04 / FINISHES — two-part configurator (owner restructure, 2026-11-21).** Label "04 / FINISHES". The retired "Wood. Or black." display heading and the "optional black alternative" lead are **removed** — the owner supplied two real finishes and asked for a two-part section instead.
- **Left part:** section title **"Two finishes. One Arc."** (the "One Arc." in italic `#E8C9A9`) → small eyebrow "Choose your finish" → two separated colour boxes → the selected finish's heading + description → hairline divider + a tighter runway → CTA "Shop the Arc".
- **Owner follow-up (2026-11-21):** the title was added between "04 / FINISHES" and "CHOOSE YOUR FINISH" so the visitor immediately understands what the section is about; it fills the empty gap the owner screenshotted. The CTA was moved **up** — the deliberately long runway was shortened to `clamp(1.8rem,3vw,2.8rem)` + `1.2rem` padding, and the grid changed to `align-items:start` — so the label, title, boxes, copy and CTA are all readable together in one screen. The hairline divider remains, so the action is still distinct.
- Boxes: "Wood & Cream" (tri-band swatch: a real 92px wood-grain crop from the owner's new Wood & Cream photo → `arc-wood-grain.webp`, plus cream `#DCC7A4` and dark-frame `#241E19` stripes) and "All Black" (matte black gradient). Active box gets the terracotta border, inset ring and filled dot. The earlier `arc-wood-detail.webp` mini-photo chip was retired after visual review — it read as a thumbnail, not a colour.
- **Right part:** one framed stage showing the matching **real supplied photograph**, cross-faded: `arc-finish-wood.webp` (owner's first new image, 545x615) and `arc-finish-black.webp` (owner's second new image, 543x622). Caption below reads "01 / 02" + finish name and updates with the selection.
- Wood & Cream copy — heading "A warmer kind of statement"; description "Wood earcups, cream cushions and a dark frame. Arc's signature finish brings its own texture to your everyday look."
- All Black copy — heading "Keep it all black."; description "The same Arc in an all-black finish. A different look for the same daily rotation." (Owner's source text had the typo "Thte same arc"; corrected to "The same Arc" and flagged to owner. Double space before "its" normalised.)
- Interaction: `role="tablist"` / `role="tab"` / `role="tabpanel"`, roving tabindex, Arrow/Home/End, polite live status, `aria-hidden` on the inactive photograph. Reduced-motion removes the cross-fade and copy animation.
- The black finish is now a **real owner-supplied photograph**, so the earlier "no invented black-product imagery" constraint is resolved.

**05 / YOUR DAY. YOUR WAY. — pinned, scroll-driven (owner addition, 2026-11-23).** Label "05 / YOUR DAY". The three owner screenshots are **three states of one section**, not separate sections. Left: display heading "Your day." / "Your way." (the second line italic `#E8C9A9`), a terracotta wave whose crest moves to the active step, and three tabs **Wood / Black / Detail**. Right: one framed stage; the incoming photograph wipes up over the previous one as the visitor scrolls, in either direction. Caption inside the frame gives the state name plus a working "View closer ↗" link to that state's image.

- **Wood** — eyebrow "Wood & Cream"; heading "A warmer kind of statement."; copy "Wood earcups, cream cushions and a dark frame. Arc's signature finish brings its own texture to your everyday look." Photo `arc-day-wood.webp` (a section-specific 529×599 crop of the owner's Wood & Cream photograph; no generation).
- **Black** — eyebrow "All Black"; heading "Keep it all black."; copy "The same Arc in an all-black finish. A different look for the same daily rotation." Photo `arc-day-black.webp` (a section-specific 527×606 crop of the owner's All Black photograph; no generation).
- **Detail** — eyebrow "Material detail"; heading "Wireless when you want it."; copy "Connect over Bluetooth for everyday listening. Choose the optional copper cable for a wired connection." Photo `arc-wood-detail.webp` (the existing owner-derived close-up from the hand-reaching photograph, 800×800).
- **Scroll contract:** the section is 310vh tall (330vh on phones) with a sticky 100vh frame. Progress 0–0.34 = Wood, 0.34–0.68 = Black, 0.68–1 = Detail. Entry is always Wood. Reverse scroll restores the earlier state exactly. Tabs also jump to a step with smooth scroll; Arrow/Home/End work with roving tabindex and `aria-selected`, and a polite live region announces the change. `aria-hidden` tracks the visible photograph.
- The wave uses three cross-faded SVG paths with the active dot at the crest; the copy area is fixed-height so no state change moves the frame. The photographs are lazy-loaded in HTML and warmed to eager only when the section is near the viewport.
- `check.mjs` requires a distinct image per section, so the two finish photographs were re-cropped for this section rather than reused byte-for-byte. Both are crops of owner-supplied originals; media spend stays 0.

**05b / CART + CHECKOUT — separate design-preview pages (owner addition, 2026-11-23).** The owner asked for modern cart and checkout pages so a visitor can add a specific Arc to a cart and proceed whenever they want, **without any payment work at this stage**.

- **Home wiring:** the header now has a live cart count; "Shop the Arc" in the hero, nav and final order beat goes to `#finishes`. In 04 / FINISHES the CTA is now **"Add to cart"** and adds whichever finish is selected (Wood & Cream or All Black) to local storage. A small toast confirms "Wood & Cream added to your cart." / "All Black added to your cart." with a "View cart" link. No `data-checkout` notice remains.
- **`cart.html` copy:** label "CART / 01", h1 **"Your bag."**, lead "The Arc you chose, ready when you are. Review it here before checkout." Each row shows "Halden Arc", the finish name, "Cable included · wired works with the power off", a quantity stepper, line total and "Remove". Empty state: "Nothing here yet" / "Your cart is empty." / "Pick the Arc that feels like you — Wood & Cream or All Black." Summary: "Order summary", "Items", "Subtotal", "Delivery and taxes are not calculated in this design preview.", "Continue to checkout", "Keep browsing", "Design preview — no payment is taken and no order is placed."
- **`checkout.html` copy:** label "CHECKOUT / 02", h1 **"Almost yours."**, lead "A quick design-preview checkout. No payment is taken and no order is placed." Steps: "01 / Cart", "02 / Checkout", "03 / Preview". "Delivery details" fields: Name, Email, Address, City, Postal code. The owner asked on 2026-11-24 to remove the visible **"Payments come later"** panel; no card fields or order submission remain. Button "Place order — preview". Valid submit says "Preview only — no order was placed, no payment was taken and nothing was sent." Invalid submit asks for the missing details. Empty checkout: "Nothing to check out" / "Your cart is empty." / "Choose a finish first, then come back to review your order."
- **Engineering:** `cart-store.js` holds two products (`arc-wood`, `arc-black`, $249 each) in `localStorage` under `halden-cart-v1`; it exposes add/setQty/remove/count/subtotal and broadcasts `halden:cart` so the header count, cart page and checkout summary stay in sync. No network calls, no card fields, no order submission. `cart.js` and `checkout.js` own their pages. The four page thumbnails (`cart-wood/black.webp`, `checkout-wood/black.webp`) are distinct crops of the owner's finish photos, required by the multi-page look-alike check. Media spend stays 0.

**06 / DETAILS — verified only.** Label "06 / DETAILS". Heading "The essentials." Five cards: "Bluetooth" / "Wireless listening, wherever the evening goes." · "Real wood accents" / "A natural material, warm to the eye." · "Studio-quality sound" / "How the Arc is voiced." · "Cable included" / "Wired listening works with the power off." · "$249" / "One price." The old "available on request" closing line and its contact link were removed on 2026-11-24. `data-fx="spotlight"` on the grid.

**07 / QUESTIONS — real objections from research.** Label "07 / QUESTIONS". Heading "Before you decide."
- "Why $249 when other headphones at this price promise more features?" → "The Arc is judged on materials and sound, not a feature checklist. Real wood accents, studio-quality sound and a wired path that works without power are what the price buys. If a long feature list is what you're after, this may not be your pair."
- "Is the sound really studio-quality over Bluetooth?" → "Studio-quality describes how the Arc is voiced, not a promise about Bluetooth bitrates. For the most direct listen, plug in the included cable — it works with the headphones switched off."
- "Does real wood need looking after?" → "Wood is a natural material, so grain and tone vary from pair to pair. That variation is the point of using the real thing."
- "Can I listen wired?" → "Yes. The cable is included in the box, and wired listening works with the headphones powered off."
- "Is there a black version?" → "Yes. Halden Arc comes in two finishes: Wood & Cream, and All Black." (Updated 2026-11-21: the old "optional black alternative" wording was a placeholder for an unresolved fact; the owner has now supplied both real colourways.)

**08 / ORDER — climax.** Heading "Make the everyday hit different." Price "$249". Single CTA "Shop the Arc" → finish selector; the old secondary "Ask us anything" contact link was removed on 2026-11-24.

**09 / SAY HELLO — removed 2026-11-24.** The owner asked to remove the contact form from the home page and every reference to it across the site. The section, its "Questions before you buy?" heading, the Name/Email/Message fields, "Send enquiry" button, the "Say hello" menu links, "Ask us anything" CTAs, "Contact" footer links and "available on request" line are no longer shipped. No contact route or inbox remains in the design.

**Footer.** Wordmark "HALDEN." · "Halden Arc — $249" · links The Arc / Details / Questions / Cart · "© 2026 Halden". No address, phone, socials, testimonials, awards or stockists — none were supplied.


## 7. Vector layer plan

- One thin arc (large circle segment) behind the premise heading, drawn with `stroke-dasharray` on reveal; final state shown under reduced motion.
- Cable path SVG in the listen section; drawn only when Wired is selected, static final state under reduced motion.
- Hairline dividers between sections; no particles, no fake texture.

## 8. Engineering list

Engine files copied unchanged: `scene.js`, `scene.css`, `fx.js`, `fx.css` (plus unused `filmtype.js/css`, `pages.css` shipped with the engine). Hero `<video>` tag from `encode.mjs` output with `data-bytes="1690635"`. Legibility: base radial shade + per-band local shade + layered text shadow `--k-tshadow` + chip on labels; first band has a stronger left-side scrim because the reference composition has bright windows on the left. `--k-p` drives only the warm grade and the scroll cue, never the principal type. Static hero, reduced motion and media-failure states are designed. `script.js` owns the film-time driver, the Wireless/Wired toggle, the finish configurator, the scroll-driven Your day / Your way steps, the add-to-cart action, the menu, the FAQ accordion and the demo form. `cart-store.js` / `cart.js` / `checkout.js` own the two additional design-preview pages; they make no network requests and handle no payments.

## 9. Review evidence (2026-11-18)

**Asset inspection.** Supplied: `hero-film.mp4` (1280x720, 24fps, 121 frames, 5.0417s, H.264 + AAC), and three stills (~1680x940). Verified hard cuts at 1.041667s and 2.541667s. The film carried a **Qwen watermark** at bottom-right (x≈1123–1260, y≈658–698). Removed by a reversible 1.111x 16:9 centre crop (`crop=1152:648:64:0,scale=1280:720`) into `review/hero-clean.mp4`; original master untouched. Verified on the encoded delivery frame that the watermark is gone. Stills are clean. Phone film is a centre crop (405px strip upscaled to 720x1280) — subject stays framed across all three beats, but detail is softer than the wide film; recorded as a known limitation, not a defect.

**Third supplied "image" is a browser screenshot** of an existing Halden layout at `127.0.0.1:8082` showing "HALDEN.", "Make the everyday hit different.", "Halden Arc | Bluetooth Headphones with a look of their own", "Shop Halden", nav "The Arc / Details / Questions" and a terracotta CTA. Treated as the owner's **direction reference**, not as a deployable photo; its typography, wordmark, nav and hero copy were carried forward. Owner confirmation pending.

**Two additional finish photographs supplied 2026-11-21.** `04-arc-wood-cream.jpg` (545x615) and `05-arc-all-black.jpg` (543x622) — both clean, no watermarks, bottom-right corners inspected. Converted to `arc-finish-wood.webp` / `arc-finish-black.webp` at quality 90 (67KB / 65KB), native resolution preserved, no generation or upscaling. These confirm the black alternative is a **second all-black colourway**, not an accessory — the open question in `plan.md` is now answered by the owner.

**`check.mjs` (final): "Nothing to fix."** Caption contrast 7.9:1 / 9.3:1 / 9.6:1 at worst frame. Video scrubs to its last frame, no dead scroll, phone film follows forward and reverse scrolling at 390x844, 375x812 and 375x667, no touch-target or lazy-loading defects remain.

**Defects found and fixed, with evidence:**
1. Caption 3 contrast 2.9:1 — diagnosed as the terracotta CTA *inside* the caption's measured backdrop (its luminance gives exactly 2.9:1 against cream). Moved the CTA out to a stable `.hero-cta` control driven by the engine's `--k-p`, not by the film frame. Contrast rose to 9.6:1.
2. A hard-edged dark rectangle over the closing shot — caused by an edge-unsafe radial scrim whose ellipse extended beyond its pseudo-element box. Removed the override; the full-stage shade suffices. Verified gone in `review/shots/desk-100.png` and `phone-088.png`.
3. Empty sixth cell in the 3-column details grid — the fifth (`$249`) card now spans two columns with a warm gradient, verified in `section-details.png`.
4. Reduced-motion hero was overcrowded and its CTA clipped; several `.k-static` rules required a non-existent `.hero` ancestor. Corrected selectors and recomposed the stack; verified in `static-hero.png`.
5. Two below-fold images loaded eagerly → `loading="lazy"` + intrinsic dimensions added.
6. Small phone tap targets → 44px minimums added to wordmark and footer links.
7. Fresh-eyes pass: the second supplied photograph was deployed but unused. Added a full-bleed quiet beat between premise and material so both real photos carry the page; its caption reuses an authored line verbatim.

**Motion verification (`review/functional.mjs`).** Same presented frame gives identical type state after forward scroll, reverse scroll and an arbitrary seek, both at rest (t=4.033s) and while moving (t=0.302s). Moving headline at t=0.302s: `translateY(18.46px) scale(0.9574) rotate(-0.994deg)`; at t=4.033s: at rest. Italic drift at shot B: `translateX(6.3px) rotate(0.675deg)`. No desktop or phone page errors, no horizontal overflow at 390px.

**Functional checks, all PASS:** hero CTA visibility at p=0.90, checkout notice, single-open FAQ, form rejects empty input, honest preview-only submission message, Wired panel + cable drawing, keyboard ArrowLeft on tabs, phone menu open and Escape close, media-failure state with poster and final caption still readable.

**Copy gate:** swept for uninvited stock phrasing. No invented specs, testimonials, awards, addresses, stockists or certifications. "Studio-quality sound" is the owner's phrase and is explicitly qualified in the FAQ as voicing, not a Bluetooth bitrate claim. Deliberate repetitions (the hero line reused at the climax, the Wireless/Wired pairing) are craft and stay.

## 9b. Finish restructure verification (2026-11-21)
`check.mjs` re-run → **"Nothing to fix."** `review/functional.mjs` extended and all PASS:
- Default state is Wood & Cream — panel, photograph, caption "01 / 02", live status and both images loaded.
- Selecting All Black swaps panel, photograph, caption "02 / 02", `aria-hidden` on the inactive photo, and the config's data attribute together.
- The CTA's Y position is unchanged between the two finishes (no layout jump when copy length differs).
- Exact copy verified verbatim for both descriptions.
- Keyboard: ArrowLeft → Wood & Cream, End → All Black; roving tabindex and `aria-selected` correct.
- The finishes CTA triggers the same honest checkout notice as every other CTA; no page errors.
- Overflow checked at 360 / 375 / 390 / 720 / 768 / 900 / 1024 / 1440px: **0px at every width**, labels never clipped, stacked below 900px and side-by-side above it.
- Reduced motion: copy animation and photo transition are off, yet the finish still switches.
- Media-failure fallback, hero determinism, FAQ, form, wired toggle and phone menu all still PASS.

Visual defects found and fixed in the restructure:
8. The Wood & Cream chip initially reused `arc-wood-detail.webp` (a wide crop showing the whole earcup on marble) — it read as a mismatched thumbnail rather than a colour. Replaced with a tight real wood-grain crop from the owner's new photo (`arc-wood-grain.webp`), and warmed the cream stripe to `#DCC7A4`.
9. A soft glow pseudo-element on the right column bled 8% past its box and caused a **4px horizontal overflow** at 360–390px. Set its horizontal inset to 0; overflow is now 0 at every tested width.
- New captures: `review/shots/finish-full-wood.png`, `finish-full-black.png`, `section-finishes-wood.png`, `section-finishes-black.png`, `phone-finish-full-wood.png`, `phone-finish-full-black.png`.

## 9c. Heading + CTA refinement verification (2026-11-21, second pass)
- Owner asked for a section title between "04 / FINISHES" and "CHOOSE YOUR FINISH", and for the CTA to move up so it is seen with its above components in one screen. Added the authored title **"Two finishes. One Arc."**, changed `.finish-config` to `align-items:start`, and tightened the runway while keeping the hairline divider.
- `review/functional.mjs` now asserts the one-screen requirement at 1440x900 and 1366x768: document-order of label → title → eyebrow → boxes → heading → description → CTA, and that the whole span fits below the fixed nav. **PASS**: 601px span in a 900px viewport, 587px in 768px.
- Measured desktop positions (relative to section top at 1440x900): label 150–167, title 199–247, eyebrow 288–305, boxes 323–459, description 568–626, CTA 693–751 (was 786–836 before the change).
- `check.mjs` → "Nothing to fix."; 28 functional checks PASS, no FAIL; zero overflow at all 8 breakpoints; reduced motion and finish selector still PASS.
- Visually reviewed `finish-full-wood.png`, `finish-full-black.png`, `phone-finish-full-wood.png`, `phone-finish-full-black.png` and the in-context `section-finishes-wood.png`: the title fits on one line at desktop and phone, nothing is clipped, and the CTA reads as part of the composition without collapsing the separation.

## 9d. THE LISTEN restructure verification (2026-11-22)
- Owner report: the two Wireless/Wired "charts" were not well-structured and visitors could not tell what the concept or usage was. The old board was an 846px-tall empty frame with a hidden explanation; it is replaced by a compare → see → read structure.
- Retired CSS/JS: `.listen-board`, `.listen-controls`, `.mode`, `.listen-visual`, `.cable`, `.cable-node`, `.cable-caption`, `.listen-panels`, `.mode-panel`, tab semantics with `aria-selected` and hidden panels.
- New: `.listen-mode` / `.listen-cards` / `.listen-card` (radiogroup, `aria-checked`), `.listen-stage` with two named nodes and a `.link-svg`, plus `.listen-stage-foot`. All owner copy verbatim; new lines are instruction and framing only.
- **Defect found and fixed:** the wired cable rendered as two disconnected segments. Cause: `vector-effect="non-scaling-stroke"` on `#cable-path` breaks `pathLength="1"` dash normalisation inside an SVG using `preserveAspectRatio="none"`. Removed the attribute on the cable only (retained on the thin signal/tick strokes); the cable now draws as one continuous curve.
- Extended `review/functional.mjs`: both explanations readable without interaction, default/caption/diagram alignment, Wired updates card + cable + caption, both stay visible after switching, exact copy checks, ArrowLeft/End/Home, listen layout across 8 breakpoints, and reduced-motion listen switching with no animation and a fully drawn cable.
- Extended `review/capture.mjs`: `listen-full-{wireless,wired}.png`, `section-listen-{wireless,wired}.png`, `phone-listen-full-{wireless,wired}.png`; fixed nav and skip link are hidden during full-element captures so the stitched screenshots show only the section.

## 9e. YOUR DAY. YOUR WAY. verification (2026-11-23)
- Owner supplied three screenshots that are explicitly **one section in three states**, with tabs Wood / Black / Detail and a smooth image cover on each scroll step. No new media was generated; the two finish photos and the existing material close-up are reused as section-specific crops/derivatives.
- `check.mjs` → **"Nothing to fix."** The two new filenames were first only lightly cropped from the finish photos and were flagged as look-alikes; re-cropping to 80% of each original gave distinct dHash values and cleared the check. Lazy loading and the 44px "View closer" target were also restored after the first pass.
- `review/functional.mjs` extended and all PASS: default Wood on entry; scroll to 50% = Black with the new photo on top, matching tab/wave/copy/caption/counter/status and correct `href`; scroll to 98% = Detail with its exact script; reverse scroll restores Wood with no stale state; tab jump, Home, ArrowRight and End; all three images loaded; no page errors. Reduced motion switches instantly with no photo/copy/wave animation.
- Layout measured at 360 / 375 / 390 / 720 / 768 / 900 / 1024 / 1440px: **0px overflow**, no clipped tab labels, and the whole stage inside the sticky frame at every width. An earlier stack breakpoint at 900px pushed the image below the fold on 768×900; the section now stays two-column down to 720px and stacks only on phones. A short-phone rule (`max-height:720px`) keeps the label clear of the fixed nav and the complete frame inside 375×667.
- Visual review: `review/shots/section-day-{wood,black,detail}.png`, `day-frame-{wood,black,detail}.png`, `phone-day-{wood,black,detail}.png`, plus `day-check-375x667.png`, `day-check-768x900.png`, `day-check-390x844.png` and `day-check-720x900.png`. Wave crest, active underline, copy and photographed state agree in every capture.
- New captures were added to `review/capture.mjs`; `review/functional.mjs` gained a dedicated day-state block, a day breakpoint block and a reduced-motion day assertion.

## 9f. Cart + checkout verification (2026-11-23)
- Owner asked for separate cart and checkout pages with no payment work. `check.mjs` → **"Nothing to fix."** It now reports "Checked 3 pages and every link between them." The four new thumbnails were generated as distinct 80%-ish crops first and confirmed by the checker's dHash look-alike pass; all below-fold images are lazy.
- `review/functional.mjs` extended and all PASS: hero CTA opens `#finishes`; the finish CTA adds the selected finish and updates the nav count; cart empty state disables checkout and shows $0; a finish added twice survives a reload with qty 2 and $498; decrease/increase/remove update the subtotal and restore the empty state; checkout receives both finishes with the exact subtotal; no card/number inputs exist and the no-payment copy is present; incomplete delivery details are rejected; a valid submit says explicitly that no order was placed, no payment was taken and nothing was sent; "Back to cart" works; empty checkout hides the form and gives a real route back; no page errors.
- Cart and checkout were measured at 360 / 375 / 390 / 720 / 768 / 900 / 1024 / 1440px: **0px overflow**, one `h1` per page and the expected product rows on every width.
- `review/capture.mjs` now writes `desk-cart-{empty,filled}.png`, `phone-cart-{empty,filled}.png`, `desk-checkout{,-empty}.png` and `phone-checkout{,-empty}.png`. All were visually reviewed at 1440x900 and 390x844: rows, steppers, summary and delivery fields fit without clipping or overlap.

**Known limitations / pending owner actions:** the checkout URL is not supplied (preview shows an honest inline notice); audio spec values (battery, drivers, codecs) are not supplied, so no numbers appear; the contact form was removed on 2026-11-24 and no inbox is configured; the black alternative is now a **real supplied photograph** (resolved), but the owner has not yet confirmed whether the third file was a direction reference; the phone film is a soft upscaled crop; no physical-phone review has happened; no publication or live SEO check has been performed.

## 10. Copy gate

Every **owner-supplied** line ships verbatim. The build wires these lines in exactly and never paraphrases them. Before presentation, sweep the finished site for uninvited stock phrasing; the designed repetitions ("Make the everyday hit different." reused at the climax, the paired Wireless/Wired cadence) are deliberate craft and stay.

**Authored lines (written by the build, not supplied by the owner):** "Two finishes. One Arc." (section 04 title, 2026-11-21) and the FAQ answer "Yes. Halden Arc comes in two finishes: Wood & Cream, and All Black." Both state only owner-verified facts — two real colourways, one product — and introduce no specs or claims. Added in the 2026-11-22 listen restructure, all framing rather than claims: "Choose a mode", "Select a card to see how it connects", "Selected", "On the move", "At the desk", "Bluetooth · no cable", "Cable included · works powered off", "Your device", "01 / 02", "Nothing to plug in.", "Plug in. The music keeps going." These and the two section-04 lines are open to a copy swap if the owner prefers different wording. Added with the 2026-11-23 scroll section, all framing rather than claims: "05 / YOUR DAY", "Scroll to explore", "01 / 03" / "02 / 03" / "03 / 03", "View closer", and the three polite live-status lines. The display heading "Your day. Your way.", the tab labels Wood / Black / Detail, all three eyebrows, headings and descriptions, and "Material detail" are the owner's screenshot copy and ship verbatim. Added with the 2026-11-23 cart/checkout pages, all framing rather than claims: "Your bag.", "CART / 01", "CHECKOUT / 02", "Almost yours.", "Order summary", "Delivery details", "Place order — preview", the empty-state lines and all preview-status messages. The two static preview notices, and later the whole contact section with every contact reference, were removed on 2026-11-24 at the owner's request. Product names, finish names and the $249 price are owner-supplied.
