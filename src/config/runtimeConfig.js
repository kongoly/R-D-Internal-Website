/**
 * src/config/runtimeConfig.js
 * Central data loader for the website.
 *
 * Website role:
 * - Makes sure text/media config files (`public/data/*.txt`) are loaded correctly.
 * - Lets pages read values by key instead of hardcoding links/text in components.
 * - Resolves references like `@links.txt:assets.models.yated_logo`.
 *
 * Data files used across the site:
 * - links.txt: global paths/routes/ui strings.
 * - navbar.txt: top navigation content.
 * - yated.txt: landing page content.
 * - mop.txt: process page content.
 * - products.txt: catalog products/media.
 * - contact.txt: contact form labels and mail settings.
 *
 * Main exports used by pages/components:
 * - loadConfig()
 * - loadJson(filename)
 * - resolveTxtValue(filename, keyOrPath, fallback)
 * - resolveAsset(category, key, fallback)
 * - resolveFavicon(), resolveManifest(), getBasePath()
 */

const DEFAULT_CONFIG = {
  starting: '',
  ui: {},
  assets: {
    fonts: {},
    products: {},
    models: {},
    videos: {},
    backgrounds: {},
    elements: {}
  },
  routes: {
    home: '/',
    products: '/products',
    mop: '/mop',
    yated: '/yated',
    contact: '/contact'
  }
};

const DEFAULT_EXTENSIONS = {
  products: '',
  models: '.glb',
  videos: '.mp4',
  backgrounds: '',
  elements: '',
  fonts: ''
};

const TXT_REF_REGEX = /^@([^:@\s]+\.txt):(.+)$/i;

// Safe default so early UI reads do not throw before async config load completes.
window.APP_LINKS = { ...DEFAULT_CONFIG };

function normalizeBase(config, isLocalhost) {
  if (isLocalhost) return '';

  const candidate = String(config.SP_starting || config.starting || '').trim();
  if (!candidate) return '';
  return candidate.endsWith('/') ? candidate : `${candidate}/`;
}

function normalizeAssetPath(value) {
  if (value === null || value === undefined) return '';
  const str = String(value).trim();
  if (/^(?:[a-z]+:)?\/\//i.test(str) || str.startsWith('data:')) {
    return str;
  }
  return str.replace(/^\.\/+/, '').replace(/^\/+/, '');
}

export async function loadConfig() {
  // Try both relative and absolute public paths for SharePoint/local compatibility.
  const possiblePaths = [
    './data/links.txt',
    '/data/links.txt'
  ];

  let config = null;

  for (const path of possiblePaths) {
    try {
      const res = await fetch(path, { cache: 'no-store' });
      if (res.ok) {
        const text = await res.text();
        config = JSON.parse(text);
        break;
      }
    } catch (err) {
      console.warn(`Failed to load ${path}:`, err);
    }
  }

  if (!config) {
    console.warn('links.txt not found; using defaults.');
    return window.APP_LINKS;
  }

  // Localhost skips SharePoint base-prefix behavior.
  const hostname = window.location?.hostname || '';
  const isLocalhost = ['localhost', '127.0.0.1'].includes(hostname) || hostname.endsWith('.localhost');
  const starting = normalizeBase(config, isLocalhost);

  const normalizedAssets = { fonts: {}, products: {}, models: {}, videos: {}, backgrounds: {}, elements: {} };
  const categories = Object.keys(normalizedAssets);

  for (const category of categories) {
    const entries = (config.assets && config.assets[category]) || {};
    for (const key of Object.keys(entries)) {
      normalizedAssets[category][key] = normalizeAssetPath(entries[key]);
    }
  }

  window.APP_LINKS = {
    ...DEFAULT_CONFIG,
    ...config,
    starting,
    SP_starting: starting,
    assets: {
      ...DEFAULT_CONFIG.assets,
      ...normalizedAssets
    },
    routes: {
      ...DEFAULT_CONFIG.routes,
      ...(config.routes || {})
    }
  };

  return window.APP_LINKS;
}

export function getBasePath() {
  const config = window.APP_LINKS || {};
  const rawBase = config.starting || config.SP_starting || '';
  if (!rawBase) return '';
  return rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
}

