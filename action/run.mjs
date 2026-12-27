import { lstatSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { appendFile, copyFile, mkdtemp, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';

const env = process.env;
class InputError extends Error {}

function options() {
  const {
    SHIPCHECK_ECOMMERCE: ecommerce,
    SHIPCHECK_FAIL_ON: severity,
    SHIPCHECK_MIN_SCORE: minimum,
  } = env;
  if (!['true', 'false'].includes(ecommerce))
    throw new InputError('Use true or false for ecommerce.');
  if (!['error', 'warning', 'none'].includes(severity))
    throw new InputError('Use error, warning or none for fail-on.');
  if (minimum !== '' && !/^(?:100|[1-9]?\d)$/.test(minimum))
    throw new InputError('Use an integer from 0 to 100 for min-score.');
  return {
    ecommerce: ecommerce === 'true',
    severity,
    minimum: minimum === '' ? null : Number(minimum),
  };
}

function inside(root, path) {
  const rel = relative(root, path);
  if (isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep))
    throw new InputError('Keep the target and its files inside the workspace.');
}

async function localTarget(input) {
  const workspace = resolve(env.GITHUB_WORKSPACE);
  const root = await realpath(workspace);
  const path = resolve(workspace, input);
  inside(workspace, path);
  inside(root, await realpath(path));
  const html = (await stat(path)).isDirectory() ? join(path, 'index.html') : path;
  // The local scanner also reads robots.txt and checks for a sitemap beside the entry.
  for (const file of [
    html,
    join(dirname(html), 'robots.txt'),
    join(dirname(html), 'sitemap.xml'),
  ]) {
    const entry = lstatSync(file, { throwIfNoEntry: false });
    if (!entry && file !== html) continue;
    inside(root, await realpath(file));
    if (!(await stat(file)).isFile()) throw new InputError('Expected a regular file.');
  }
  return html;
}

async function target(value) {
  if (
    !value ||
    value !== value.trim() ||
    value.startsWith('-') ||
    value.startsWith('//') ||
    [...value].some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127 || c === '\\')
  )
    throw new InputError('Provide a workspace path or trusted HTTP(S) URL.');
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    if (!/^https?:\/\/[^/?#@]/i.test(value) || /\s/.test(value) || !URL.canParse(value))
      throw new InputError('Use a valid, explicit HTTP(S) URL.');
    const url = new URL(value);
    if (url.username || url.password) throw new InputError('Remove credentials from the URL.');
    return url.href;
  }
  return localTarget(value);
}

async function scan(input, ecommerce) {
  const runtime = await mkdtemp(join(await realpath(env.RUNNER_TEMP), 'shipcheck-runtime-'));
  try {
    for (const file of ['package.json', 'package-lock.json', 'inspect.mjs'])
      await copyFile(new URL(file, import.meta.url), join(runtime, file));
    execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], {
      cwd: runtime,
      stdio: 'pipe',
      timeout: 120000,
    });
    // Bound filesystem access for asset lookups as well as the entry file.
    const output = execFileSync(
      process.execPath,
      [
        '--permission',
        '--allow-fs-read=' + env.GITHUB_WORKSPACE,
        '--allow-fs-read=' + runtime,
        join(runtime, 'inspect.mjs'),
      ],
      {
        cwd: runtime,
        env: {
          GITHUB_WORKSPACE: env.GITHUB_WORKSPACE,
          SHIPCHECK_SCAN: JSON.stringify({ input, ecommerce }),
        },
        encoding: 'utf8',
        stdio: 'pipe',
        maxBuffer: 16 * 1024 * 1024,
        timeout: 60000,
      },
    );
    return JSON.parse(output);
  } finally {
    await rm(runtime, { recursive: true, force: true });
  }
}

let stage = 'Read a regular HTML file or a directory with index.html inside the workspace.';
try {
  const { ecommerce, severity, minimum } = options();
  const input = await target(env.SHIPCHECK_TARGET);
  stage = 'Scan failed. Check Node, npm registry access and target availability.';
  const { score, errors, warnings, html } = await scan(input, ecommerce);
  const reasons = [];
  if (severity !== 'none' && errors) reasons.push('error threshold reached');
  if (severity === 'warning' && warnings) reasons.push('warning threshold reached');
  if (minimum !== null && score < minimum) reasons.push(`score below ${minimum}`);
  stage = 'Could not save the report or write GitHub step files.';
  const dir = await mkdtemp(join(env.RUNNER_TEMP, 'shipcheck-report-'));
  const file = join(dir, 'launch.html');
  await writeFile(file, html, { flag: 'wx' });
  // Only numbers and validated policy values belong in the job log and summary.
  const result = `Score ${score}/100 · Errors ${errors} · Warnings ${warnings}`;
  const gate = reasons.length ? 'Failed — ' + reasons.join(', ') : 'Passed';
  process.stdout.write(`${result} · ${gate}\n`);
  await appendFile(
    env.GITHUB_STEP_SUMMARY,
    `### ShipCheck\n\n${result}\n\n**${gate}** (fail-on ${severity}, minimum ${minimum ?? 'off'})\n\n`,
  );
  await appendFile(
    env.GITHUB_OUTPUT,
    `score=${score}\nerrors=${errors}\nwarnings=${warnings}\nreport-path=${file}\nfailed=${reasons.length > 0}\n`,
  );
} catch (error) {
  // npm and fetch errors can include private targets, paths or response text.
  process.stderr.write(
    '::error::ShipCheck — ' + (error instanceof InputError ? error.message : stage) + '\n',
  );
  process.exitCode = 1;
}
