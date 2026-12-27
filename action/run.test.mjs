import { original, warning, fixed } from './fixtures.mjs';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { after, test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const root = await mkdtemp(join(tmpdir(), 'shipcheck consumer '));
const workspace = join(root, 'site project');
const temp = join(root, 'runner temp');
after(() => rm(root, { recursive: true, force: true }));
await mkdir(temp);
for (const [name, html] of Object.entries({
  'my build': original,
  warning,
  fixed,
  escape: fixed,
  asset: fixed.replace('</body>', '<img src="../../private.html"></body>'),
})) {
  await mkdir(join(workspace, name), { recursive: true });
  await writeFile(join(workspace, name, 'index.html'), html);
}
await writeFile(join(root, 'private.html'), original);
await symlink(join(root, 'private.html'), join(workspace, 'linked.html'));
await symlink(join(root, 'private.html'), join(workspace, 'escape', 'robots.txt'));
await mkdir(join(workspace, 'redirect'));
await symlink(join(root, 'private.html'), join(workspace, 'redirect', 'index.html'));

async function invoke(
  { target = 'my build', severity = 'error', minimum = '', ecommerce = 'true' } = {},
  invalid = false,
) {
  const files = await mkdtemp(join(root, 'step-'));
  const output = join(files, 'output'),
    summary = join(files, 'summary');
  await writeFile(output, '');
  await writeFile(summary, '');
  const before = await readdir(temp);
  const result = await exec(
    process.execPath,
    [fileURLToPath(new URL('./run.mjs', import.meta.url))],
    {
      cwd: workspace,
      env: {
        ...process.env,
        GITHUB_WORKSPACE: workspace,
        RUNNER_TEMP: temp,
        GITHUB_OUTPUT: output,
        GITHUB_STEP_SUMMARY: summary,
        SHIPCHECK_TARGET: target,
        SHIPCHECK_ECOMMERCE: ecommerce,
        SHIPCHECK_FAIL_ON: severity,
        SHIPCHECK_MIN_SCORE: minimum,
      },
    },
  ).catch((e) => e);
  const data = await readFile(output, 'utf8'),
    note = await readFile(summary, 'utf8');
  assert.doesNotMatch(
    note + result.stdout + result.stderr,
    /private|127\.0\.0\.1|secret|STUDIO|my build|<script/i,
  );
  if (invalid) {
    assert.equal(result.code, 1);
    assert.match(result.stderr, /::error::ShipCheck/);
    assert.equal(data + note, '');
    assert.deepEqual(await readdir(temp), before);
    return;
  }
  assert.equal(result.code, undefined, result.stderr);
  const values = Object.fromEntries(
    data
      .trim()
      .split('\n')
      .map((line) => line.split(/=(.*)/s).slice(0, 2)),
  );
  const path = values['report-path'];
  assert(path.startsWith(join(temp, 'shipcheck-report-')));
  assert.equal((await readdir(temp)).length, before.length + 1);
  const html = await readFile(path, 'utf8');
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /window.print/);
  assert(!html.includes(workspace));
  assert(
    note.includes(
      `Score ${values.score}/100 · Errors ${values.errors} · Warnings ${values.warnings}`,
    ),
  );
  assert(note.includes(values.failed === 'true' ? 'Failed' : 'Passed'));
  assert(!(await readdir(workspace)).includes('node_modules'));
  return [values.score, values.errors, values.warnings, values.failed];
}

test('both fixes meet the default gate and exact score threshold', async () => {
  assert.deepEqual(await invoke({ target: 'fixed/index.html', minimum: '95' }), [
    '95',
    '0',
    '0',
    'false',
  ]);
});
test('a gated build with spaces still produces the report and summary', async () => {
  assert.deepEqual(await invoke(), ['81', '1', '1', 'true']);
});
test('product checks stay off when ecommerce is false', async () => {
  const [, errors, warnings, failed] = await invoke({ target: 'warning', ecommerce: 'false' });
  assert.deepEqual([errors, warnings, failed], ['0', '0', 'false']);
});
test('warning-only scan passes error and fails warning', async () => {
  assert.deepEqual(await invoke({ target: 'warning' }), ['91', '0', '1', 'false']);
  assert.deepEqual(await invoke({ target: 'warning', severity: 'warning' }), [
    '91',
    '0',
    '1',
    'true',
  ]);
});
test('none disables severity alone', async () => {
  assert.deepEqual(await invoke({ severity: 'none', minimum: '0' }), ['81', '1', '1', 'false']);
  assert.deepEqual(await invoke({ severity: 'none', minimum: '100' }), ['81', '1', '1', 'true']);
});
test('malformed inputs and workspace escapes cannot return an old report', async () => {
  for (const target of [
    '',
    ' ',
    '--version',
    '../private.html',
    'linked.html',
    'redirect',
    'asset',
    'escape',
    './missing',
    'my build\nfoo=bar',
    '//example.org',
    'file:///etc',
    'http:///bad',
    'http://',
    'https://u:secret@example.org',
    'ftp://invalid',
    '$(touch unexpected)',
  ]) {
    await invoke({ target }, true);
  }
  for (const minimum of ['101', '-1', '9.5', '1x', ' 2', '1e1']) await invoke({ minimum }, true);
  await invoke({ severity: 'off' }, true);
  await invoke({ ecommerce: 'yes' }, true);
  assert(!(await readdir(workspace)).includes('unexpected'));
});
test('one trusted HTTP scan, no asset probe, no URL in summary and no output on network failure', async () => {
  const requests = [];
  const server = createServer((req, res) => {
    requests.push(req.url);
    if (req.url === '/private?secret')
      res.end(original.replace('</body>', '<img src="/asset.png"></body>'));
    else res.writeHead(404).end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const target = 'http://127.0.0.1:' + server.address().port + '/private?secret';
  try {
    await invoke({ target, severity: 'none' });
    assert.deepEqual(requests.sort(), ['/private?secret', '/robots.txt', '/sitemap.xml']);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  await invoke({ target, severity: 'none' }, true);
});
