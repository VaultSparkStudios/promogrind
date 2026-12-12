import fs from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const reader = fs.readFileSync('public/page-reader.js', 'utf8');
const collector = fs.readFileSync('public/js/pg-web-analytics.js', 'utf8');

function page(address, canonical, hasBeacon = false) {
  const location = new URL(address);
  const scripts = [];
  const document = {
    documentElement: { dataset: {} },
    head: { appendChild: (script) => scripts.push(script) },
    addEventListener: () => {},
    createElement: () => ({ dataset: {} }),
    querySelector: (selector) => {
      if (selector === 'link[rel="canonical"]') return canonical ? new URL(canonical, address) : null;
      if (selector === 'script[data-cf-beacon]') return scripts.find((script) => script.dataset.cfBeacon) ?? (hasBeacon ? {} : null);
      return null;
    },
  };
  return { scripts, run: (source) => runInNewContext(source, { location, document, URLSearchParams }) };
}

describe('public site analytics coverage', () => {
  it('loads the shared collector on a canonical guide and deduplicates the beacon', () => {
    const guide = page('https://promogrind.bet/profit-boost/', '/profit-boost/');
    guide.run(reader);
    expect(guide.scripts.map(({ src }) => src)).toEqual(['/js/pg-web-analytics.js']);
    guide.run(collector);
    guide.run(collector);
    expect(guide.scripts.filter(({ dataset }) => dataset.cfBeacon)).toHaveLength(1);
  });

  it('leaves aliases, staging, and an existing production beacon alone', () => {
    const alias = page('https://promogrind.bet/old-guide/', '/profit-boost/');
    alias.run(reader);
    expect(alias.scripts).toEqual([]);
    const staging = page('https://staging.promogrind.bet/profit-boost/', '/profit-boost/');
    staging.run(reader);
    staging.run(collector);
    expect(staging.scripts).toEqual([]);
    const existing = page('https://promogrind.bet/dashboard', '/', true);
    existing.run(collector);
    expect(existing.scripts).toEqual([]);
  });
});
