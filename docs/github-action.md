# Review a build on a pull request

Scan a trusted build directory with a single invocation. The Action writes the HTML report, step outputs and job summary **before** applying the quality gate. A failed gate can still give the reviewer a downloadable report.

## Run the local Action

This example runs **inside the ShipCheck checkout**. The unmodified sample should fail on its duplicate GA4 setup. Open the workflow run, download `launch-review`, extract `launch.html` and open it offline.

```yaml
name: Launch review
on: pull_request
permissions:
  contents: read

jobs:
  launch:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v6
        with:
          persist-credentials: false
      - uses: actions/setup-node@v6
        with:
          node-version: 22
      - uses: ./
        id: review
        with:
          target: examples/store.html
          ecommerce: 'true'
          fail-on: error
          min-score: '80'
      - uses: actions/upload-artifact@v4
        if: always() && steps.review.outputs.report-path != ''
        with:
          name: launch-review
          path: ${{ steps.review.outputs.report-path }}
          if-no-files-found: error
          retention-days: 7
```

For a different repository, run your trusted build first, set `target: ./dist` and replace `uses: ./` with `uses: alexkolovsky/shipcheck@<reviewed-full-commit-SHA>`. This is a **placeholder** until you choose a reviewed commit containing action.yml. No ShipCheck build or installation in your project is needed.

## Policy and outputs

| Input       | Default  | Meaning                                                                                             |
| ----------- | -------- | --------------------------------------------------------------------------------------------------- |
| `target`    | Required | Workspace file, directory containing index.html, or explicitly trusted HTTP(S) URL                  |
| `ecommerce` | `false`  | Set to `'true'` for product and storefront checks                                                   |
| `fail-on`   | `error`  | `error` fails on errors. `warning` also fails on warnings. `none` disables only this severity gate. |
| `min-score` | Off      | Integer from 0 to 100 inclusive. A score equal to the minimum passes.                               |

A score of 81 with one error fails by default. With `fail-on: none` and `min-score: '82'` it still fails. With only the currency warning left, the sample scores 91 and passes the default gate. The CLI has a different default and gates only when asked.

Read `steps.review.outputs.score`, `errors` and `warnings` as decimal strings. Use `fromJSON` for numeric comparisons when an output exists. Each `report-path` points to a fresh absolute path in runner temp. Invalid input, installation errors and scan exceptions fail the step without a report output, even with `none`. A completed HTTP response such as a 404 is subject to the scanner's usual rules.

## Runtime and trust

- Use GitHub-hosted Ubuntu with Bash, Node.js 22.13+ and npm. Each invocation copies the [locked runtime](../action/package-lock.json) to runner temp, runs `npm ci --ignore-scripts --no-audit --no-fund` and loads `shipcheckit@0.6.0` from there. Registry access or a populated npm cache is required. The Action ignores project ShipCheck config and uses static analysis. It does not run page scripts.
- Use trusted builds. The entry, index and adjacent robots and sitemap files must resolve inside the workspace. Keep referenced assets there too. The scan runs in a separate Node process with read permission for the workspace and the temporary installation. A relative asset escaping those paths can fail the scan. Avoid symlinked assets and keep the checkout stable during a scan. Path validation is not a sandbox for hostile files.
- Use only fixed URLs under your control, including redirects. A URL scan fetches the page and checks robots and sitemap availability. Asset probes are disabled. Never feed targets from PR text, use secret URLs or grant write permissions. Run unprivileged workflows without secrets.
- Only counts and gate results go into the summary. Workflow inputs may appear in GitHub logs. Reports can include URLs, paths and markup evidence. Anyone with artifact access may see them. Review before upload and keep retention short.

## Verify changes

Run `node --test action/run.test.mjs` from this checkout. It creates a separate temporary project and a loopback HTTP fixture. The [self-test](../.github/workflows/action-test.yml) also calls `uses: ./` twice with no root install, expects the original gate to fail, uploads that report and checks the fixed scan. The expected failure uses `continue-on-error` only in the test. See [GitHub's composite Action guide](https://docs.github.com/en/actions/sharing-automations/creating-actions/creating-a-composite-action).

## Existing CLI workflows

For a trusted staging URL or local build, these are independent examples for a Node job. Swap the example URL for a staging site you control.

```yaml
- run: npx --yes shipcheckit@0.6.0 https://staging.example.com --fail-on error
```

```yaml
- run: npm ci
- run: npm run build
- run: npx --yes shipcheckit@0.6.0 ./dist --fail-on warning
```

For Markdown, change the format and filename together. Keep the upload step after the scan.

```yaml
- run: npx --yes shipcheckit@0.6.0 ./dist --report html --output launch.html --fail-on error
- uses: actions/upload-artifact@v4
  if: always() && hashFiles('launch.html') != ''
  with:
    name: launch-review
    path: launch.html
```

```yaml
- run: npx --yes shipcheckit@0.6.0 ./dist --report markdown --output review.md
- uses: actions/upload-artifact@v4
  with:
    name: shipcheck-report
    path: review.md
```
