import { parse, type AnyNode } from 'acorn';
import { simple } from 'acorn-walk';
import type { ShipCheckContext } from '../types/context.js';

function literal(node?: AnyNode): string {
  return node?.type === 'Literal' && typeof node.value === 'string' ? node.value : '';
}

function globalName(node: AnyNode): string {
  if (node.type === 'Identifier') return node.name;
  if (node.type === 'MemberExpression' && !node.computed) {
    const object = node.object;
    if (object.type === 'Identifier' && object.name === 'window')
      return node.property.type === 'Identifier' ? node.property.name : '';
  }
  return '';
}

const cache = new WeakMap<ShipCheckContext, ReturnType<typeof collect>>();
export function tracking(ctx: ShipCheckContext) {
  const signals = cache.get(ctx) ?? collect(ctx);
  cache.set(ctx, signals);
  return signals;
}

// Inspect literal calls only. Never evaluate page code in the scanner.
function collect({ document: $ }: ShipCheckContext) {
  const loaders: string[] = [],
    configs: string[] = [],
    containers: string[] = [],
    bootstraps: string[] = [],
    pixels: string[] = [],
    sources: string[] = [];
  let legacy = false,
    inlineDev = false,
    inits = 0;
  for (const el of $('script').toArray()) {
    const tag = $(el);
    const type = tag.attr('type')?.split(';')[0].trim().toLowerCase();
    if (
      tag.parents('template,noscript').length ||
      (type && !/^(module|(text|application)\/(java|ecma)script)$/.test(type))
    )
      continue;
    const src = tag.attr('src');
    if (src !== undefined) {
      sources.push(src);
      try {
        const url = new URL(src, 'https://local.invalid');
        if (!/^https?:$/.test(url.protocol)) continue;
        if (
          /^(www\.)?google-analytics\.com$/.test(url.hostname) &&
          /^\/(ga|analytics)\.js$/.test(url.pathname)
        )
          legacy = true;
        if (!/^(www\.)?googletagmanager\.com$/.test(url.hostname)) continue;
        const id = url.searchParams.get('id') ?? '';
        if (url.pathname === '/gtag/js' && /^UA-\d+-\d+$/.test(id)) legacy = true;
        if (url.pathname === '/gtag/js' && /^G-[A-Z0-9]+$/i.test(id)) loaders.push(id);
        if (url.pathname === '/gtm.js' && /^GTM-[A-Z0-9]+$/.test(id)) containers.push(id);
      } catch {
        /* Ignore malformed script URLs. */
      }
      continue;
    }
    const code = tag.text();
    if (!/gtag|GTM-|fbq|dataLayer|\bga\b|webpack-dev-server|react-refresh|__vite_plugin/.test(code))
      continue;
    try {
      const ast = parse(code, {
        ecmaVersion: 'latest',
        sourceType: type === 'module' ? 'module' : 'script',
      });
      simple(ast, {
        CallExpression(node) {
          const name = globalName(node.callee);
          const [first, second, third, , fifth] = node.arguments;
          const id = literal(second);
          if (name === 'gtag' && literal(first) === 'config' && /^G-[A-Z0-9]+$/i.test(id))
            configs.push(id);
          if (name === 'fbq' && literal(first) === 'init' && /^\d{6,}$/.test(id)) pixels.push(id);
          if (
            (name === 'ga' && literal(first) === 'create') ||
            (name === 'gtag' && literal(first) === 'config' && /^UA-\d+-\d+$/.test(id))
          )
            legacy = true;
          if (
            first &&
            second &&
            globalName(first) === 'window' &&
            globalName(second) === 'document' &&
            literal(third) === 'script' &&
            /^GTM-[A-Z0-9]+$/.test(literal(fifth))
          )
            bootstraps.push(literal(fifth));
        },
        AssignmentExpression(node) {
          if (
            globalName(node.left) === 'dataLayer' &&
            node.operator === '=' &&
            node.right.type === 'ArrayExpression' &&
            node.right.elements[0]?.type === 'ObjectExpression'
          )
            inits++;
        },
        Literal(node) {
          if (typeof node.value === 'string' && /webpack-dev-server|react-refresh/.test(node.value))
            inlineDev = true;
        },
        Identifier(node) {
          if (node.name === '__vite_plugin_react_preamble_installed__') inlineDev = true;
        },
      });
    } catch {
      /* Skip scripts that are not parseable JavaScript. */
    }
  }
  return { loaders, configs, containers, bootstraps, pixels, sources, legacy, inits, inlineDev };
}
