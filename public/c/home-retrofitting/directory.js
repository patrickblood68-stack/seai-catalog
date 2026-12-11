export const coverage = {
  Dublin: ['Dublin'],
  'Leinster (Excluding Dublin)': 'Carlow Kildare Kilkenny Laois Longford Louth Meath Offaly Westmeath Wexford Wicklow'.split(' '),
  Connacht: 'Galway Leitrim Mayo Roscommon Sligo'.split(' '),
  Munster: 'Clare Cork Kerry Limerick Tipperary Waterford'.split(' '),
  Ulster: 'Cavan Donegal Monaghan'.split(' '),
};

export function loadDirectory() {
  return fetch(new URL('./contractors.json', import.meta.url)).then(response => {
    if (!response.ok) throw new Error('Directory unavailable');
    return response.json();
  });
}

export function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function contractorDetails(container, contractor) {
  const number = element('p', 'SEAI Number: ' + contractor.id);
  const title = element('h3', 'Measures Offered');
  const list = element('ul', '');
  for (const measure of contractor.measures) {
    list.append(element('li', measure.replace(/\b[a-z]/g, letter => letter.toUpperCase())));
  }
  container.append(number, title, list);
}
