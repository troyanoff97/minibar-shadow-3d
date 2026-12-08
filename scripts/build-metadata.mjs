import { readFile, writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { packages, photos } from '../src/config/menu.ts';
import { businessContacts } from '../src/config/business.ts';

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const distRoot = join(projectRoot, 'dist');
const argumentsList = process.argv.slice(2);
const modePosition = argumentsList.indexOf('--mode');
const mode = modePosition === -1 ? 'production' : argumentsList[modePosition + 1];

if (!mode || !/^[A-Za-z0-9_-]+$/.test(mode)) {
  throw new Error('Provide a valid mode: node scripts/build-metadata.mjs --mode production');
}

// Node 24 parses dotenv files. Match Vite file precedence; shell/CI env wins.
// Values in this starter must be literal. Variable interpolation is intentionally rejected.
const fileEnvironment = {};
for (const filename of ['.env', '.env.local', `.env.${mode}`, `.env.${mode}.local`]) {
  try {
    Object.assign(fileEnvironment, parseEnv(await readFile(join(projectRoot, filename), 'utf8')));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
const environment = { ...fileEnvironment, ...process.env };

function readLiteral(name, fallback = '') {
  const value = String(environment[name] ?? fallback).trim();
  if (value.includes('${')) {
    throw new Error(`${name} must be a literal value; dotenv interpolation is not supported by the metadata step.`);
  }
  return value;
}

function normalizeBase(value) {
  const segments = value.split('/').filter(Boolean);
  if (segments.some((part) => part === '.' || part === '..' || !/^[A-Za-z0-9._~-]+$/.test(part))) {
    throw new Error('VITE_BASE_PATH must be / or an ASCII project path such as /minibar-shadow-3d/.');
  }
  return segments.length ? `/${segments.join('/')}/` : '/';
}

const indexableRaw = readLiteral('VITE_INDEXABLE', 'false').toLowerCase();
if (!['true', 'false'].includes(indexableRaw)) {
  throw new Error('VITE_INDEXABLE must be exactly true or false.');
}
const indexable = indexableRaw === 'true';
const base = normalizeBase(readLiteral('VITE_BASE_PATH', '/'));
const siteUrlRaw = readLiteral('VITE_SITE_URL');
let siteUrl = null;

if (siteUrlRaw) {
  let parsed;
  try {
    parsed = new URL(siteUrlRaw);
  } catch {
    throw new Error('VITE_SITE_URL must be an absolute deployed HTTPS URL, or empty for local work.');
  }

  const hostname = parsed.hostname.toLowerCase();
  const reserved = /(^|\.)(localhost|example\.(com|net|org)|invalid|test|example)$/.test(hostname);
  const numericHost = /^[\d.]+$/.test(hostname) || hostname.includes(':');

  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash || reserved || numericHost || !hostname.includes('.')) {
    throw new Error('VITE_SITE_URL must be a real public HTTPS page URL without credentials, query, hash, localhost, IP, or example domain.');
  }

  parsed.pathname = parsed.pathname.endsWith('/') ? parsed.pathname : `${parsed.pathname}/`;
  if (parsed.pathname !== base) {
    throw new Error(`VITE_SITE_URL pathname (${parsed.pathname}) must match VITE_BASE_PATH (${base}).`);
  }
  siteUrl = parsed.href;
}

if (indexable && !siteUrl) {
  throw new Error('VITE_INDEXABLE=true requires the real VITE_SITE_URL. Keep indexable=false for local or incomplete work.');
}

const escapeMarkup = (value) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[char]));
const robotsContent = indexable ? 'index, follow, max-image-preview:large' : 'noindex, follow';
const seo = JSON.parse(await readFile(join(projectRoot, 'src/config/seo.json'), 'utf8'));
const og = seo.openGraph;
const service = JSON.parse(await readFile(join(projectRoot, 'src/config/service.schema.json'), 'utf8'));
const brand = 'MINI BAR';
const offers = packages.map((p) => ({
  '@type': 'Offer',
  name: p.name,
  price: p.priceKzt,
  priceCurrency: 'KZT',
  ...(siteUrl && { url: new URL('#package-' + p.id, siteUrl).href }),
  itemOffered: {
    '@type': 'Service',
    name: 'Пакет ' + p.name,
    description: p.liters + ' л пива, ' + p.hours + ' ч. ' + p.description,
  },
}));
const catalog = { '@type': 'OfferCatalog', name: 'Пакеты аренды MINI BAR', itemListElement: offers };
const listing = { ...service, hasOfferCatalog: catalog };
const graph = [listing];
if (siteUrl) {
  const organization = { '@id': siteUrl + '#organization' };
  const website = { '@id': siteUrl + '#website' };
  const mainService = { '@id': siteUrl + '#service' };
  Object.assign(listing, mainService, { provider: organization, url: siteUrl });
  const photo = photos[0];
  graph.push(
    {
      ...organization,
      '@type': 'Organization',
      name: brand,
      url: siteUrl,
      telephone: businessContacts.phone,
      areaServed: service.areaServed,
    },
    {
      ...website,
      '@type': 'WebSite',
      name: brand,
      url: siteUrl,
      inLanguage: 'ru',
      publisher: organization,
    },
    {
      '@type': 'WebPage',
      '@id': siteUrl,
      url: siteUrl,
      name: seo.title,
      description: seo.description,
      inLanguage: 'ru',
      isPartOf: website,
      mainEntity: mainService,
      primaryImageOfPage: {
        '@type': 'ImageObject',
        contentUrl: new URL('media/photos/' + photo.id + '.webp', siteUrl).href,
        caption: photo.alt,
      },
    },
  );
}
const schema = { '@context': 'https://schema.org', '@graph': graph };
const meta = (attribute, key, value) => `<meta ${attribute}="${key}" content="${escapeMarkup(value)}" />`;
const managedTags = [
  `<title>${escapeMarkup(seo.title)}</title>`,
  meta('name', 'description', seo.description),
  meta('name', 'robots', robotsContent),
  meta('property', 'og:type', og.type),
  meta('property', 'og:site_name', brand),
  meta('property', 'og:locale', og.locale),
  meta('property', 'og:title', og.title),
  meta('property', 'og:description', og.description),
  meta('name', 'twitter:card', 'summary_large_image'),
  meta('name', 'twitter:title', og.title),
  meta('name', 'twitter:description', og.description),
];
if (indexable && siteUrl === 'https://minibar.kz/') {
  managedTags.push(meta('name', 'google-site-verification', 'SPhafz21KYslYmYzGungyYcqHI9S8l5X4m3Poj04sD8'));
  managedTags.push(meta('name', 'yandex-verification', '205d0e105758f185'));
}
if (siteUrl) {
  const image = new URL('media/share.jpg', siteUrl).href;
  managedTags.push(
    `<link rel="canonical" href="${escapeMarkup(siteUrl)}" />`,
    meta('property', 'og:url', siteUrl),
    meta('property', 'og:image', image),
    meta('property', 'og:image:secure_url', image),
    meta('property', 'og:image:type', 'image/jpeg'),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', og.image.alt),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', og.image.alt),
  );
}
managedTags.push(`<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`);

