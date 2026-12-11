import { loadDirectory, contractorDetails, element } from './directory.js';

const id = new URLSearchParams(location.search).get('id');
const card = document.querySelector('#card');
const status = document.querySelector('#card-status');
const heading = document.querySelector('#name');

function vCardText(text) {
  return text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&');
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
    status.remove();
    heading.textContent = contractor.name;
    document.title = contractor.name + ' | Home Retrofitting';
    contractorDetails(card, contractor);
    const name = vCardText(contractor.name);
    const contact = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + name + ';;;;', 'FN:' + name, 'ORG:' + name];
    if (id === '14466') {
      contact.push('TEL;TYPE=WORK,VOICE:+353749370304', 'EMAIL;TYPE=WORK,INTERNET:mullinrenewables@gmail.com');
      const phone = element('a', '074 937 0304');
      phone.href = 'tel:+353749370304';
      const email = element('a', 'mullinrenewables@gmail.com');
      email.href = 'mailto:mullinrenewables@gmail.com';
      const row = element('p', '');
      row.append(phone, document.createTextNode(' · '), email);
      card.append(row);
    }
    contact.push('URL:' + location.href, 'END:VCARD', '');
    const file = new Blob([contact.join('\r\n')], {type: 'text/vcard;charset=utf-8'});
    const link = element('a', 'Download Business Card', 'button');
    link.href = URL.createObjectURL(file);
    link.download = 'contractor-' + id + '.vcf';
    card.append(link);
  } catch {
    status.textContent = 'Business Card unavailable. Please try again.';
  }
}

showCard();
