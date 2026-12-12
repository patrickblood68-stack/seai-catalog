import { routing } from './routing.js';
import { counties, countiesServed, loadDirectory, contractorDetails, element } from './directory.js';

const form = document.querySelector('#search');
const eircode = document.querySelector('#eircode');
const county = document.querySelector('#county');
const countyLabel = document.querySelector('#county-label');
const status = document.querySelector('#status');
const resultArea = document.querySelector('#result-area');
const results = document.querySelector('#results');
const more = document.querySelector('#more');
const voice = document.querySelector('#voice');
const voiceStatus = document.querySelector('#voice-status');
const pageSize = 24;
let directory;
let request = 0;
let matches = [];
let displayed = 0;

function countyOptions(suggested = []) {
  county.length = 1;
  county.firstElementChild.textContent = 'Select A County';
  if (!suggested.length) {
    county.append(...counties.map(name => new Option(name)));
    return;
  }
  const nearby = element('optgroup', '');
  nearby.label = 'Suggested Counties';
  nearby.append(...suggested.map(name => new Option(name)));
  const others = element('optgroup', '');
  others.label = 'Other Counties';
  others.append(...counties.filter(name => !suggested.includes(name)).map(name => new Option(name)));
  county.append(nearby, others);
}

function clearResults() {
  request++;
  matches = [];
  displayed = 0;
  resultArea.hidden = true;
  more.hidden = true;
  results.replaceChildren();
}

function createTile(contractor) {
  const tile = element('details', '', 'tile');
  const summary = element('summary', '');
  const icon = element('span', '⌂', 'tile-icon');
  icon.setAttribute('aria-hidden', 'true');
  summary.append(icon, element('span', contractor.name));
  const body = element('div', '', 'tile-body');
  contractorDetails(body, contractor);
  const link = element('a', 'View Business Card ↗', 'button');
  link.href = '/c/home-retrofitting/business-card.html?id=' + encodeURIComponent(contractor.id);
  link.target = '_blank';
  link.rel = 'noopener';
  body.append(link);
  tile.append(summary, body);
  return tile;
}

function appendPage() {
  const tiles = matches.slice(displayed, displayed + pageSize).map(createTile);
  results.append(...tiles);
  displayed += tiles.length;
  more.hidden = displayed >= matches.length;
  return tiles[0];
}

async function findContractors(name) {
  clearResults();
  status.textContent = '';
  if (!name) return;
  const current = request;
  status.textContent = 'Finding Contractors…';
  try {
    directory ||= loadDirectory().catch(error => {
      directory = undefined;
      throw error;
    });
    const data = await directory;
    if (current !== request) return;
    const local = entry => (entry.locatedIn || '').replace(/^Co /, '').replace(/^Dublin .*/, 'Dublin') === name;
    matches = data.filter(entry => countiesServed(entry.serviceAreas).includes(name));
    matches.sort((a, b) => Number(local(b)) - Number(local(a)) || a.name.localeCompare(b.name, 'en-IE'));
    status.textContent = matches.length
      ? matches.length.toLocaleString('en-IE') + ' Contractors Serving ' + name
      : 'No Contractors Found For ' + name;
    if (matches.length) {
      resultArea.hidden = false;
      appendPage();
    }
  } catch {
    if (current === request) status.textContent = 'The directory could not load. Please try again.';
  }
}

function normalise(value) {
  return value.toUpperCase().replace(/O/g, '0').replace(/[\s-]/g, '');
}

function validCode(value) {
  return /^(?:[AC-FHKNPRTV-Y]\d{2}|D6W)[0-9AC-FHKNPRTV-Y]{4}$/.test(value);
}