let html = await readFile(join(distRoot, 'index.html'), 'utf8');
if (!/<\/head\s*>/i.test(html)) throw new Error('dist/index.html must contain a closing head tag.');

// Avoid duplicate/stale managed SEO tags even if the implementation adds them outside the block.
html = html
  .replace(/<meta\b(?=[^>]*\bname\s*=\s*["']robots["'])[^>]*>\s*/gi, '')
  .replace(/<meta\b(?=[^>]*\bproperty\s*=\s*["']og:url["'])[^>]*>\s*/gi, '')
  .replace(/<link\b(?=[^>]*\brel\s*=\s*["']canonical["'])[^>]*>\s*/gi, '');

const block = `<!-- BUILD_METADATA_START -->\n${managedTags.join('\n')}\n    <!-- BUILD_METADATA_END -->`;
const managedBlock = /<!--\s*BUILD_METADATA_START\s*-->[\s\S]*?<!--\s*BUILD_METADATA_END\s*-->/i;
html = managedBlock.test(html)
  ? html.replace(managedBlock, block)
  : html.replace(/<\/head\s*>/i, `${block}\n  </head>`);

await writeFile(join(distRoot, 'index.html'), html, 'utf8');

if (indexable && siteUrl) {
  const sitemapUrl = new URL('sitemap.xml', siteUrl).href;
  const imageEntries = photos.map(({ id }) => {
    const url = new URL('media/photos/' + id + '.webp', siteUrl).href;
    return '    <image:image><image:loc>' + escapeMarkup(url) + '</image:loc></image:image>';
  });
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${escapeMarkup(siteUrl)}</loc>
${imageEntries.join('\n')}
  </url>
</urlset>
`;
  await writeFile(join(distRoot, 'sitemap.xml'), sitemap, 'utf8');
  await writeFile(join(distRoot, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${sitemapUrl}\n`, 'utf8');
} else {
  await rm(join(distRoot, 'sitemap.xml'), { force: true });
  await writeFile(join(distRoot, 'robots.txt'), 'User-agent: *\nAllow: /\n', 'utf8');
}

console.log(`[metadata] mode=${mode}; indexable=${indexable}; base=${base}; canonical=${siteUrl ?? '(local: omitted)'}`);
