/* global document, window, navigator, innerWidth, getComputedStyle, Event, process */
import assert from 'node:assert/strict';
import { readFile, readdir, lstat, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { assets, serve } from './serve.mjs';

const dir = '.site/shipcheck';
const files = await readdir(dir, { recursive: true });
assert.deepEqual(files.sort(), [...assets, 'reports'].sort());
for (const file of files) {
  const path = join(dir, file);
  assert(!(await lstat(path)).isSymbolicLink());
  if (file === 'reports') continue;
  const content = await readFile(path, 'utf8');
  assert.doesNotMatch(
    content,
    /file:\/\/|\/(Users|private|home|tmp|var)\/|[A-Z]:\\|gh[pousr]_|github_pat_|npm_[A-Za-z0-9]{20}|BEGIN .*PRIVATE KEY|<script[^>]+googletagmanager/i,
  );
}
const downloads = await mkdtemp(join(tmpdir(), 'shipcheck-downloads-'));
const browser = await chromium.launch();
const { server, url } = await serve();
const command = 'npx shipcheckit@0.6.0 ./dist --ecommerce --report html --output launch.html';
try {
  for (const width of [320, 390, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 960 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const errors = [];
    await context.route('**/*', (route) => {
      const href = route.request().url();
      if (href.startsWith(url) || href.startsWith('file:')) return route.continue();
      errors.push(href);
      return route.abort();
    });
    context.on('page', (p) => p.on('pageerror', (error) => errors.push(error.message)));
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    await page.goto(url);
    assert.equal(await page.locator('script').count(), 1);
    assert.equal(await page.locator('script').getAttribute('src'), './demo.js');
    assert.equal(await page.innerText('#command'), command);
    const overflow = async (p) =>
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `Overflow at ${width}`,
      );
    const visibleFocus = async (selector) =>
      assert(
        await page
          .locator(selector)
          .evaluate(
            (el) => document.activeElement === el && getComputedStyle(el).outlineStyle !== 'none',
          ),
      );
    const check = async (name, score, errors, warnings) => {
      await overflow(page);
      assert.equal(await page.innerText('#score'), String(score));
      assert.match(
        await page.textContent('#status'),
        new RegExp(
          `Score ${score} out of 100, ${errors} error.*${warnings} warning.*5 informational`,
        ),
      );
      assert.equal(
        await page.textContent('#currency-line'),
        warnings ? 'priceCurrency missing' : '"priceCurrency": "USD",',
      );
      assert.equal(
        await page
          .locator('#script-line')
          .evaluate((el) => getComputedStyle(el).textDecorationLine),
        errors ? 'none' : 'line-through',
      );
      assert.equal(await page.locator('#star').isVisible(), name === 'both');
      assert.equal(await page.locator('#results li').count(), 5);
      assert.equal(await page.locator('#view').getAttribute('href'), `reports/${name}.html`);
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.click('#download'),
      ]);
      assert.equal(download.suggestedFilename(), `shipcheck-${name}.html`);
      const file = join(downloads, download.suggestedFilename());
      await download.saveAs(file);
      assert.deepEqual(await readFile(file), await readFile(join(dir, 'reports', name + '.html')));
      const offline = await browser.newContext({ offline: true, viewport: { width, height: 960 } });
      const report = await offline.newPage();
      report.on('request', (r) => {
        if (!r.url().startsWith('file:')) throw new Error('External report dependency');
      });
      report.on('pageerror', (error) => {
        throw error;
      });
      await report.goto(pathToFileURL(file).href);
      await overflow(report);
      assert.equal(await report.textContent('aside strong'), String(score));
      assert.equal(await report.locator('details.error').count(), errors);
      assert.equal(await report.locator('details.warning').count(), warnings);
      assert.equal(await report.locator('details.info').count(), 5);
      await report.selectOption('select', 'analytics');
      assert.equal(await report.locator('details:visible').count(), 1);
      assert.equal(
        await report.locator('details:visible').getAttribute('data-category'),
        'analytics',
      );
      await report.selectOption('select', '');
      await report.evaluate(() => {
        window.print = () => window.dispatchEvent(new Event('beforeprint'));
      });
      await report.click('header button');
      await report.emulateMedia({ media: 'print' });
      assert(await report.locator('header button').isHidden());
      assert(await report.locator('select').isHidden());
      assert.equal(await report.locator('details:not([open])').count(), 0);
      await report.evaluate(() => window.dispatchEvent(new Event('afterprint')));
      assert((await report.locator('details:not([open])').count()) > 0);
      await offline.close();
    };
    await check('before', 81, 1, 1);
    if (process.env.DEMO_CAPTURES)
      await page.screenshot({
        path: join(process.env.DEMO_CAPTURES, `before-${width}.png`),
        fullPage: true,
      });
    await page.locator('#reset').focus();
    await page.keyboard.press('Tab');
    await visibleFocus('#ga');
    await page.keyboard.press('Space');
    await check('loader', 91, 0, 1);
    await page.locator('#ga').focus();
    await page.keyboard.press('Tab');
    await visibleFocus('#usd');
    await page.keyboard.press('Space');
    await check('both', 95, 0, 0);
    if (process.env.DEMO_CAPTURES)
      await page.screenshot({
        path: join(process.env.DEMO_CAPTURES, `after-${width}.png`),
        fullPage: true,
      });
    await page.click('#ga');
    await check('currency', 85, 1, 0);
    await page.click('#reset');
    assert.equal(await page.innerText('#score'), '81');
    await page.click('#usd');
    assert.equal(await page.innerText('#score'), '85');
    await page.click('#ga');
    assert.equal(await page.innerText('#score'), '95');
    await page.click('#usd');
    assert.equal(await page.innerText('#score'), '91');
    await page.click('#reset');
    const [full] = await Promise.all([page.waitForEvent('popup'), page.click('#view')]);
    await full.waitForLoadState();
    assert.equal(await full.innerText('aside strong'), '81');
    await full.close();
    await page.click('#copy');
    await page.waitForFunction(() =>
      document.querySelector('#feedback').textContent.includes('copied'),
    );
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), command);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await page.click('#copy');
    assert.equal(await page.evaluate(() => window.getSelection().toString()), command);
    assert.deepEqual(errors, []);
    await context.close();
    process.stdout.write(`Passed ${width}px\n`);
  }
} finally {
  server.close();
  await browser.close();
  await rm(downloads, { recursive: true, force: true });
}
