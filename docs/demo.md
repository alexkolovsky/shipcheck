# Would you ship this product page?

From a ShipCheck checkout with Node.js 22, run

```sh
npm ci
npm run demo:preview
```

Open [the local sample](http://127.0.0.1:4173/shipcheck/). Try removing the second loader first, then adding USD to the offer. Reset and try the opposite order. Use Tab and Space to operate the checkboxes. Each change selects a real scan of the [sample product](../examples/store.html).

[![The sample starts with an analytics error and a currency warning](before.png)](before.png)

The loader fix keeps the config call. The second fix adds `priceCurrency` to the offer with price 24. Both fixes leave five informational findings. Open **View full report** to filter and print them, or **Download HTML** to inspect the current scan offline. Check a test order in GA4 DebugView separately. Static markup cannot tell you how many purchases GA4 received.

[![Both fixes applied. Score 95 with five informational findings remaining](after.png)](after.png)

## Rebuild and verify

`npm run demo:build` builds the library, scans temporary fixture variants and writes only the page, CSS, JavaScript and four standalone reports to `.site/shipcheck/`. The browser runs no store scripts and sends no scan requests.

```sh
npm install --no-save playwright@1.62.1
npx playwright install chromium
npm run demo:test
```

The test serves the Pages subpath on a loopback port. It checks rule IDs, counts, keyboard controls, copy fallback, offline HTML, print styles and network isolation. Set `DEMO_CAPTURES` to an existing directory to save desktop and mobile screenshots. Review them before replacing documentation images.

The [workflow](../.github/workflows/demo.yml) tests pull requests. For deployment, choose GitHub Actions as the Pages source and restrict the github-pages environment to main. Only a main build can upload and deploy the sample. See [GitHub's Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
