// Build step, run after `vite build` (client) and `vite build --ssr`
// (dist-ssr), see package.json:
//   - puts the rendered app into dist/index.html, so crawlers and link
//     previews get the full page without running JavaScript;
//   - writes the static guide pages, dist/guides/<slug>/index.html, and the
//     guides index;
//   - writes dist/sitemap.xml listing all of them.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const SITE = 'https://portfind.vercel.app';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, 'dist');
const indexPath = path.join(dist, 'index.html');
const placeholder = '<!--app-html-->';

const ssr = await import(pathToFileURL(path.join(here, 'dist-ssr', 'entry-server.js')).href);
const { render, renderGuide, renderGuidesIndex, guides, guideScript, UPDATED } = ssr;

// Home page.
const template = await readFile(indexPath, 'utf8');
if (!template.includes(placeholder)) {
  throw new Error(`prerender: ${placeholder} not found in dist/index.html`);
}
const appHtml = render();
await writeFile(indexPath, template.replace(placeholder, appHtml));
console.log(`prerender: wrote ${(appHtml.length / 1024).toFixed(1)} KB of HTML into dist/index.html`);

// Guide pages reuse the built stylesheet, fonts, icons and theme script from
// the home page's head.
const cssLinks = template.match(/<link rel="stylesheet"[^>]*href="\/assets\/[^"]+\.css"[^>]*>/g);
if (!cssLinks) throw new Error('prerender: built stylesheet link not found in dist/index.html');
const themeScript = template.match(/<script>try\{var t=localStorage[\s\S]*?<\/script>/)?.[0];
if (!themeScript) throw new Error('prerender: theme script not found in dist/index.html');
const fonts = template.match(/<link rel="preload" as="font"[^>]+>/)?.[0] ?? '';
const socialImage = template.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
if (!socialImage) throw new Error('prerender: social image not found in dist/index.html');
const socialImageTags = template.match(/<meta (?:property="og:image(?::[^"]+)?"|name="twitter:image(?::alt)?")[^>]*>/g);

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// JSON inside <script> must not contain "</script>".
const ldJson = (obj) => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');

function page({ url, title, description, body, ld }) {
  return `<!doctype html>
<html lang="en" data-theme="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${url}" />
    <meta name="theme-color" content="#101010" />
    ${themeScript}
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="portfind" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    ${socialImageTags.join('\n    ')}
    ${ld.map((o) => `<script type="application/ld+json">${ldJson(o)}</script>`).join('\n    ')}
    ${fonts}
    ${cssLinks.join('\n    ')}
  </head>
  <body>
    ${body}
    <script>${guideScript}</script>
  </body>
</html>
`;
}

const crumbs = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
});

const guidesUrl = `${SITE}/guides/`;
for (const g of guides) {
  const url = `${SITE}/guides/${g.slug}/`;
  const html = page({
    url,
    title: g.metaTitle,
    description: g.description,
    body: renderGuide(g.slug),
    ld: [
      {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: g.title,
        description: g.description,
        url,
        image: socialImage,
        dateModified: g.updated ?? UPDATED,
        author: { '@type': 'Person', name: 'Rudra Pratap', url: 'https://github.com/rpratap2111' },
        publisher: { '@type': 'Organization', name: 'portfind', url: `${SITE}/` },
      },
      crumbs([
        ['portfind', `${SITE}/`],
        ['Guides', guidesUrl],
        [g.title, url],
      ]),
    ],
  });
  const dir = path.join(dist, 'guides', g.slug);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'index.html'), html);
}

await writeFile(
  path.join(dist, 'guides', 'index.html'),
  page({
    url: guidesUrl,
    title: 'Port troubleshooting guides | portfind',
    description:
      'Fix "port already in use" errors on Windows, macOS and Linux: find the process holding a port, stop it safely, or use another port.',
    body: renderGuidesIndex(),
    ld: [
      crumbs([
        ['portfind', `${SITE}/`],
        ['Guides', guidesUrl],
      ]),
    ],
  }),
);
console.log(`prerender: wrote ${guides.length} guides and the guides index`);

// Sitemap: every page this build produced.
const guideDates = guides.map((g) => g.updated ?? UPDATED);
const urls = [
  [`${SITE}/`, UPDATED],
  [guidesUrl, guideDates.toSorted().at(-1)],
  ...guides.map((g, i) => [`${SITE}/guides/${g.slug}/`, guideDates[i]]),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, date]) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${date}</lastmod>\n  </url>`).join('\n')}
</urlset>
`;
await writeFile(path.join(dist, 'sitemap.xml'), sitemap);
console.log(`prerender: wrote sitemap.xml with ${urls.length} URLs`);

await rm(path.join(here, 'dist-ssr'), { recursive: true, force: true });
