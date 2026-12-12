import { qrcode } from './qrcode.mjs';
import { contractorMeasures, counties, countiesServed, element, formatDate } from './directory.js';

const vectorPaths = {
  call: 'M6 3H3v3c0 8.3 6.7 15 15 15h3v-4l-5-2-2 2c-3-1-6-4-7-7l2-2-2-5Z',
  whatsapp: 'M21 11.6a9 9 0 0 1-13.4 7.9L3 21l1.5-4.5A9 9 0 1 1 21 11.6ZM8 7l1.5-.5 1.5 3-1 1a9 9 0 0 0 3 3l1-1 3 1.5-.5 1.5c-1.6 1.6-4.5 0-6.5-2S6.4 8.6 8 7Z',
  email: 'M3 5h18v14H3z M3 6l9 7 9-7',
  contact: 'M5 3h14v18H5z M3 7h3m-3 5h3m-3 5h3 M15 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z M9 17c0-4 8-4 8 0',
  download: 'M12 3v12m-5-5 5 5 5-5 M4 16v5h16v-5',
  share: 'M12 15V3m-4 4 4-4 4 4 M7 11H4v10h16V11h-3',
  facebook: 'M14 21v-8h3l.5-3H14V8c0-1 .5-2 2-2h2V3h-3c-3 0-5 2-5 5v2H7v3h3v8z',
  instagram: 'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M17 7h.01',
  linkedin: 'M4 10v10m0-16v.01 M10 20V10m0 4c0-5 9-5 9 0v6 M2 2h20v20H2z',
  ai: 'M10 3c0 4-2 6-6 7 4 1 6 3 6 7 1-4 3-6 7-7-4-1-6-3-7-7Z M18 15v6m-3-3h6 M19 3v4m-2-2h4',
  text: 'M3 4h18v13H9l-6 4z M7 9h10m-10 4h6',
  heat: 'M12 3v18m-8-4 16-10m-16 0 16 10 M9 5l3 2 3-2m-6 14 3-2 3 2',
  controls: 'M4 6h16M4 12h16M4 18h16 M9 4v4m7 2v4m-6 2v4',
  solar: 'M16 5a4 4 0 0 1 5 5 M16 1v2m6 1-1 1m1 6h2 M5 10h13l3 10H2z M8 10l-1 10m7-10 1 10M4 15h15',
  insulation: 'M3 10 12 3l9 7v11H3z M7 13h10m-10 4h10',
  windows: 'M4 4h16v16H4z M12 4v16M4 12h16',
  doors: 'M5 21h14M7 21V3h10v18m-3-9h.01',
  boiler: 'M7 3h10a2 2 0 0 1 2 2v14H5V5a2 2 0 0 1 2-2Z M8 8h8m-4 4v3 M8 19v2m8-2v2',
  pdf: 'M5 2h9l5 5v15H5z M14 2v6h5 M8 13h8m-8 4h6',
};
const measureInfo = {
  'Heat Pumps': ['heat', 'heat-pumps'],
  'Heating Controls': ['controls', 'heating-controls'],
  'Solar PV': ['solar', 'solar-pv'],
  'Solar Heating': ['solar', 'solar-thermal'],
  'Roof Insulation': ['insulation', 'insulation'],
  'Cavity Wall Insulation': ['insulation', 'insulation'],
  'External Wall Insulation': ['insulation', 'insulation'],
  'Dry-Lining Insulation': ['insulation', 'insulation'],
  Windows: ['windows', 'windows-and-doors'],
  Doors: ['doors', 'windows-and-doors'],
  'Gas Boilers': ['boiler', 'heating-controls'],
  'Oil Boilers': ['boiler', 'heating-controls'],
};
const topicLabels = {
  'ber-and-retrofit': 'BER & Retrofit Planning',
  'heat-pumps': 'Heat Pumps',
  'heating-controls': 'Heating Controls',
  'solar-pv': 'Solar PV',
  'solar-thermal': 'Solar Heating',
  insulation: 'Insulation',
  'windows-and-doors': 'Windows & Doors',
  ventilation: 'Ventilation',
  'ev-and-home-charging': 'EV & Home Charging',
};

