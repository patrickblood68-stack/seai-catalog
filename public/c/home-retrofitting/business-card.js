import { qrcode } from './qrcode.mjs';
import { coverage, loadDirectory, contractorDetails, contractorMeasures, element } from './directory.js';

const query = new URLSearchParams(location.search);
const id = query.get('id');
const profile = query.get('view') === 'profile';
const card = document.querySelector('#card');
const info = document.querySelector('#card-info');
const qrPanel = document.querySelector('#card-qr');
const status = document.querySelector('#card-status');
const heading = document.querySelector('#name');

const contacts = {
  '14466': {
    initials: 'JM',
    location: 'Malin Head, Co. Donegal',
    phone: '074 937 0304',
    telephone: '+353749370304',
    email: 'mullinrenewables@gmail.com',
  },
};

function link(label, href, className) {
  const anchor = element('a', label, className);
  anchor.href = href;
  return anchor;
}

function cardUrl(view) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('id', id);
  if (view) url.searchParams.set('view', view);
  return url.href;
}

function vCardText(text) {
  return text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&');
}

function downloadCard(contractor, contact) {
  const name = vCardText(contractor.name);
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + name + ';;;;', 'FN:' + name, 'ORG:' + name];
  if (contact) {
    lines.push('TEL;TYPE=WORK,VOICE:' + contact.telephone, 'EMAIL;TYPE=WORK,INTERNET:' + contact.email);
  }
  lines.push('URL:' + cardUrl('profile'), 'END:VCARD', '');
  const file = new Blob([lines.join('\r\n')], {type: 'text/vcard;charset=utf-8'});
  const download = link('Download Contact Card', URL.createObjectURL(file), 'button');
  download.download = 'contractor-' + id + '.vcf';
  return download;
}

function addHeading(contractor, contact) {
  const initials = contact?.initials || contractor.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  const mark = element('span', initials, 'card-initials');
  mark.setAttribute('aria-hidden', 'true');
  info.prepend(mark);
  heading.textContent = contractor.name;
  if (id === '14466') {
    heading.replaceChildren(document.createTextNode('Jim Mullin'), element('span', 'Plumbing & Heating'));
  }
  const place = contact?.location || contractor.locatedIn;
  if (place) info.append(element('p', place, 'card-location'));
}

function addContact(contact, registrationNumber) {
  const row = element('p', '', 'card-contact');
  if (contact) row.append(link(contact.phone, 'tel:' + contact.telephone));
  if (contact && registrationNumber) row.append(document.createTextNode(' · '));
  if (registrationNumber) row.append(document.createTextNode('SEAI No. ' + registrationNumber));
  if (row.hasChildNodes()) info.append(row);
  if (contact) {
    const email = element('p', '', 'card-contact');
    email.append(link(contact.email, 'mailto:' + contact.email));
    info.append(email);
  }
}

function showOverview(contractor, contact) {
  const measures = [...contractorMeasures(contractor).keys()];
  if (measures.length) heading.after(element('p', measures.join(' · '), 'card-summary'));
  addContact(contact, contractor.id);

  const fullUrl = cardUrl('profile');
  const code = qrcode(0, 'M');
  code.addData(fullUrl);
  code.make();
  const image = element('img', '');
  image.alt = '';
  image.width = 224;
  image.height = 224;
  image.src = code.createDataURL(5, 20);
  const open = link('Open Full Contractor Profile', fullUrl, 'card-qr-link');
  open.prepend(image, element('span', 'Scan To Open The Card', 'card-scan-label'));
  qrPanel.append(open);
  qrPanel.hidden = false;
}

const photos = {
  'Heat Pumps': 'heat-pumps.webp',
  'Heating Controls': 'heating-controls.webp',
  'Solar PV': 'solar-pv.webp',
  'Solar Heating': 'solar-heating.webp',
  'Roof Insulation': 'roof-insulation.webp',
  'Cavity Wall Insulation': 'cavity-insulation.webp',
  'External Wall Insulation': 'external-insulation.webp',
  'Dry-Lining Insulation': 'dry-lining.webp',
  Windows: 'windows.webp',
  Doors: 'doors.webp',
  'Gas Boilers': 'gas-boilers.webp',
  'Oil Boilers': 'oil-boilers.webp',
};

const donegalGuides = {
  'Heat Pumps': [
    ['Heat Pumps In Donegal', '05-heat-pumps-donegal.pdf'],
    ['Heat Pump Grant Application Guide', '06-heat-pump-grant-application-process.pdf'],
  ],
  'Heating Controls': [
    ['Heating Controls In Donegal', '05-heating-controls-donegal.pdf'],
    ['Heating Controls Grants And Financing', '06-heating-controls-grant-green-financing.pdf'],
  ],
};

