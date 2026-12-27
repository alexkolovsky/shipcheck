/* global console */
import { strict as assert } from 'node:assert';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderHtml, resolveConfig, runShipCheck } from '../dist/index.js';

const fixture = 'examples/store.html';
const source = await readFile(fixture, 'utf8');
const loader = '<script src="https://www.googletagmanager.com/gtag/js?id=G-STUDIO01"></script>';
const price = '"price": 24,';
const field = '"priceCurrency": "USD",';
assert.equal(source.split(loader).length, 3);
assert.equal(source.split(price).length, 2);

const duplicate = 'analytics.ga4.duplicate';
const missing = 'ecommerce.price_currency.missing';
const infoIds = [
  'seo.canonical.missing',
  'seo.open_graph.incomplete',
  'seo.twitter_card.missing',
  'seo.robots_txt.missing',
  'seo.sitemap.missing',
];
// Expectations guard the fixture. The page always renders actual library output.
const cases = [
  ['before', false, false, 81, 14],
  ['loader', true, false, 91, 15],
  ['currency', false, true, 85, 14],
  ['both', true, true, 95, 15],
];
const escape = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

function renderState(name, report) {
  const {
    score,
    summary: { errors, warnings, info, passes },
  } = report;
  const fixes = report.issues.filter((i) => i.severity !== 'info');
  const status = [
    `Score ${score} out of 100`,
    `${errors} error${errors === 1 ? '' : 's'}`,
    `${warnings} warning${warnings === 1 ? '' : 's'}`,
    `${info} informational findings`,
  ].join(', ');
  const file = `reports/${name}.html`;
  return `<template id="${name}" data-announcement="${status}" data-report="${file}" data-score="${score}">
 <div class="counts">
 <div><strong>${errors}</strong>Error${errors === 1 ? '' : 's'}</div>
 <div><strong>${warnings}</strong>Warning${warnings === 1 ? '' : 's'}</div>
 <div><strong>${info}</strong>Info</div>
 <div><strong>${passes}</strong>Passed</div>
 </div>
 <div class="findings">${
   fixes
     .map(
       (
         i,
       ) => `<div class="finding"><small>${escape(i.severity)} / ${escape(i.category)}</small><strong>${escape(i.title)}</strong>
 ${i.evidence ? `<code>${escape(i.evidence)}</code>` : ''}</div>`,
     )
     .join('') ||
   `<div class="finding clear"><small>Both fixes applied</small><strong>No errors or warnings in this scan.</strong><p>Review the ${info} remaining notes before launch.</p></div>`
 }
 <details><summary>${info} informational findings</summary><ul>${report.issues
   .filter((i) => i.severity === 'info')
   .map((i) => `<li>${escape(i.title)}</li>`)
   .join('')}</ul></details></div>
 </template>`;
}

const output = '.site/shipcheck';
const tmp = await mkdtemp(join(tmpdir(), 'shipcheck-sample-'));
try {
  const path = join(tmp, 'store.html');
  const states = [];
  await rm(output, { recursive: true, force: true });
  await mkdir(join(output, 'reports'), { recursive: true });
  for (const [name, remove, add, expectedScore, passes] of cases) {
    // Remove the second declaration only, leaving the config call intact.
    const last = source.lastIndexOf(loader);
    let markup = remove ? source.slice(0, last) + source.slice(last + loader.length) : source;
    if (add) markup = markup.replace(price, price + ' ' + field);
    assert.equal(markup.split(loader).length, remove ? 2 : 3);
    assert.equal(markup.split("gtag('config', 'G-STUDIO01')").length, 2);
    await writeFile(path, markup);
    const report = await runShipCheck(path, { config: resolveConfig({ ecommerce: true }) });
    assert.equal(report.score, expectedScore);
    assert.deepEqual(report.summary, {
      errors: remove ? 0 : 1,
      warnings: add ? 0 : 1,
      info: 5,
      passes,
    });
    assert.deepEqual(
      report.issues.map((i) => i.id).sort(),
      [...infoIds, ...(remove ? [] : [duplicate]), ...(add ? [] : [missing])].sort(),
    );
    report.target = report.finalUrl = fixture;
    for (const issue of report.issues) issue.url = fixture;
    const html = renderHtml(report);
    assert(!html.includes(tmp) && !html.includes('file:') && !html.includes(loader));
    await writeFile(join(output, 'reports', name + '.html'), html);
    states.push(renderState(name, report));
    console.log(name, report.score, report.summary);
  }
  const page = (await readFile('demo/index.html', 'utf8'))
    .replace('<!-- states -->', () => states.join('\n'))
    .replace('<!-- loader -->', () => escape(loader))
    .replace('<!-- field -->', () => escape(field));
  await writeFile(join(output, 'index.html'), page);
  for (const asset of ['demo.css', 'demo.js']) await copyFile('demo/' + asset, join(output, asset));
} finally {
  await rm(tmp, { recursive: true, force: true });
}
