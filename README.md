# ShipCheck

[![CI](https://github.com/alexkolovsky/shipcheck/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/alexkolovsky/shipcheck/actions/workflows/ci.yml) [![npm](https://img.shields.io/npm/v/shipcheckit)](https://www.npmjs.com/package/shipcheckit) [![MIT](https://img.shields.io/badge/license-MIT-103e32)](LICENSE)

**Two GA4 loaders. One config call.** ShipCheck finds duplicate tags, missing offer currency and other launch mistakes in a local build or URL. Open the HTML report to see the evidence and what to fix. Verify actual event delivery with a test order.

With Node.js 20+ and an index.html in `./dist`, run

```sh
npx shipcheckit@0.6.0 ./dist --ecommerce --report html --output launch.html
```

[Try both fixes in the interactive sample](docs/demo.md) · [See the scan after both fixes](docs/after.png) · [Open the original HTML report screenshot](docs/report.png)

[![Sample store with two GA4 loaders, one config call and a missing offer currency. Score 81 out of 100.](docs/before.png)](docs/demo.md)

For a public site, try `npx shipcheckit https://example.com`. Use the npm package **`shipcheckit`**. It installs both `shipcheck` and `shipcheckit`. The npm package named `shipcheck` belongs to a different project.

[Mobile view](docs/mobile.png) · [Rule reference](docs/checks.md) · [Configuration](docs/configuration.md) · [CI examples](docs/github-action.md) · [Markdown sample](examples/ecommerce-report.md)

## Try the report

HTML reports are available from version 0.6.0.

```sh
npx shipcheckit@0.6.0 https://example.com --report html --output report.html
```

To reproduce the product example from a source checkout, run

```sh
npm ci
npm run build
node dist/cli.js examples/store.html --ecommerce --report html --output report.html
```

Open `report.html` offline. Filter by category, expand a check to see the selector or tag evidence, or print the filtered checks with details. The [original report screenshot](docs/report.png) uses the same [synthetic product](examples/store.html) served over local HTTP, so it also shows header checks.

Here is an excerpt from `node dist/cli.js examples/store.html --ecommerce` on disk.

```text
Analytics
❌ Repeated GA4 setup for one measurement ID — G-STUDIO01 (loaders 2×, config calls 1×)
     ↳ Check theme and GTM ownership. Keep one setup and trace a test order in GA4 DebugView.

E-Commerce
✅ Product JSON-LD schema found
✅ Product name is present — Field journal
✅ Product price is present
⚠️  Offer lacks a three-letter currency code
     ↳ Set priceCurrency on the offer and compare it with the currency shown at checkout.
✅ Product availability is declared
✅ Product image is present
✅ Add-to-cart control found
✅ Cart or checkout link found

14 passed · 1 error · 1 warning · 5 info
Score: 81/100
Next: Check theme and GTM ownership. Keep one setup and trace a test order in GA4 DebugView. (analytics.ga4.duplicate)
Tag markup only. Confirm event delivery with a test order.
```

## Check a storefront

```sh
npm install --save-dev shipcheckit
npx shipcheckit ./dist --fail-on error
npx shipcheckit ./dist/products/journal.html --ecommerce --json
npx shipcheckit https://example.com --report markdown --output review.md
```

With the CLI installed, use `shipcheck https://example.com --report html --output report.html`. Review URLs, local paths and evidence before sharing any report.

- **Before deployment** check one HTML file or a directory's `index.html`. Local scans stay offline. Use `--ecommerce` on a product detail page to inspect Product JSON-LD, name, price, currency, availability, images and cart controls.
- **On staging** check the HTTP response, HTTPS, security headers, metadata, crawl directives, accessible names, image sizes and script weight. `--no-probe-assets` skips asset sizing. Use `--timeout 15000`, `--user-agent` and `--verbose` to diagnose network differences.
- **After hydration** install `npm i -D playwright` alongside ShipCheck, run `npx playwright install chromium` and add `--rendered --wait-until load` to a URL scan. Only render trusted targets. This executes page scripts in Chromium.
- **At checkout** inspect repeated GA4 config calls, GTM loaders, Meta Pixel initializers and dataLayer resets. A repeated declaration is a reason to trace a test purchase. Consent, conditional code and external scripts can change which tags actually fire.

ShipCheck scans one page. `--max-pages` is reserved. Sizes are estimates and checks cannot establish accessibility compliance, security, or conversion counts.

## GitHub Actions

After installing `shipcheckit` as a dev dependency, commit the lockfile. In a Node 22 job after checkout, add

```yaml
- run: npm ci
- run: npm run build
- run: npx shipcheckit ./dist --fail-on error --min-score 80 --report markdown --output review.md
- uses: actions/upload-artifact@v4
  if: always()
  with:
    name: launch-review
    path: review.md
```

Exit **0** means the scan completed and met any configured gates. Exit **1** means a scan or usage failure, a score below `--min-score`, or a finding at or above `--fail-on warning|error`. Findings alone do not fail the default command.

The score starts at 100 and deducts 10 per error, 4 per warning and 1 per scored info, down to zero. The [checks table](docs/checks.md) marks exemptions. Use `--config` to supply a JSON file with project thresholds, ignored IDs or severity overrides.

## Use from Node

```js
import { resolveConfig, runShipCheck, renderHtml, renderJson } from 'shipcheckit';

const report = await runShipCheck('./dist', { config: resolveConfig({ ecommerce: true }) });
const html = renderHtml(report);
const json = renderJson(report);
```

`--json` and `--report json` emit `target`, `finalUrl`, `rendered`, `score`, `summary` and `issues`. The full API report also contains passing `results`.

## Which tool should I run?

| Question                                                      | Tool                                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Did the build ship two GA4 loaders or omit an offer currency? | ShipCheck on a file or URL                                                     |
| How does a page perform in a browser audit?                   | [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview)            |
| How can I automate dedicated accessibility tests?             | [axe-core](https://github.com/dequelabs/axe-core)                              |
| Which Google tags fired during my test session?               | [Tag Assistant](https://support.google.com/tagassistant/answer/10039345?hl=en) |

Already have test orders and event payloads? [Checkout Inspector](https://github.com/alexkolovsky/checkout-inspector) compares them locally.

## Contributing

Found a false positive? Include a minimal, redacted HTML fixture, the command and expected rule ID. See [CONTRIBUTING.md](CONTRIBUTING.md) for tests and the rule API. [MIT](LICENSE).

Built by [Alex Kolovskiy](https://kolovsky.dev/), a lead software engineer working on ecommerce and payments. [Discuss a checkout or tracking issue](https://kolovsky.dev/contact/?utm_source=github&utm_medium=referral&utm_campaign=shipcheck).
