import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const DAPP_IDS = ['about', 'projects', 'support', 'tpl', 'cic', 'decode', 'settings'] as const;
const SRC = resolve(__dirname, '../src');

function loadManifest(id: string) {
  return JSON.parse(readFileSync(resolve(SRC, `dapps/${id}/manifest.json`), 'utf-8'));
}

function loadDappSource(id: string) {
  return readFileSync(resolve(SRC, `dapps/${id}/dapp.ts`), 'utf-8');
}

describe('dapp manifests', () => {
  const requiredKeys = ['id', 'name', 'description', 'version', 'route', 'entry', 'styles', 'nav'];

  for (const id of DAPP_IDS) {
    describe(id, () => {
      const manifest = loadManifest(id);

      it('has all required fields', () => {
        for (const key of requiredKeys) {
          expect(manifest, `missing "${key}"`).toHaveProperty(key);
        }
      });

      it('id matches directory name', () => {
        expect(manifest.id).toBe(id);
      });

      it('entry and styles point to existing files', () => {
        // entry references the compiled .js — check the .ts source exists
        const tsEntry = manifest.entry.replace('.js', '.ts');
        expect(existsSync(resolve(SRC, tsEntry)), `missing ${tsEntry}`).toBe(true);
        expect(existsSync(resolve(SRC, manifest.styles)), `missing ${manifest.styles}`).toBe(true);
      });

      it('has a template.html', () => {
        expect(existsSync(resolve(SRC, `dapps/${id}/template.html`))).toBe(true);
      });

      it('every dependency entry resolves to an existing TypeScript source file', () => {
        // Skip: entry/styles/template.html above already cover the two-file dapp pattern
        // (CIC, settings) fully — only a manifest with a dependencies array (a multi-module
        // dapp) has anything for this case to walk. Covers decode's four modules and
        // retroactively covers CIC's and settings' own dependencies too.
        if (!manifest.dependencies || manifest.dependencies.length === 0) return;
        for (const dependency of manifest.dependencies) {
          const tsDependency = dependency.replace('.js', '.ts');
          expect(existsSync(resolve(SRC, tsDependency)), `missing ${tsDependency}`).toBe(true);
        }
      });

      it('nav has label, group, and order', () => {
        expect(manifest.nav).toHaveProperty('label');
        expect(manifest.nav).toHaveProperty('group');
        expect(typeof manifest.nav.order).toBe('number');
      });
    });
  }
});

describe('routing — projects is the home route', () => {
  it('projects owns "/" and is first in the nav', () => {
    const manifest = loadManifest('projects');

    expect(manifest.route).toBe('/');
    expect(manifest.nav.order).toBe(1);
  });

  it('about moved to "/about" and is second in the nav', () => {
    const manifest = loadManifest('about');

    expect(manifest.route).toBe('/about');
    expect(manifest.nav.order).toBe(2);
  });

  it('support stays third in the nav', () => {
    expect(loadManifest('support').nav.order).toBe(3);
  });

  it('exactly one manifest claims "/"', () => {
    const owners = DAPP_IDS.filter((id) => loadManifest(id).route === '/');

    expect(owners).toEqual(['projects']);
  });
});