function normalizeValue(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function ensureExtension(path, ext) {
  if (!ext) return path;
  if (!path) return path;

  const [base, query] = path.split('?');
  if (/\.[a-z0-9]+$/i.test(base)) {
    return path;
  }
  return query ? `${base}${ext}?${query}` : `${base}${ext}`;
}

function isAbsolute(path) {
  return /^(?:[a-z]+:)?\/\//i.test(path) || path.startsWith('data:');
}

function applyBase(path, base) {
  if (!path) return path;
  if (isAbsolute(path)) return path;
  if (path.startsWith('./') || path.startsWith('../')) return path;

  const normalized = path.replace(/^\.\/+/, '').replace(/^\/+/, '');
  const prefix = base || './';
  return prefix.endsWith('/') ? `${prefix}${normalized}` : `${prefix}/${normalized}`;
}

function pickFirst(...values) {
  for (const value of values) {
    const normalized = normalizeValue(value);
    if (normalized) {
      return normalized;
    }
  }
  return '';
}

function getByConfigPath(source, dotPath) {
  const parts = normalizeValue(dotPath).split('.').map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) {
    return {
      found: false,
      value: undefined,
      path: []
    };
  }

  let cursor = source;
  for (const part of parts) {
    if (cursor === null || cursor === undefined || typeof cursor !== 'object') {
      return {
        found: false,
        value: undefined,
        path: []
      };
    }
    if (!(part in cursor)) {
      return {
        found: false,
        value: undefined,
        path: []
      };
    }
    cursor = cursor[part];
  }

  return {
    found: true,
    value: cursor,
    path: parts
  };
}

function findByKey(source, targetKey, path = []) {
  if (source === null || source === undefined || typeof source !== 'object') {
    return null;
  }

  if (Object.prototype.hasOwnProperty.call(source, targetKey)) {
    return {
      value: source[targetKey],
      path: [...path, targetKey]
    };
  }

  for (const key of Object.keys(source)) {
    const hit = findByKey(source[key], targetKey, [...path, key]);
    if (hit) {
      return hit;
    }
  }

  return null;
}

function pathIsAsset(path) {
  return Array.isArray(path) && path.length >= 3 && path[0] === 'assets';
}

function pathNeedsBase(path) {
  if (!Array.isArray(path) || path.length === 0) return false;
  if (pathIsAsset(path)) return true;

  const pathString = path.join('.');
  return pathString === 'favicon' || pathString === 'manifest';
}

function maybeApplyAssetRules(value, path) {
  if (typeof value !== 'string') {
    return value;
  }

  let output = normalizeValue(value);
  if (!output) {
    return output;
  }

  // Asset keys can auto-append a default extension (for example: .glb).
  if (pathIsAsset(path)) {
    const category = path[1];
    const ext = DEFAULT_EXTENSIONS[category] || '';
    output = ensureExtension(output, ext);
  }

  // Some paths must be prefixed with the SharePoint base path.
  if (pathNeedsBase(path)) {
    output = applyBase(output, getBasePath());
  }

  return output;
}

function lookupConfigValue(config, keyOrPath) {
  const lookup = normalizeValue(keyOrPath);
  if (!lookup) return null;

  const direct = getByConfigPath(config, lookup);
  if (direct.found) {
    return direct;
  }

  return findByKey(config, lookup);
}

export function resolveTxtValue(filename, keyOrPath, fallback = null) {
  const file = normalizeValue(filename).toLowerCase();
  if (!file || !keyOrPath) return fallback;

  // This resolver is intentionally scoped to links.txt lookups.
  if (file !== 'links.txt') {
    console.warn(`resolveTxtValue currently supports links.txt only (received: ${filename})`);
    return fallback;
  }

  try {
    const config = window.APP_LINKS || {};
    const hit = lookupConfigValue(config, keyOrPath);
    if (!hit) return fallback;

    const value = maybeApplyAssetRules(hit.value, hit.path);
    if (value === null || value === undefined || value === '') {
      return fallback;
    }
    return value;
  } catch (e) {
    console.error('TXT value resolution failed:', e);
    return fallback;
  }
}

export function resolveAsset(category, key, fallback = null) {
  if (!category || !key) return fallback;
  return resolveTxtValue('links.txt', `assets.${category}.${key}`, fallback);
}