function icon(name) {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  const path = document.createElementNS(namespace, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.7');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  path.setAttribute('d', vectorPaths[name]);
  svg.append(path);
  return svg;
}

function tile(label, iconName, href) {
  const item = element(href ? 'a' : 'span', '', 'extended-tile');
  item.append(icon(iconName), element('span', label));
  if (href) {
    item.href = href;
    if (/^(?:https?:\/\/|guides\/)/i.test(href)) {
      item.target = '_blank';
      item.rel = 'noopener';
    }
  }
  return item;
}

function action(label, iconName, href) {
  const item = tile(label, iconName, href);
  if (!href) {
    item.classList.add('extended-tile-unavailable');
    item.append(element('small', 'Unavailable'));
  }
  return item;
}

function vCardText(text) {
  return text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&');
}

function vCard(contractor, contact, url) {
  const name = vCardText(contractor.name);
  const fields = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + name + ';;;;', 'FN:' + name, 'ORG:' + name];
  if (contact.telephone) fields.push('TEL;TYPE=WORK,VOICE:' + contact.telephone);
  if (contact.mobile) fields.push('TEL;TYPE=WORK,CELL:' + contact.mobile);
  if (contact.email) fields.push('EMAIL;TYPE=WORK,INTERNET:' + vCardText(contact.email));
  fields.push('URL:' + url, 'END:VCARD', '');
  return new Blob([fields.join('\r\n')], {type: 'text/vcard;charset=utf-8'});
}

function downloadGraphic(contractor, contact, url) {
  const code = qrcode(0, 'M');
  code.addData(url);
  code.make();
  const moduleCount = code.getModuleCount();
  const pixels = 4;
  const matrix = Array.from({length: moduleCount}, (_, y) =>
    Array.from({length: moduleCount}, (_, x) => code.isDark(y, x)
      ? 'M' + (x * pixels) + ' ' + (y * pixels) + 'h4v4h-4z' : '').join('')
  ).join('');
  const escape = value => String(value)
    .replace(/[\u0000-\u001f\u007f-\u009f\ufffe\uffff]/g, '')
    .replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
    })[character]);
  const details = [contact?.location || contractor.locatedIn,
    'SEAI Number ' + contractor.id, contact?.phone, contact?.email].filter(Boolean);
  const labels = details.map((detail, index) =>
    '<text x="35" y="' + (145 + index * 36) + '">' + escape(detail) + '</text>').join('');
  const graphic = '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="320" viewBox="0 0 1000 320">'
    + '<rect width="1000" height="320" rx="22" fill="#ecf4ed"/>'
    + '<rect width="1000" height="64" rx="22" fill="#164f3a"/>'
    + '<text x="35" y="41" fill="white" font-family="sans-serif" font-weight="700" font-size="21">Home Retrofitting</text>'
    + '<g fill="#132d25" font-family="sans-serif" font-size="20">'
    + '<text x="35" y="108" font-size="28" font-weight="700">' + escape(contractor.name) + '</text>'
    + labels + '</g><rect x="735" y="85" width="' + (moduleCount * pixels + 32)
    + '" height="' + (moduleCount * pixels + 32) + '" fill="white"/>'
    + '<path transform="translate(751 101)" fill="#132d25" d="' + matrix + '"/></svg>';
  return new Blob([graphic], {type: 'image/svg+xml'});
}

function internationalPhone(value, location) {
  const clean = (value || '').trim().replace(/[\s().-]/g, '').replace(/^00/, '+');
  if (/^\+[1-9]\d{6,14}$/.test(clean)) return clean;
  if (/^(?:353|44)\d{8,10}$/.test(clean)) return '+' + clean;
  if (!/^0[1-9]\d{7,9}$/.test(clean)) return '';
  const northernCounties = /^(Antrim|Armagh|Derry|Down|Fermanagh|Tyrone)$/i;
  if (northernCounties.test(location || '')) return '+44' + clean.slice(1);
  return clean.startsWith('048') ? '+4428' + clean.slice(3) : '+353' + clean.slice(1);
}

function downloadAction(label, iconName, filename, makeBlob) {
  const button = element('button', '', 'extended-tile');
  button.type = 'button';
  button.append(icon(iconName), element('span', label));
  button.addEventListener('click', () => {
    const url = URL.createObjectURL(makeBlob());
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    try {
      link.click();
    } finally {
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    }
  });
  return button;
}

