/* global console, process, URL */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';

export const reports = ['before', 'loader', 'currency', 'both'];
export const assets = [
  'index.html',
  'demo.js',
  'demo.css',
  ...reports.map((name) => 'reports/' + name + '.html'),
];
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
export async function serve(port = 0) {
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/shipcheck/' ? 'index.html' : path.slice('/shipcheck/'.length);
    if (!path.startsWith('/shipcheck/') || !assets.includes(file)) return res.writeHead(404).end();
    try {
      const body = await readFile('.site/shipcheck/' + file);
      res.writeHead(200, { 'Content-Type': types[extname(file)] + '; charset=utf-8' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) =>
    server.once('error', reject).listen(port, '127.0.0.1', resolve),
  );
  return { server, url: 'http://127.0.0.1:' + server.address().port + '/shipcheck/' };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await serve(4173);
  console.log('Open', url);
}
