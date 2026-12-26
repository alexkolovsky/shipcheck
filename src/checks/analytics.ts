import { tracking } from './tracking.js';
import type { PartialResult, ShipCheckRule } from '../types/rule.js';
import { error, info, pass, sample, warn } from './_helpers.js';

/** Count non-overlapping literal occurrences of `needle` in `haystack`. */
export function countLiteral(haystack: string, needle: string): number {
  if (!needle) return 0;
  return haystack.split(needle).length - 1;
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function countIn(values: string[], target: string): number {
  return values.filter((value) => value === target).length;
}

const DEV_SRC =
  /(?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0)|webpack-dev-server|react-refresh|__vite|hot-update)/i;

const ga4Rule: ShipCheckRule = {
  id: 'analytics.ga4',
  category: 'analytics',
  run(ctx) {
    const { loaders: loaderIds, configs: configIds } = tracking(ctx);
    const allIds = unique([...loaderIds, ...configIds]);
    if (allIds.length === 0) return [];

    const results: PartialResult[] = [];
    const duplicates = allIds.filter((id) => {
      const loaderCount = countIn(loaderIds, id);
      return loaderCount >= 2 || countIn(configIds, id) >= 2;
    });

    if (duplicates.length > 0) {
      for (const id of duplicates) {
        const loaderCount = countIn(loaderIds, id);
        const configCount = countIn(configIds, id);
        results.push(
          error('analytics.ga4.duplicate', 'Repeated GA4 setup for one measurement ID', {
            description:
              'The same GA4 measurement ID appears in multiple loaders or config calls. Verify execution in Tag Assistant.',
            evidence: `${id} (loaders ${loaderCount}×, config calls ${configCount}×)`,
            suggestion:
              'Check theme and GTM ownership. Keep one setup and trace a test order in GA4 DebugView.',
          }),
        );
      }
    } else {
      results.push(
        pass('analytics.ga4.ok', 'No repeated GA4 setup found', {
          evidence: allIds
            .map(
              (id) =>
                `${id} (${countIn(loaderIds, id)} loaders, ${countIn(configIds, id)} config calls)`,
            )
            .join(', '),
        }),
      );
    }

    if (allIds.length > 1) {
      results.push(
        info('analytics.ga4.multiple', `Multiple GA4 measurement IDs found (${allIds.length})`, {
          evidence: allIds.join(', '),
          suggestion: 'Confirm that loading several GA4 properties on one page is intentional.',
        }),
      );
    }
    return results;
  },
};

const gtmRule: ShipCheckRule = {
  id: 'analytics.gtm',
  category: 'analytics',
  run(ctx) {
    const { containers, bootstraps } = tracking(ctx);
    const ids = unique([...containers, ...bootstraps]);
    if (ids.length === 0) return [];

    const results: PartialResult[] = [];
    const duplicates = ids.filter((id) => {
      // A rendered bootstrap typically inserts its own loader.
      const tags = countIn(containers, id),
        snippets = countIn(bootstraps, id);
      return (ctx.rendered ? Math.max(tags, snippets) : tags + snippets) >= 2;
    });

    if (duplicates.length > 0) {
      for (const id of duplicates) {
        results.push(
          error('analytics.gtm.duplicate', 'Duplicate GTM container detected', {
            evidence: `${id} appears in repeated loader markup`,
            suggestion: 'Include each Google Tag Manager container snippet only once.',
          }),
        );
      }
    } else {
      results.push(
        pass('analytics.gtm.ok', 'No duplicate GTM container detected', {
          evidence: ids.join(', '),
        }),
      );
    }
    return results;
  },
};

const metaPixelRule: ShipCheckRule = {
  id: 'analytics.meta_pixel',
  category: 'analytics',
  run(ctx) {
    const initIds = tracking(ctx).pixels;
    const ids = unique(initIds);
    if (ids.length === 0) return [];

    const duplicates = ids.filter((id) => countIn(initIds, id) >= 2);
    if (duplicates.length === 0) {
      return [
        pass('analytics.meta_pixel.ok', 'No duplicate Meta Pixel detected', {
          evidence: ids.join(', '),
        }),
      ];
    }
    return duplicates.map((id) =>
      error('analytics.meta_pixel.duplicate', 'Repeated Meta Pixel initialization found', {
        evidence: `${id} init calls: ${countIn(initIds, id)}×`,
        suggestion:
          'Keep one init per pixel. Compare browser eventID and server event_id in Meta Test Events.',
      }),
    );
  },
};

const universalAnalyticsRule: ShipCheckRule = {
  id: 'analytics.universal_analytics',
  category: 'analytics',
  run(ctx) {
    if (!tracking(ctx).legacy) return [];
    return [
      warn('analytics.universal_analytics.deprecated', 'Deprecated Universal Analytics detected', {
        description: 'Universal Analytics stopped processing new data and is deprecated.',
        suggestion: 'Migrate to GA4 and remove the legacy analytics.js / ga() code.',
      }),
    ];
  },
};

const dataLayerRule: ShipCheckRule = {
  id: 'analytics.datalayer',
  category: 'analytics',
  run(ctx) {
    const { inits } = tracking(ctx);
    if (inits < 2) return [];
    return [
      info('analytics.datalayer.multiple_init', `dataLayer initialized with data ${inits} times`, {
        suggestion:
          'Multiple "dataLayer = [ … ]" assignments overwrite earlier events; use dataLayer.push().',
      }),
    ];
  },
};

const debugScriptRule: ShipCheckRule = {
  id: 'analytics.debug_script',
  category: 'analytics',
  run(ctx) {
    const { sources, inlineDev } = tracking(ctx);
    const offenders = sources.filter((src) => DEV_SRC.test(src));
    if (offenders.length === 0 && !inlineDev) return [];
    return [
      warn('analytics.debug_script', 'Development/debug script detected', {
        evidence: offenders.length ? sample(offenders) : 'inline dev runtime',
        suggestion: 'Remove local dev-server or debug scripts before deploying to production.',
      }),
    ];
  },
};

export const analyticsRules: ShipCheckRule[] = [
  ga4Rule,
  gtmRule,
  metaPixelRule,
  universalAnalyticsRule,
  dataLayerRule,
  debugScriptRule,
];
