import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { build } from 'vite';

const output = await build({
  build: { ssr: 'src/prerender.js', outDir: '.prerender', emptyOutDir: true },
});

try {
  const entry = output.output.find(chunk => chunk.type === 'chunk' && chunk.isEntry);
  const { pageMetadata, publicPages, renderPage, shareImage, siteOrigin } =
    await import('../.prerender/' + entry.fileName);
  const template = await readFile('dist/index.html', 'utf8');
  const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'));
  function stylesFor(entry, seen = new Set()) {
    if (seen.has(entry)) return [];
    seen.add(entry);
    const chunk = manifest[entry];
    return [
      ...(chunk.imports ?? []).flatMap(dependency => stylesFor(dependency, seen)),
      ...(chunk.css ?? []),
    ];
  }
  function routeLinks(page) {
    const entry = page.kind === 'rules' ? 'src/views/RulesView.vue' : 'src/views/LandingView.vue';
    const styles = [...new Set(stylesFor(entry))]
      .filter(file => !template.includes(`href="/${file}"`));
    return [
      `<link rel="modulepreload" crossorigin href="/${manifest[entry].file}">`,
      ...styles.map(file => `<link rel="stylesheet" crossorigin href="/${file}">`),
    ].join('\n    ');
  }
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  const head = page => pageMetadata(page).map(({ tag, ...attrs }) => {
    const attributes = Object.entries(attrs).map(([key, value]) => `${key}="${escape(value)}"`);
    return `<${tag} data-page-meta ${attributes.join(' ')}>`;
  }).join('\n    ');
  for (const page of publicPages) {
    const { markup, panels } = await renderPage(page);
    const file = join('dist', page.kind === 'home' ? page.path + 'index.html' : page.path + '.html');
    await mkdir(dirname(file), { recursive: true });
    const html = template.replace('lang="fr"', `lang="${page.lang}"`)
      .replace('<title>Kagekuni</title>', `<title>${escape(page.title)}</title>\n    ${head(page)}`)
      .replace('</head>', () => '  ' + routeLinks(page) + '\n  </head>')
      .replace('<div id="app"></div>', () => '<div id="app">' + markup + '</div>')
      .replace('<div id="slide-panels"></div>', () => '<div id="slide-panels">' + panels + '</div>');
    await writeFile(file, html);
  }
  await writeFile('dist/index.html', template.replace('<title>Kagekuni</title>',
    `<title>Kagekuni</title>\n    ${head()}`));
  await mkdir(dirname(join('dist', shareImage)), { recursive: true });
  await copyFile('src/assets/illustrations/village-gate.webp', join('dist', shareImage));
  await rm('dist/.vite', { recursive: true });
  await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${siteOrigin}/sitemap.xml\n`);
  await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    publicPages.map(page => `  <url><loc>${siteOrigin}${page.path}</loc></url>`).join('\n') +
    '\n</urlset>\n');
} finally {
  await rm('.prerender', { recursive: true, force: true });
}