countyOptions();
county.addEventListener('change', () => findContractors(county.value));
eircode.addEventListener('input', () => {
  eircode.removeAttribute('aria-invalid');
  countyLabel.textContent = 'Or Choose Your County';
  countyOptions();
  clearResults();
  status.textContent = '';
});
more.addEventListener('click', () => appendPage()?.querySelector('summary').focus());
form.addEventListener('submit', event => {
  event.preventDefault();
  clearResults();
  const code = normalise(eircode.value);
  const suggested = routing[code.slice(0, 3)];
  if (!validCode(code) || !suggested) {
    countyOptions();
    countyLabel.textContent = 'Or Choose Your County';
    eircode.setAttribute('aria-invalid', 'true');
    status.textContent = 'Enter a seven-character Eircode or choose your county below the search bar.';
    eircode.focus();
    return;
  }
  eircode.removeAttribute('aria-invalid');
  eircode.value = code.slice(0, 3) + ' ' + code.slice(3);
  countyOptions(suggested);
  if (suggested.length > 1) {
    countyLabel.textContent = 'Confirm Your County';
    status.textContent = 'This postal area spans county lines. Choose your county to see contractors.';
    county.focus();
    return;
  }
  countyLabel.textContent = 'Your County';
  county.value = suggested[0];
  findContractors(suggested[0]);
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const digits = {
  zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
  six: '6', seven: '7', eight: '8', nine: '9',
};
const spokenLetters = {
  ay: 'A', bee: 'B', see: 'C', dee: 'D', ee: 'E', eff: 'F', aitch: 'H',
  kay: 'K', en: 'N', pee: 'P', ar: 'R', tee: 'T', vee: 'V', doubleyou: 'W',
  ex: 'X', why: 'Y', alfa: 'A', alpha: 'A', bravo: 'B', charlie: 'C',
  delta: 'D', echo: 'E', foxtrot: 'F', hotel: 'H', kilo: 'K', november: 'N',
  papa: 'P', romeo: 'R', tango: 'T', victor: 'V', whiskey: 'W', whisky: 'W',
  xray: 'X', yankee: 'Y',
};

function transcribe(value) {
  const words = value.toLowerCase().replace(/double[\s-]+[uw]\b/g, 'doubleyou').replace(/x[\s-]+ray\b/g, 'xray').match(/[a-z0-9]+/g) || [];
  return normalise(words.map(word => digits[word] || spokenLetters[word] || word).join(''));
}

if (!SpeechRecognition) {
  voice.addEventListener('click', () => {
    voiceStatus.textContent = 'Voice Search is unavailable in this browser. Type your Eircode or choose a county.';
    eircode.focus();
  });
} else {
  const recognition = new SpeechRecognition();
  recognition.lang = 'en-IE';
  recognition.maxAlternatives = 5;
  recognition.interimResults = false;
  let listening = false;
  voice.addEventListener('click', () => {
    if (listening) {
      recognition.abort();
      voiceStatus.textContent = '';
      return;
    }
    try {
      recognition.start();
      listening = true;
      voice.setAttribute('aria-pressed', 'true');
      voiceStatus.textContent = 'Listening. Say the letters and numbers of your Eircode.';
    } catch {
      voiceStatus.textContent = 'Voice Search could not start. You can type your Eircode.';
    }
  });
  recognition.onend = () => {
    listening = false;
    voice.setAttribute('aria-pressed', 'false');
    if (voiceStatus.textContent.startsWith('Listening')) voiceStatus.textContent = 'No Eircode heard. Try again or type your Eircode.';
  };
  recognition.onerror = event => {
    if (event.error !== 'aborted') voiceStatus.textContent = 'Voice Search could not hear your Eircode. Try again or type it.';
  };
  recognition.onresult = event => {
    const finalResults = Array.from(event.results || []).filter(result => result.isFinal);
    if (!finalResults.length) return;
    const phrases = finalResults.reduce((prefixes, result) =>
      prefixes.flatMap(prefix => Array.from(result, alternative => prefix + ' ' + alternative.transcript))
        .slice(0, recognition.maxAlternatives), ['']);
    const alternatives = phrases.map(transcribe);
    const code = alternatives.find(value => validCode(value) && routing[value.slice(0, 3)]);
    if (!code) {
      voiceStatus.textContent = 'Could not recognise a full Eircode. Try again or type it.';
      return;
    }
    voiceStatus.textContent = '';
    eircode.value = code;
    form.requestSubmit();
  };
}
