import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
// These standalone browser modules use ESM even on Node builds that default .js to CommonJS.
const importBrowserModule = file => import(
  'data:text/javascript;base64,' + readFileSync(new URL(file, import.meta.url)).toString('base64')
);
const { contractorMeasures, coverage, formatDate } = await importBrowserModule('./public/c/home-retrofitting/directory.js');
const { contacts } = await importBrowserModule('./public/c/home-retrofitting/contractor-contacts.js');

const output = 'dist/c/home-retrofitting';
const production = 'https://seai-catalog.pages.dev';
const preview = 'https://home-retrofitting-dev.seai-catalog.pages.dev';
const branch = process.env.CF_PAGES_BRANCH;
const origin = branch === 'main' ? production
  : branch === 'home-retrofitting-dev' ? preview
  : process.env.CF_PAGES_URL || preview;
const home = new URL('/c/home-retrofitting/', origin).href;
const directoryUrl = home + 'contractors/';
const rows = JSON.parse(readFileSync(join(output, 'contractors.json'), 'utf8'));
const urls = [home, home + 'about/', directoryUrl];
const escape = text => String(text).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const jsonLd = data => '<script type="application/ld+json">'
  + JSON.stringify(data).replaceAll('<', '\\u003c') + '</script>';
const stripMarkup = text => text.replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const roadmapFile = join(output, 'index.html');
const roadmap = readFileSync(roadmapFile, 'utf8');
const steps = [...roadmap.matchAll(/<li id="([^"]+)"><div><h3>(.*?)<\/h3>(.*?)<\/div><\/li>/gs)]
  .map(([, id, name, text], index) => ({
    '@type': 'HowToStep',
    position: index + 1,
    name: stripMarkup(name),
    text: stripMarkup(text),
    url: home + '#' + id,
  }));
if (steps.length !== 7) throw new Error('Expected all seven Retrofit Roadmap steps');
const roadmapSchema = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  '@id': home + '#roadmap',
  name: 'Seven Steps To A Warmer Home',
  description: 'Plan the work as a whole, even if you carry it out in phases.',
  url: home + '#roadmap',
  step: steps,
};
writeFileSync(roadmapFile, roadmap.replace('</head>',
  '<link rel="canonical" href="' + escape(home) + '">\n' + jsonLd(roadmapSchema) + '\n</head>'));

function page({ title, url, base, html, schema, interactive = false }) {
  return `<!doctype html>
<html lang="en-IE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} | Home Retrofitting</title>
<base href="${base}">
<link rel="canonical" href="${escape(url)}">
<link rel="stylesheet" href="style.css">
${schema ? jsonLd(schema) : ''}
${interactive ? '<script type="module" src="business-card.js"></script>' : ''}
</head>
<body class="business-page">
<main class="card-page">
<a class="brand" href="./#finder">← Find Contractors</a>
${html}
</main>
</body>
</html>
`;
}

function publishContractor(row) {
  const id = row.id;
  if (!/^\d+$/.test(id)) throw new Error('Invalid contractor identifier');
  const contact = contacts[id];
  const telephone = contact?.telephone || contact?.mobile;
  const location = contact?.location || row.locatedIn;
  const counties = [...new Set(row.serviceAreas.flatMap(area => coverage[area] || []))].sort();
  const measures = [...contractorMeasures(row).keys()];
  const url = directoryUrl + id + '/';
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    '@id': url + '#contractor',
    url,
    name: row.name,
    identifier: {'@type': 'PropertyValue', propertyID: 'SEAI Number', value: id},
    ...(location && {location: {'@type': 'Place', name: location}}),
    ...(telephone && {telephone}),
    ...(contact?.email && {email: contact.email}),
    ...(counties.length && {areaServed: counties.map(name => ({'@type': 'AdministrativeArea', name}))}),
    ...(measures.length && {hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Measures Offered',
      itemListElement: measures.map(name => ({
        '@type': 'Offer', itemOffered: {'@type': 'Service', name},
      })),
    }}),
  };
  const measureList = measures.map(name => '<li>' + escape(name) + '</li>').join('');
  const details = [
    telephone && `<a href="tel:${escape(telephone)}">${escape(contact.phone || telephone)}</a>`,
    contact?.email && `<a href="mailto:${escape(contact.email)}">${escape(contact.email)}</a>`,
  ].filter(Boolean);
  const html = `<article id="card" class="business-card" data-contractor-id="${id}">
<div class="extended-intro">
<a href="business-card?id=${id}" class="extended-back">← Business Card</a>
<h1>${escape(row.name)}</h1>
${location ? '<p>' + escape(location) + '</p>' : ''}
<p>SEAI Number: ${id}</p>
${row.oneStopShop ? '<p>One Stop Shop</p>' : ''}
${counties.length ? '<p>Counties Served: ' + escape(counties.join(', ')) + '</p>' : ''}
</div>
${details.length ? '<section class="extended-section"><h2>Contact</h2><p>' + details.join(' · ') + '</p></section>' : ''}
${measures.length ? '<section class="extended-section"><h2>Measures Offered</h2><ul>' + measureList + '</ul></section>' : ''}
${row.checked ? '<p class="extended-checked">Last Checked: <time datetime="' + escape(row.checked) + '">' + escape(formatDate(row.checked)) + '</time></p>' : ''}
</article>`;
  const target = join(output, 'contractors', id);
  mkdirSync(target, {recursive: true});
  writeFileSync(join(target, 'index.html'), page({title: row.name, url, base: '../../', html, schema, interactive: true}));
  urls.push(url);
}

rows.sort((a, b) => a.name.localeCompare(b.name, 'en-IE'));
for (const row of rows) publishContractor(row);
const items = rows.map(row => `<li><a href="contractors/${row.id}/">${escape(row.name)}</a></li>`).join('\n');
writeFileSync(join(output, 'contractors/index.html'), page({
  title: 'Contractor Directory', url: directoryUrl, base: '../',
  html: '<article class="business-card"><header class="extended-intro"><h1>Contractor Directory</h1></header>'
    + '<section class="extended-section"><ul>' + items + '</ul></section></article>',
}));
const sitemap = home + 'sitemap.xml';
writeFileSync(join(output, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + urls.map(url => '  <url><loc>' + escape(url) + '</loc></url>').join('\n') + '\n</urlset>\n');
appendFileSync('dist/robots.txt', '\nSitemap: ' + sitemap + '\n');
console.log(`Generated structured data for the roadmap and ${rows.length} contractor pages`);
