> Local fixture `examples/store.html`. The checkout directory is shown as `/project`.

# ShipCheck Report

**Target:** /project/examples/store.html\
**Final URL:** file:///project/examples/store.html\
**Score:** 81/100

## Summary

| Severity | Count |
| -------- | ----: |
| Errors   |     1 |
| Warnings |     1 |
| Info     |     5 |
| Passed   |    14 |

## Issues

### SEO

#### ℹ️ No canonical link found

- **Suggestion:** Add <link rel="canonical"> to avoid duplicate-content ambiguity.

#### ℹ️ Open Graph tags are incomplete

- **Evidence:** missing: og:title, og:description, og:image
- **Suggestion:** Add og:title, og:description, and og:image for rich link previews.

#### ℹ️ Twitter Card metadata is missing

- **Suggestion:** Add <meta name="twitter:card"> for better previews on X/Twitter.

#### ℹ️ No robots.txt found

- **Suggestion:** Add a robots.txt to guide crawlers (even a permissive one is fine).

#### ℹ️ No sitemap found

- **Suggestion:** Publish a sitemap.xml (or declare one with a Sitemap: line in robots.txt).

### Analytics

#### ❌ Repeated GA4 setup for one measurement ID

The same GA4 measurement ID appears in multiple loaders or config calls. Verify execution in Tag Assistant.

- **Evidence:** G-STUDIO01 (loaders 2×, config calls 1×)
- **Suggestion:** Check theme and GTM ownership. Keep one setup and trace a test order in GA4 DebugView.

### E-Commerce

#### ⚠️ Offer lacks a three-letter currency code

- **Suggestion:** Set priceCurrency on the offer and compare it with the currency shown at checkout.