function contactActions(contractor, contact, url) {
  const actions = element('div', '', 'extended-grid');
  const name = contractor.name;
  const body = encodeURIComponent(name + ' · ' + url);
  const telephone = internationalPhone(contact?.telephone, contractor.locatedIn);
  const mobile = internationalPhone(contact?.mobile, contractor.locatedIn);
  const email = /^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(contact?.email || '') ? contact.email : '';
  const contactDetails = {telephone, mobile, email};
  const contacts = downloadAction('Save To Contacts', 'contact', 'contractor-' + contractor.id + '.vcf',
    () => vCard(contractor, contactDetails, url));
  const download = downloadAction('Download', 'download', 'contractor-' + contractor.id + '.svg',
    () => downloadGraphic(contractor, contact, url));
  const callNumber = telephone || mobile;
  const whatsapp = mobile && 'https://wa.me/' + mobile.slice(1);
  const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const sms = (appleMobile ? 'sms:&body=' : 'sms:?body=') + body;
  const ai = 'https://chatgpt.com/?q=' + encodeURIComponent(
    'Find publicly available information about ' + name + ' in ' + (contractor.locatedIn || 'Ireland')
    + ', contractor registration number ' + contractor.id + '. Cite sources and distinguish confirmed facts from claims.');
  actions.append(
    action('Call', 'call', callNumber && 'tel:' + callNumber),
    action('WhatsApp', 'whatsapp', whatsapp),
    action('Email', 'email', email && 'mailto:' + email),
    contacts, download,
    action('AI Search', 'ai', ai),
    action('Share On WhatsApp', 'whatsapp', 'https://wa.me/?text=' + body),
    action('Share By Text', 'text', sms),
    action('Share By Email', 'email', 'mailto:?subject=' + encodeURIComponent(name) + '&body=' + body),
    action('Facebook', 'facebook', contact?.facebook),
    action('Instagram', 'instagram', contact?.instagram),
    action('LinkedIn', 'linkedin', contact?.linkedin),
  );
  return actions;
}

async function showResources(container, contractor, county, measures) {
  const status = element('p', 'Loading PDF Resources…', 'extended-status');
  status.setAttribute('role', 'status');
  container.append(element('h2', 'Useful Resources For ' + (county ? 'County ' + county : 'Your County')), status);
  if (!county) {
    status.textContent = 'County resources are unavailable for this contractor.';
    return;
  }
  const topics = new Set(['ber-and-retrofit', ...measures.map(measure => measureInfo[measure]?.[1]).filter(Boolean)]);
  try {
    const response = await fetch(new URL('./guides/' + county.toLowerCase() + '/index.json', import.meta.url));
    if (!response.ok) throw new Error('County resources unavailable');
    const entries = await response.json();
    for (const [topic, label] of Object.entries(topicLabels)) {
      if (!contractor.oneStopShop && !topics.has(topic)) continue;
      const guides = entries.filter(entry => entry.topic === topic);
      if (!guides.length) continue;
      const grid = element('div', '', 'extended-grid extended-pdfs');
      for (const guide of guides) {
        const item = tile(guide.title, 'pdf', 'guides/' + guide.file);
        item.append(element('small', 'PDF'));
        grid.append(item);
      }
      container.append(element('h3', label), grid);
    }
    status.remove();
  } catch {
    status.textContent = 'PDF resources could not load. Please try again.';
  }
}

export function renderExtendedCard(card, contractor, contact, overviewUrl, profileUrl) {
  const measures = [...contractorMeasures(contractor).keys()];
  const location = contractor.locatedIn?.replace(/^Co\.?\s+/i, '').replace(/^Dublin\s.+$/i, 'Dublin');
  const county = counties.find(name => name.toLowerCase() === location?.toLowerCase());
  const back = element('a', '← Business Card', 'extended-back');
  back.href = overviewUrl;
  const intro = element('div', '', 'extended-intro');
  intro.append(back, element('h1', contractor.name),
    element('p', contact?.location || contractor.locatedIn || ''),
    element('p', 'SEAI Number: ' + contractor.id));
  if (contractor.oneStopShop) intro.append(element('p', 'One Stop Shop'));
  const listedCounties = countiesServed(contractor.serviceAreas);
  if (listedCounties.length) intro.append(element('p', 'Counties Served: ' + listedCounties.join(', ')));

  const actions = element('section', '', 'extended-section');
  actions.append(element('h2', 'Contact & Share'), contactActions(contractor, contact, profileUrl));

  const services = element('section', '', 'extended-section');
  services.append(element('h2', 'Measures Offered'));
  const grid = element('div', '', 'extended-grid');
  for (const measure of measures) grid.append(tile(measure, measureInfo[measure]?.[0] || 'controls'));
  services.append(grid);

  const resources = element('section', '', 'extended-section');
  card.classList.add('extended-card');
  card.replaceChildren(intro, actions, services, resources);
  if (contractor.checked) {
    const date = element('time', formatDate(contractor.checked));
    date.dateTime = contractor.checked;
    const checked = element('p', 'Last Checked: ', 'extended-checked');
    checked.append(date);
    card.append(checked);
  }
  void showResources(resources, contractor, county, measures);
}