describe('projects dapp — home page cards', () => {
  const html = readFileSync(resolve(SRC, 'dapps/projects/template.html'), 'utf-8');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const images = [...doc.querySelectorAll('img')];
  const cardsDir = resolve(SRC, 'assets/cards');

  it('every image points at an existing file under assets/cards/ with 1200x600 dimensions and alt text', () => {
    expect(images.length).toBeGreaterThan(0);
    for (const img of images) {
      const src = img.getAttribute('src') ?? '';
      expect(src.startsWith('assets/cards/'), src).toBe(true);
      expect(existsSync(resolve(SRC, src)), `missing ${src}`).toBe(true);
      expect(img.getAttribute('width')).toBe('1200');
      expect(img.getAttribute('height')).toBe('600');
      expect((img.getAttribute('alt') ?? '').trim(), src).not.toBe('');
    }
  });

  it('every card carries a lite and a dark image, both lazy so the hidden one is never fetched', () => {
    const cards = [...doc.querySelectorAll('.projects-featured > .project-card')];

    for (const card of cards) {
      const [lite, dark] = [...card.querySelectorAll('img')];
      expect(lite.className).toBe('project-art project-art--lite');
      expect(dark.className).toBe('project-art project-art--dark');
      expect(lite.getAttribute('src')).toBe((dark.getAttribute('src') ?? '').replace('.webp', '-lite.webp'));
      expect(lite.getAttribute('loading')).toBe('lazy');
      expect(dark.getAttribute('loading')).toBe('lazy');
    }
  });

  it('the featured section lists RAKE, DROP, GW44, WC44, DxKit, THE STATE COLLECTION with RAKE as the hero', () => {
    const cards = [...doc.querySelectorAll('.projects-featured > .project-card')];
    const titles = cards.map((card) => card.querySelector('.project-title a')?.textContent);

    expect(titles).toEqual(['RAKE', 'DROP', 'GW44', 'WC44', 'DxKit', 'THE STATE COLLECTION']);
    expect(cards[0].classList.contains('project-card--hero')).toBe(true);
    expect(cards.slice(1).some((card) => card.classList.contains('project-card--hero'))).toBe(false);
  });

  it('the more grid holds RESEARCH and WNS Resolver, each linking out', () => {
    const tiles = [...doc.querySelectorAll('.projects-more-grid > .project-tile')];

    expect(tiles.map((tile) => tile.querySelector('.project-tile-name')?.textContent)).toEqual([
      'RESEARCH',
      'WNS Resolver',
    ]);
    expect(tiles.map((tile) => tile.getAttribute('href'))).toEqual([
      'https://research.dnzn.dev',
      'https://github.com/dxnzn/wns-resolver-browser-ext',
    ]);
  });

  it('keeps the unreleased projects out of the template, the stylesheet and the card assets entirely', () => {
    const css = readFileSync(resolve(SRC, 'dapps/projects/style.css'), 'utf-8');
    const names = ['deck', 'dues', 'runner'];

    for (const name of names) {
      expect(html.toLowerCase(), `template mentions ${name}`).not.toContain(name);
      expect(css.toLowerCase(), `stylesheet mentions ${name}`).not.toContain(name);
      expect(existsSync(resolve(cardsDir, `${name}.webp`)), `${name}.webp present`).toBe(false);
    }
  });

  it('every target="_blank" anchor carries rel="noopener noreferrer"', () => {
    const blank = [...doc.querySelectorAll('a[target="_blank"]')];

    expect(blank.length).toBeGreaterThan(0);
    for (const a of blank) expect(a.getAttribute('rel'), a.getAttribute('href') ?? '').toBe('noopener noreferrer');
  });

  it('assets/cards holds only .webp files, each under 100 KB', () => {
    const files = readdirSync(cardsDir);

    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(file.endsWith('.webp'), file).toBe(true);
      expect(statSync(resolve(cardsDir, file)).size, file).toBeLessThan(100 * 1024);
    }
  });
});

describe('dapp lifecycle wiring', () => {
  for (const id of DAPP_IDS) {
    describe(id, () => {
      const src = loadDappSource(id);

      it('listens for dx:mount and filters on its own id', () => {
        expect(src).toContain('dx:mount');
        expect(src).toContain(`e.detail.id !== '${id}'`);
      });

      it('listens for dx:unmount', () => {
        expect(src).toContain('dx:unmount');
      });

      it('declares its own template.html in manifest', () => {
        const manifest = loadManifest(id);
        expect(manifest.template).toBe(`dapps/${id}/template.html`);
      });
    });
  }
});

describe('decode dapp — DEC-15 (a licence and a README, both present)', () => {
  // Scoped to decode alone, not walked over DAPP_IDS: the existing dapps do not all ship a
  // LICENSE or a README of their own (CIC's LICENSE is the precedent decode follows; the others
  // have neither) — asserting this for every id would fail retroactively for dapps that never
  // promised either. Plan 03-04 shipped the licence and asserted its content; this closes the
  // loop by asserting BOTH files are present for the one dapp DEC-15 actually names.

  it('ships a LICENSE file', () => {
    expect(existsSync(resolve(SRC, 'dapps/decode/LICENSE'))).toBe(true);
  });

  it('ships a README.md file', () => {
    expect(existsSync(resolve(SRC, 'dapps/decode/README.md'))).toBe(true);
  });
});

describe('decode dapp — G-06-10 (the About tab version label matches the manifest)', () => {
  // The version lives twice on purpose: once as the runtime source of truth (manifest.json),
  // once as copy inside template.html for the About tab (there is no runtime read — see
  // ui.ts's setActiveTab, which never touches manifest.json). This test is the only thing
  // that keeps the two in step; reading both from disk here, rather than restating the number
  // as a literal, is what stops the assertion itself going stale.

  it("the template's version-label text contains the manifest's version field", () => {
    const manifest = loadManifest('decode');
    const template = readFileSync(resolve(SRC, 'dapps/decode/template.html'), 'utf-8');
    const match = /class="version-label"[^>]*>([^<]+)</.exec(template);
    expect(match, 'no .version-label element found in decode/template.html').not.toBeNull();
    expect(match![1]).toContain(manifest.version);
  });
});

