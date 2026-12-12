export const coverage = {
  Dublin: ['Dublin'],
  'Leinster (Excluding Dublin)': 'Carlow Kildare Kilkenny Laois Longford Louth Meath Offaly Westmeath Wexford Wicklow'.split(' '),
  Connacht: 'Galway Leitrim Mayo Roscommon Sligo'.split(' '),
  Munster: 'Clare Cork Kerry Limerick Tipperary Waterford'.split(' '),
  Ulster: 'Cavan Donegal Monaghan'.split(' '),
};

export const counties = Object.values(coverage).flat().sort();
const areaKey = name => name.trim().replace(/\s+/g, ' ').toLowerCase();
const countiesByArea = new Map([
  ...counties.map(county => [areaKey(county), [county]]),
  ...Object.entries(coverage).map(([region, matches]) => [areaKey(region), matches]),
]);

export function countiesServed(serviceAreas) {
  return [...new Set(serviceAreas.flatMap(area => countiesByArea.get(areaKey(area)) || []))].sort();
}

export function loadDirectory() {
  return fetch(new URL('./contractors.json', import.meta.url)).then(response => {
    if (!response.ok) throw new Error('Directory unavailable');
    return response.json();
  });
}

const dateFormatter = new Intl.DateTimeFormat('en-IE', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

export function formatDate(value) {
  const date = new Date(value + 'T00:00:00Z');
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

export function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

const measureBadges = [
  [/heat pump/i, 'Heat Pumps', '♨'],
  [/solar pv|solar photovoltaic/i, 'Solar PV', '☀'],
  [/solar heating|solar thermal/i, 'Solar Heating', '☀'],
  [/heating controls upgrade only/i, 'Heating Controls', '☷'],
  [/gas boiler/i, 'Gas Boilers', '♨'],
  [/oil boiler/i, 'Oil Boilers', '♨'],
  [/^cavity$/i, 'Cavity Wall Insulation', '▧'],
  [/external insulation/i, 'External Wall Insulation', '▧'],
  [/dry-lining insulation/i, 'Dry-Lining Insulation', '▧'],
  [/roof insulation/i, 'Roof Insulation', '⌂'],
  [/external windows/i, 'Windows', '⊞'],
  [/external doors/i, 'Doors', '▯'],
];

const measureAcronyms = new Set(['ber', 'dcn', 'dcv', 'ev', 'mvhr', 'pv', 'ufh']);

function measureTitle(text) {
  return text.replace(/\b[A-Za-z]+\b/g, word => {
    const lower = word.toLowerCase();
    if (measureAcronyms.has(lower)) return word.toUpperCase();
    return word[0].toUpperCase() + word.slice(1);
  });
}

export function contractorMeasures(contractor) {
  const badges = new Map();

  for (const measure of contractor.measures) {
    const [, label, symbol] = measureBadges.find(([pattern]) => pattern.test(measure))
      || [null, measureTitle(measure), '•'];
    badges.set(label, symbol);
  }
  return badges;
}

export function contractorDetails(container, contractor) {
  const number = element('p', 'SEAI Number: ' + contractor.id);
  const title = element('h3', 'Measures Offered');
  const list = element('ul', '', 'measure-badges');
  list.setAttribute('role', 'list');
  for (const [label, symbol] of contractorMeasures(contractor)) {
    const badge = element('li', '', 'measure-badge');
    const icon = element('span', symbol, 'measure-icon');
    icon.setAttribute('aria-hidden', 'true');
    badge.append(icon, element('span', label));
    list.append(badge);
  }
  container.append(number, title, list);
}