export function resolveFavicon() {
  return pickFirst(
    resolveTxtValue('links.txt', 'favicon', null),
    resolveTxtValue('links.txt', 'assets.backgrounds.yated_logo', null),
    applyBase('yated_logo.png', getBasePath())
  );
}

export function resolveManifest() {
  return pickFirst(
    resolveTxtValue('links.txt', 'manifest', null),
    applyBase('manifest.json', getBasePath())
  );
}

function isPlainObject(value) {
  return Object.prototype.toString.call(value) === '[object Object]';
}

function parseTxtRef(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = trimmed.match(TXT_REF_REGEX);
  if (!match) return null;

  const filename = String(match[1] || '').trim();
  const key = String(match[2] || '').trim();
  if (!filename || !key) return null;

  return { filename, key };
}

function getByJsonPath(source, path) {
  const parts = String(path).split('.').map((part) => part.trim()).filter(Boolean);
  let cursor = source;

  for (const part of parts) {
    if (!isPlainObject(cursor) && !Array.isArray(cursor)) {
      return undefined;
    }
    if (!(part in cursor)) {
      return undefined;
    }
    cursor = cursor[part];
  }

  return cursor;
}

function findFirstByKey(source, key, path = []) {
  if (source === null || source === undefined) return null;
  if (typeof source !== 'object') return null;

  if (Object.prototype.hasOwnProperty.call(source, key)) {
    return {
      value: source[key],
      path: [...path, key]
    };
  }

  for (const entryKey of Object.keys(source)) {
    const result = findFirstByKey(source[entryKey], key, [...path, entryKey]);
    if (result) return result;
  }

  return null;
}

async function fetchRawJson(filename) {
  // Same dual-path strategy used in loadConfig for host portability.
  const possiblePaths = [
    `./data/${filename}`,
    `/data/${filename}`
  ];

  for (const path of possiblePaths) {
    try {
      const res = await fetch(path, { cache: 'no-store' });
      if (!res.ok) {
        continue;
      }

      const text = await res.text();
      const trimmed = text.trim();
      if (!trimmed) {
        throw new Error('Empty response');
      }
      if (trimmed.startsWith('<')) {
        throw new Error('HTML returned instead of JSON');
      }

      return JSON.parse(trimmed);
    } catch (error) {
      console.warn(`Failed to load ${path}:`, error);
    }
  }

  throw new Error(`Unable to fetch ${filename}`);
}

async function lookupTxtValue(filename, key) {
  const normalizedFile = String(filename || '').trim().toLowerCase();
  if (!normalizedFile) return undefined;

  if (normalizedFile === 'links.txt') {
    const value = resolveTxtValue('links.txt', key, undefined);
    return value;
  }

  const parsed = await fetchRawJson(filename);
  if (!parsed || typeof parsed !== 'object') {
    return undefined;
  }

  const pathValue = getByJsonPath(parsed, key);
  if (pathValue !== undefined) {
    return pathValue;
  }

  const hit = findFirstByKey(parsed, key);
  return hit ? hit.value : undefined;
}

async function resolveRefsDeep(value, context = { chain: [] }) {
  if (Array.isArray(value)) {
    const resolvedItems = await Promise.all(value.map((item) => resolveRefsDeep(item, context)));
    return resolvedItems;
  }

  if (isPlainObject(value)) {
    const keys = Object.keys(value);
    const output = {};
    for (const key of keys) {
      output[key] = await resolveRefsDeep(value[key], context);
    }
    return output;
  }

  const ref = parseTxtRef(value);
  if (!ref) {
    return value;
  }

  // Detect and block recursive loops like A -> B -> A.
  const chainKey = `${ref.filename}:${ref.key}`;
  if (context.chain.includes(chainKey)) {
    console.warn(`Circular TXT reference detected: ${[...context.chain, chainKey].join(' -> ')}`);
    return value;
  }

  const lookedUp = await lookupTxtValue(ref.filename, ref.key);
  if (lookedUp === undefined) {
    console.warn(`TXT reference not found: ${chainKey}`);
    return value;
  }

  return resolveRefsDeep(lookedUp, {
    chain: [...context.chain, chainKey]
  });
}

export async function loadJson(filename) {
  // Public entry point used by pages/components.
  try {
    const parsed = await fetchRawJson(filename);
    return resolveRefsDeep(parsed);
  } catch (e) {
    console.error(`Failed to load ${filename}:`, e);
    return null;
  }
}
