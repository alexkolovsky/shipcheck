> Local fixture `tests/fixtures/site`. The checkout directory is shown as `/project`.

# ShipCheck Report

**Target:** /project/tests/fixtures/site/index.html\
**Final URL:** file:///project/tests/fixtures/site/index.html\
**Score:** 65/100

## Summary

| Severity | Count |
| -------- | ----: |
| Errors   |     1 |
| Warnings |     5 |
| Info     |     5 |
| Passed   |     3 |

## Issues

### SEO

#### ❌ Missing <title>

The page has no title, which search engines and browser tabs rely on.

- **Suggestion:** Add a unique, descriptive <title> to the document <head>.

#### ⚠️ Meta description is missing

Search engines may generate a snippet themselves without one.

- **Suggestion:** Add a concise meta description of about 50–160 characters.

#### ⚠️ No H1 heading found

- **Suggestion:** Add a single, descriptive <h1> that summarizes the page.

#### ℹ️ No canonical link found

- **Suggestion:** Add <link rel="canonical"> to avoid duplicate-content ambiguity.

#### ℹ️ Open Graph tags are incomplete

- **Evidence:** missing: og:title, og:description, og:image
- **Suggestion:** Add og:title, og:description, and og:image for rich link previews.

#### ℹ️ Twitter Card metadata is missing

- **Suggestion:** Add <meta name="twitter:card"> for better previews on X/Twitter.

#### ℹ️ No sitemap found

- **Suggestion:** Publish a sitemap.xml (or declare one with a Sitemap: line in robots.txt).

### Accessibility

#### ⚠️ Missing lang attribute on <html>

Screen readers use the document language to choose pronunciation rules.

- **Suggestion:** Add a lang attribute, e.g. <html lang="en">.

#### ⚠️ 1 image(s) missing alt text

- **Evidence:** photo.png
- **Suggestion:** Add descriptive alt text, or alt="" for purely decorative images.

#### ⚠️ 1 button(s) have no accessible text

- **Evidence:** <button>
- **Suggestion:** Give each button visible text or an aria-label.

### Performance

#### ℹ️ 1 image(s) missing width/height

- **Evidence:** /project/tests/fixtures/site/ph…
- **Suggestion:** Set width and height attributes to reserve space and reduce layout shift.