function servicePhoto(measure) {
  const figure = element('figure', '', 'profile-photo');
  const image = element('img', '');
  image.src = 'photos/' + photos[measure];
  image.alt = '';
  image.width = 360;
  image.height = 270;
  figure.append(image, element('figcaption', measure));
  return figure;
}

function showProfile(contractor, contact) {
  const measures = [...contractorMeasures(contractor).keys()];
  const counties = [...new Set(contractor.serviceAreas.flatMap(area => coverage[area] || []))].sort();
  const summary = element('div', '', 'profile-summary');
  const featured = contractor.oneStopShop ? ['Heat Pumps'] : measures.filter(measure => photos[measure]);
  const sidebar = element('aside', '', 'profile-sidebar');
  const facts = element('section', '', 'profile-facts');

  facts.append(element('h2', 'At A Glance'));
  if (contractor.oneStopShop) facts.append(element('p', 'One Stop Shop'));
  if (counties.length) {
    facts.append(element('h3', 'Counties Served'), element('p', counties.join(', ')));
  }
  if (contact) {
    const phone = element('p', '');
    phone.append(link(contact.phone, 'tel:' + contact.telephone));
    const email = element('p', '');
    email.append(link(contact.email, 'mailto:' + contact.email));
    facts.append(phone, email);
  }
  if (featured.length) sidebar.append(servicePhoto(featured[0]));
  sidebar.append(facts);
  summary.append(sidebar, info);
  card.querySelector('.card-content').prepend(summary);

  const actions = element('div', '', 'card-actions');
  if (contact) {
    actions.append(link('Call Now', 'tel:' + contact.telephone, 'button'),
      link('Email Contractor', 'mailto:' + contact.email, 'share-button'));
  }
  actions.append(downloadCard(contractor, contact), link('Back To Business Card', cardUrl(), 'share-button'));
  info.append(actions);

  const body = encodeURIComponent(contractor.name + ' · ' + cardUrl('profile'));
  const share = element('nav', '', 'profile-share');
  share.setAttribute('aria-label', 'Share Contractor Profile');
  share.append(
    link('WhatsApp', 'https://wa.me/?text=' + body, 'share-button'),
    link('Share By Text', 'sms:' + (/iPad|iPhone|iPod/.test(navigator.userAgent) ? '&' : '?') + 'body=' + body, 'share-button'),
    link('Share By Email', 'mailto:?subject=' + encodeURIComponent(contractor.name) + '&body=' + body, 'share-button'),
  );
  info.append(share);
  const detailsPanel = element('div', '', 'profile-details');
  card.querySelector('.card-content').append(detailsPanel);
  if (featured.length > 1) {
    const gallery = element('div', '', 'profile-gallery');
    gallery.append(...featured.slice(1).map(servicePhoto));
    detailsPanel.append(element('h2', 'Services'), gallery);
  }

  if (contractor.locatedIn === 'Donegal') {
    const guides = measures.flatMap(measure => donegalGuides[measure] || []);
    if (guides.length) {
      const links = element('div', '', 'profile-guides');
      for (const [label, file] of guides) {
        links.append(link(label + ' (PDF)', 'guides/' + file));
      }
      detailsPanel.append(element('h2', 'Donegal Home Energy Guides'), links);
    }
  }

  const details = element('section', '', 'profile-measures');
  contractorDetails(details, contractor);
  detailsPanel.append(details);
  if (contractor.checked) {
    const checked = element('p', 'Last Checked: ', 'profile-checked');
    const date = element('time', contractor.checked);
    date.dateTime = contractor.checked;
    checked.append(date);
    detailsPanel.append(checked);
  }
}

async function showCard() {
  if (!id || !/^\d+$/.test(id)) {
    status.textContent = 'Choose a contractor in the directory to open their Business Card.';
    return;
  }
  try {
    const contractors = await loadDirectory();
    const contractor = contractors.find(entry => entry.id === id);
    if (!contractor) {
      status.textContent = 'Business Card unavailable.';
      return;
    }
    const contact = contacts[id];
    card.classList.toggle('full-profile', profile);
    document.title = contractor.name + ' | Home Retrofitting';
    addHeading(contractor, contact);
    if (profile) showProfile(contractor, contact);
    else showOverview(contractor, contact);
    status.remove();
  } catch {
    status.textContent = 'Business Card unavailable. Please try again.';
  }
}

showCard();
