import { readFile } from 'node:fs/promises';
import { URL } from 'node:url';

export const original = await readFile(new URL('../examples/store.html', import.meta.url), 'utf8');
export const warning = original.replace(/<script src="[^"]+gtag[^"]+"><\/script>/, '');
export const fixed = warning.replace('"price": 24,', '"price": 24, "priceCurrency": "USD",');
