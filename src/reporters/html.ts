import type { CheckResult } from '../types/issue.js';
import type { ShipCheckReport } from '../types/report.js';
import { CATEGORY_LABELS, CATEGORY_ORDER } from './_shared.js';
import { styles } from './styles.js';

function escape(value: string | number) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const priorities = ['error', 'warning', 'info', 'pass'];
function row(result: CheckResult, open: boolean) {
  const { id, status, category, title, description, evidence, selector, suggestion } = result;
  return `<details data-category="${escape(category)}" class="${escape(status)}"${open ? ' open' : ''}>
 <summary><b>${escape(status)}</b><strong>${escape(title)}</strong><small>${escape(CATEGORY_LABELS[category])}</small></summary>
 <section>
 ${description ? `<p>${escape(description)}</p>` : ''}
 ${evidence ? `<code>${escape(evidence)}</code>` : ''}
 ${selector ? `<code>Selector · ${escape(selector)}</code>` : ''}
 ${suggestion ? `<p><em>Next step</em> ${escape(suggestion)}</p>` : ''}
 <small>${escape(id)}</small>
 </section></details>`;
}

const controls = `
const select = document.querySelector('select');
const rows = Array.from(document.querySelectorAll('details'));
select.onchange = () => {
  for (const row of rows) row.hidden = !!select.value && row.dataset.category !== select.value;
  document.querySelector('output').textContent = rows.filter(row=>!row.hidden).length;
};
document.querySelector('button').onclick = () => window.print();
let closed = [];
window.onbeforeprint=()=>{closed=rows.filter(row=>!row.open);rows.forEach(row=>row.open=true)};
window.onafterprint=()=>closed.forEach(row=>row.open=false);
`;

/** Standalone document. All scan data is escaped text and never interpolated into script or CSS. */
export function renderHtml(report: ShipCheckReport): string {
  const { target, finalUrl, score, summary, rendered } = report;
  const results = [...report.results].sort(
    (a, b) => priorities.indexOf(a.status) - priorities.indexOf(b.status),
  );
  const categories = CATEGORY_ORDER.filter((c) => results.some((result) => result.category === c));
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ShipCheck · ${escape(target)}</title><style>${styles}</style></head>
<body><main>
<header><div><i aria-hidden="true"></i>ShipCheck</div><small>Pre-launch inspection</small><button>Print / PDF ↗</button></header>
<article><div><small>01 / ${rendered ? 'Rendered DOM' : 'Static HTML'}</small>
<h1>Launch report<span>.</span></h1>
<div class="target">${escape(target)}${target === finalUrl || String(finalUrl).startsWith('file:') ? '' : `<br>↳ ${escape(finalUrl)}`}</div>
</div><aside>
<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle cx="60" cy="60" r="54" pathLength="100" stroke-dasharray="${escape(score)} 100"/></svg>
<strong>${escape(score)}</strong><small>of 100</small></aside></article>
<div class="metrics">${Object.entries({
    Errors: summary.errors,
    Warnings: summary.warnings,
    Info: summary.info,
    Passed: summary.passes,
  })
    .map(([name, value]) => `<div><strong>${escape(value)}</strong> ${name}</div>`)
    .join('')}</div>
<nav><h2>Checks <output>${results.length}</output></h2><select aria-label="Filter by category"><option value="">All categories</option>${categories.map((category) => `<option value="${category}">${CATEGORY_LABELS[category]}</option>`).join('')}</select></nav>
${results.map((item, i) => row(item, i === 0 && item.status !== 'pass')).join('') || '<p>No applicable checks.</p>'}
<footer>Errors −10 · Warnings −4 · Scored info −1<br>Tag checks inspect markup. Verify event delivery separately with a test order.</footer>
</main><script>${controls}</script></body></html>`;
}
