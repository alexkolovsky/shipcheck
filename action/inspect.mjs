import { relative } from 'node:path';
import process from 'node:process';
import { resolveConfig, runShipCheck, renderHtml } from 'shipcheckit';

// This module runs from the temporary installation, with read access to the
// workspace and that installation. Only the parent writes reports and outputs.
const { input, ecommerce } = JSON.parse(process.env.SHIPCHECK_SCAN);
const config = resolveConfig({ ecommerce, rendered: false });
const report = await runShipCheck(input, { config, probeAssets: false });
if (!/^https?:\/\//i.test(input)) {
  const label = relative(process.env.GITHUB_WORKSPACE, input);
  report.target = report.finalUrl = label;
  for (const issue of report.issues) issue.url = label;
}
process.stdout.write(
  JSON.stringify({ score: report.score, ...report.summary, html: renderHtml(report) }),
);
