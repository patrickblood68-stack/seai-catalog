import { qrcode } from './qrcode.mjs';
import { loadDirectory, contractorMeasures, element } from './directory.js';
import { renderExtendedCard } from './extended-card.js';

import { contacts } from './contractor-contacts.js';
import { companies } from './contractor-companies.js';

const card = document.querySelector('#card');
const query = new URLSearchParams(location.search);
const staticId = card.dataset.contractorId;
const id = staticId || query.get('id');
const profile = Boolean(staticId) || query.get('view') === 'profile';
const info = document.querySelector('#card-info');
const qrPanel = document.querySelector('#card-qr');
const status = document.querySelector('#card-status');
const heading = document.querySelector('#name');


function link(label, href, className) {
  const anchor = element('a', label, className);
  anchor.href = href;
  return anchor;
}

function cardUrl(view) {
  if (view) return new URL('contractors/' + encodeURIComponent(id) + '/', document.baseURI).href;
  const url = new URL('business-card', document.baseURI);
  url.searchParams.set('id', id);
  return url.href;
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
  const number = contact?.telephone || contact?.mobile;
  if (number) row.append(link(contact.phone || number, 'tel:' + number));
  if (number && registrationNumber) row.append(document.createTextNode(' · '));
  if (registrationNumber) row.append(document.createTextNode('SEAI No. ' + registrationNumber));
  if (row.hasChildNodes()) info.append(row);
  if (contact?.email) {
    const email = element('p', '', 'card-contact');
    email.append(link(contact.email, 'mailto:' + contact.email));
    info.append(email);
  }
}

function addCompanyDetails(contractorId) {
  const match = companies[contractorId];
  const details = element('section', '', 'card-company');
  details.append(element('h2', 'Company Details'));
  if (!match) {
    details.append(element('p', 'CRO Details Not Yet Matched'));
    info.append(details);
    return;
  }

  const confirmed = match.match === 'confirmed';
  details.append(element('p', confirmed ? match.name : 'Possible Match: ' + match.name));
  if (match.croNumber) {
    const label = confirmed ? 'CRO Number: ' : 'Possible Match CRO Number: ';
    details.append(element('p', label + match.croNumber));
  } else {
    details.append(element('p', 'CRO Number Unconfirmed'));
  }
  if (confirmed && match.status) details.append(element('p', 'Register Status: ' + match.status));
  if (confirmed && match.incorporatedOn) {
    details.append(element('p', 'Incorporated: ' + match.incorporatedOn));
  }
  const source = link('View SoloCheck Record ↗', match.url);
  source.target = '_blank';
  source.rel = 'noopener';
  const row = element('p', '');
  row.append(source);
  if (match.checkedOn) {
    const date = element('time', match.checkedOn);
    date.dateTime = match.checkedOn;
    row.append(document.createTextNode(' · Checked '), date);
  }
  details.append(row);
  info.append(details);
}

function showOverview(contractor, contact) {
  const measures = [...contractorMeasures(contractor).keys()];
  if (measures.length) heading.after(element('p', measures.join(' · '), 'card-summary'));
  addContact(contact, contractor.id);
  addCompanyDetails(contractor.id);

  const fullUrl = cardUrl('profile');
  const code = qrcode(0, 'M');
  code.addData(fullUrl);
  code.make();
  const image = element('img', '');
  image.alt = '';
  image.width = 224;
  image.height = 224;
  image.src = code.createDataURL(5, 20);
  const open = link('Open Extended Business Card', fullUrl, 'card-qr-link');
  open.target = '_blank';
  open.rel = 'noopener';
  open.prepend(image, element('span', 'Scan To Open The Card', 'card-scan-label'));
  qrPanel.append(open);
  qrPanel.hidden = false;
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
      if (status) status.textContent = 'Business Card unavailable.';
      return;
    }
    const contact = contacts[id];
    if (!staticId) document.title = contractor.name + ' | Home Retrofitting';
    if (profile) {
      renderExtendedCard(card, contractor, contact, cardUrl(), cardUrl('profile'));
    } else {
      addHeading(contractor, contact);
      showOverview(contractor, contact);
      status.remove();
    }
  } catch {
    if (status) status.textContent = 'Business Card unavailable. Please try again.';
  }
}

showCard();
