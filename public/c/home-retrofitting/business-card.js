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

function showProfile(contractor, contact) {
  addContact(contact);
  contractorDetails(info, contractor);
  const counties = [...new Set(contractor.serviceAreas.flatMap(area => coverage[area] || []))].sort();
  if (counties.length) {
    info.append(element('h3', 'Counties Served'), element('p', counties.join(', ')));
  }
  const actions = element('div', '', 'card-actions');
  actions.append(downloadCard(contractor, contact), link('Back To Business Card', cardUrl()));
  info.append(actions);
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