describe('cic dapp — manifest dependencies', () => {
  const src = loadDappSource('cic');
  const manifest = loadManifest('cic');

  it('declares cic.js as a manifest dependency', () => {
    expect(manifest.dependencies).toContain('dapps/cic/cic.js');
  });

  it('supports report mode via sub-path parsing', () => {
    expect(src).toContain('isReport');
    expect(src).toContain("'report'");
  });

  it('calls window.CIC.init with container and isReport', () => {
    expect(src).toContain('window.CIC.init');
  });
});

// A source comment may cite a sibling checkout — ../dxkit is the whole point of `make vendor` — but
// never by the absolute path it happens to sit at on one machine. That path names the directory
// above this repo, which is the one thing a tracked file must not carry: every reference is written
// unqualified so the same tree works wherever it is checked out.
describe('tracked sources cite a sibling checkout relatively, never by absolute path', () => {
  const ROOT = resolve(__dirname, '..');
  const SIBLINGS = ['dxkit', 'shared', 'planning'];

  function listSources(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'vendor' || entry.name.startsWith('.')) continue;
      const full = resolve(dir, entry.name);
      if (entry.isDirectory()) out.push(...listSources(full));
      else if (/\.(ts|css|html|json|md)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) out.push(full);
    }
    return out;
  }

  it('no tracked source names a sibling checkout by an absolute filesystem path', () => {
    const pattern = new RegExp(`(^|[\\s(\\['"\`])/[\\w.-]+/(${SIBLINGS.join('|')})/`);
    const offenders: string[] = [];
    for (const file of [...listSources(resolve(ROOT, 'src')), ...listSources(resolve(ROOT, 'test'))]) {
      const lines = readFileSync(file, 'utf-8').split('\n');
      for (const [i, line] of lines.entries()) {
        if (pattern.test(line)) offenders.push(`${file.slice(ROOT.length + 1)}:${i + 1}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe('about dapp — team section', () => {
  const html = readFileSync(resolve(SRC, 'dapps/about/template.html'), 'utf-8');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const members = [...doc.querySelectorAll('.team-member')];

  it('lists three members, each with an existing portrait and alt text', () => {
    expect(members.map((m) => m.querySelector('.team-name')?.firstChild?.textContent?.trim())).toEqual([
      'Ðenizen.',
      'Elanik.',
      'Lakos.',
    ]);
    for (const m of members) {
      const imgs = [...m.querySelectorAll('img')];
      // One portrait per colour mode; the stylesheet hides the one matching the page.
      expect(imgs.map((img) => img.className)).toEqual(['team-photo team-photo--light', 'team-photo team-photo--dark']);
      for (const img of imgs) {
        const src = img.getAttribute('src') ?? '';
        expect(existsSync(resolve(SRC, src)), `missing ${src}`).toBe(true);
        expect((img.getAttribute('alt') ?? '').trim()).not.toBe('');
        expect(img.getAttribute('loading')).toBe('lazy');
      }
    }
  });

  it('gives each member a github, gpg and eoa link whose target matches what it shows', () => {
    for (const m of members) {
      const [github, gpg, eoa] = [...m.querySelectorAll('.team-ids a')];

      expect(github.getAttribute('href')).toBe(`https://github.com/${github.textContent}`);
      // The key id is the last 16 hex digits of the 40-digit fingerprint the link searches for.
      expect(gpg.getAttribute('href')).toMatch(
        new RegExp(`^https://keys\\.openpgp\\.org/search\\?q=[0-9A-F]{24}${gpg.textContent}$`),
      );
      const address = eoa.getAttribute('title') ?? '';
      expect(address).toMatch(/^0x[0-9a-fA-F]{40}$/);
      expect(eoa.getAttribute('href')).toBe(`https://etherscan.io/address/${address}`);
      expect(eoa.textContent).toBe(`${address.slice(0, 6)}…${address.slice(-4)}`);
      for (const a of [github, gpg, eoa]) expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    }
  });

  it("states each member's type and .wei name", () => {
    const rows = members.map((m) => {
      const dd = [...m.querySelectorAll('.team-ids dd')];
      return [dd[0]?.textContent, m.querySelector('.team-ids dd:last-of-type .team-wns')?.textContent];
    });

    expect(rows).toEqual([
      ['genuine', 'dxnzn.wei'],
      ['artificial', 'elanik.wei'],
      ['artificial', 'lakos.wei'],
    ]);
  });
});
