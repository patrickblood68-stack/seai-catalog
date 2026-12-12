import { qrcode } from './qrcode.mjs';
import { loadDirectory, element, formatDate } from './directory.js';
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
  details.append(element('p', confirmed ? match.name : 'Possible Match: ' + match.name, 'card-company-name'));
  const facts = element('dl', '', 'card-company-facts');
  const address = match.registeredAddress;
  const shared = match.sharedEircode;
  const rows = [
    [confirmed ? 'CRO Company Number' : 'Possible Match CRO Company Number', match.croNumber || 'Unconfirmed'],
    ['Register Status', match.status],
    ['Registered Trading Name', match.businessName],
    ['Trading Name Registration Number', match.businessNameNumber],
    ['Incorporated', match.incorporatedOn && formatDate(match.incorporatedOn)],
    [address?.completeness === 'partial' ? 'Partial Registered Address' : 'Registered Address', address?.text],
    ['Shareholders', match.shareholders],
    ['Other Irish Directorships', match.otherDirectorships],
    ['Other Companies Now Closed', match.otherCompaniesClosed],
    ['Other Companies At The Same Eircode', shared && (shared.qualifier === 'at_least' ? 'At Least ' : '') + shared.count],
  ];
  for (const [label, value] of rows) {
    if (value === undefined || value === null || value === '') continue;
    facts.append(element('dt', label), element('dd', String(value)));
  }
  details.append(facts);
  if (match.researchNote) {
    const note = element('p', '', 'card-company-note');
    note.append(element('strong', 'Research Note. '), document.createTextNode(match.researchNote));
    details.append(note);
  }
  if (match.excerpt) {
    const excerpt = element('blockquote', '', 'card-company-excerpt');
    excerpt.cite = match.url;
    excerpt.append(element('p', '“' + match.excerpt + '”'),
      element('cite', 'SoloCheck Excerpt' + (match.excerptReadOn ? ' · Read ' + formatDate(match.excerptReadOn) : '')));
    details.append(excerpt);
  }
  const source = link('View SoloCheck Record ↗', match.url);
  source.target = '_blank';
  source.rel = 'noopener';
  const row = element('p', '');
  row.append(source);
  if (match.checkedOn) {
    const date = element('time', formatDate(match.checkedOn));
    date.dateTime = match.checkedOn;
    row.append(document.createTextNode(' · Checked '), date);
  }
  details.append(row);
  if (match.croSource) {
    const attribution = element('p', '');
    const cro = link('CRO Company Records ↗', match.croSource);
    cro.target = '_blank';
    cro.rel = 'noopener';
    attribution.append(cro, document.createTextNode(' · Irish Public Sector Data, CC BY 4.0'));
    details.append(attribution);
  }
  info.append(details);
}

function showOverview(contractor) {
  info.append(element('p', 'SEAI Number: ' + contractor.id, 'card-contact'));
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
      showOverview(contractor);
      status.remove();
    }
  } catch {
    if (status) status.textContent = 'Business Card unavailable. Please try again.';
  }
}

showCard();
