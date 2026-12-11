const $ = id => document.getElementById(id);
const regions = {
  Connacht: 'Galway Leitrim Mayo Roscommon Sligo',
  Ulster: 'Cavan Donegal Monaghan',
  Munster: 'Clare Cork Kerry Limerick Tipperary Waterford',
  'Leinster (Excluding Dublin)': 'Carlow Kildare Kilkenny Laois Longford Louth Meath Offaly Westmeath Wexford Wicklow'
};
const routing = {
  Carlow:'R93', Cavan:'H12 H14 H16 A82', Clare:'V14 V15 V94 V95', Cork:'P12 P14 P17 P24 P25 P31 P32 P36 P43 P47 P51 P56 P61 P67 P72 P75 P81 P85 T12 T23 T34 T45 T56', Donegal:'F92 F93 F94', Dublin:'D6W A41 A42 A45 A94 A96 K32 K34 K36 K45 K56 K67 K78', Galway:'H53 H54 H62 H65 H71 H91', Kerry:'V23 V31 V92 V93', Kildare:'R14 R51 R56 W12 W23 W34 W91', Kilkenny:'R95 E32', Laois:'R32 R14', Leitrim:'N41 F91', Limerick:'V35 V42 V94', Longford:'N39', Louth:'A91 A92 A81', Mayo:'F12 F23 F26 F28 F31 F35', Meath:'A82 A83 A84 A85 A86 C15 A92 W23', Monaghan:'H18 H23 A75 A81', Offaly:'R35 R42 R45', Roscommon:'F42 F45 F52 N37', Sligo:'F56 F91', Tipperary:'E21 E25 E32 E34 E41 E45 E53 E91', Waterford:'X35 X42 X91 P36', Westmeath:'N37 N91 N39', Wexford:'Y14 Y21 Y25 Y34 Y35', Wicklow:'A63 A67 A98 Y14 W91'
};
const counties = Object.keys(routing);
const publishedCards = {
  '17297': '/c/seai-17297/',
  '14466': '/contractors/jim-mullin-plumbing-heating-14466/'
};
const groups = list => [...new Set(list.map(text => {
  if (/heat pump/i.test(text)) return 'Heat Pumps';
  if (/cavity|dry.lining|external wall/i.test(text)) return 'Wall Insulation';
  return text;
}))].sort();
const data = fetch('contractors.json').then(response => {
  if (!response.ok) throw new Error('Contractor data unavailable');
  return response.json();
});
let matches = [], limit = 24;
const node = (tag,text) => {const e=document.createElement(tag); if(text) e.textContent=text; return e;};
const option = (value,label=value) => new Option(label,value);
function chooseCounty(suggested, message) {
  $('county-field').hidden = false;
  $('county').replaceChildren(option('', 'Choose a county'), ...[...new Set([...suggested,...counties])].map(c=>option(c)));
  $('status').textContent = message;
}
function cardUrl(id) {
  if (Object.hasOwn(publishedCards, id)) return publishedCards[id];
  const url = new URL(location.href);
  url.hash = '';
  url.searchParams.set('contractor', id);
  return url.href;
}
async function showCard(id) {
  if (Object.hasOwn(publishedCards, id)) {
    location.replace(publishedCards[id]);
    return;
  }
  const record = (await data).contractors.find(x=>String(x.id)===String(id));
  if (!record) return;
  const image=node('img'); image.src='cottage.webp';image.alt='Illustrative Irish cottage';
  const heading=node('h2',record.name);
  const title=node('p','SEAI Registration '+record.id+' · '+record.locatedIn);
  const services=node('p',groups(record.measures).join(' · '));
  const link=node('a','Open or share this card');link.href=cardUrl(id);
  $('card-content').replaceChildren(heading,image,title,services,link);
  if (!$('card').open) $('card').showModal();
}
function render() {
  const filtered=matches.filter(c=>!$('service').value||groups(c.measures).includes($('service').value));
  $('results-title').textContent=filtered.length+' contractors found';
  const cards=$('cards');
  while(cards.children.length>Math.min(limit,filtered.length)) cards.lastChild.remove();
  for(const record of filtered.slice(cards.children.length,limit)) {
    const details=node('details');
    const body=node('div');
    const link=node('a','Business Card');link.href=cardUrl(record.id);
    link.addEventListener('click',event=>{if(!Object.hasOwn(publishedCards, record.id)&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){event.preventDefault();showCard(record.id);}});
    body.append(node('p',record.locatedIn+' · SEAI Registration '+record.id),node('p',groups(record.measures).join(' · ')),link);
    details.append(node('summary',record.name),body);cards.append(details);
  }
  $('more').hidden=limit>=filtered.length;
}
async function search(county,key) {
  const snapshot=await data;
  const region=county==='Dublin'?'Dublin':Object.keys(regions).find(name=>regions[name].split(' ').includes(county));
  const district = c => county==='Dublin' && /^D(?:\d{2}|6W)$/.test(key) && c.locatedIn.toUpperCase().replace(/\s/g,'') === 'DUBLIN'+key.slice(1).replace(/^0/,'');
  const local=c=>c.locatedIn===county||(county==='Dublin'&&/^Dublin\b/.test(c.locatedIn));
  const rank=c=>district(c)?0:local(c)?1:2;
  matches=snapshot.contractors.filter(c=>local(c)||c.serviceAreas.includes(region)).sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'en-IE'));
  $('snapshot').textContent='Showing contractors based in '+county+' or listing the wider service region. Register snapshot checked '+snapshot.checked+'. Confirm coverage for your address.';
  $('service').replaceChildren(option('','All services'),...groups(matches.flatMap(c=>c.measures)).map(s=>option(s)));
  limit=24;$('cards').replaceChildren();$('results').hidden=false;render();
}
$('search').addEventListener('submit',async event=>{
  event.preventDefault();
  const code=$('eircode').value.toUpperCase().replace(/\s/g,'');
  const key=code.slice(0,3);
  const exact=/^(?:[AC-FHKNPRTV-Y]\d{2}|D6W)(?:[0-9AC-FHKNPRTV-Y]{4})?$/;
  try {
    if($('county').value){$('status').textContent='';await search($('county').value,key);return;}
    if(!exact.test(code)){chooseCounty([],'Enter a three-character routing key or a full Eircode, or choose your county.');return;}
    const candidates=counties.filter(c=>routing[c].split(' ').includes(key)||(c==='Dublin'&&/^D\d{2}$/.test(key)&&Number(key.slice(1))>=1&&Number(key.slice(1))<=24));
    if(candidates.length!==1){chooseCounty(candidates,candidates.length?'This routing key spans more than one county. Choose your county.':'This routing key is not in this version’s lookup. Choose your county.');return;}
    chooseCounty(candidates,'');$('county').value=candidates[0];await search(candidates[0],key);
  } catch { $('status').textContent='The contractor data could not be loaded. Please reload and try again.'; }
});
$('eircode').addEventListener('input',()=>{$('county').value='';$('county-field').hidden=true;$('status').textContent='';});
$('county').addEventListener('change',()=>{if($('county').value)$('search').requestSubmit();});
$('more').addEventListener('click',()=>{limit+=24;render();});
$('service').addEventListener('change',()=>{limit=24;$('cards').replaceChildren();render();});
$('card').querySelector('.close').addEventListener('click',()=>$('card').close());
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
$('voice').addEventListener('click',()=>{
  if(!Speech){$('status').textContent='Voice input is unavailable in this browser. You can type your Eircode.';return;}
  const speech=new Speech();speech.lang='en-IE';
  const digits={zero:'0',oh:'0',one:'1',two:'2',three:'3',four:'4',five:'5',six:'6',seven:'7',eight:'8',nine:'9'};
  speech.onresult=event=>{$('eircode').value=event.results[0][0].transcript.toLowerCase().split(/[^a-z0-9]+/).map(x=>digits[x]??x).join('').toUpperCase();$('eircode').dispatchEvent(new Event('input'));$('status').textContent='Check the recognised Eircode, then press Search.';};
  speech.onerror=()=>{$('status').textContent='Voice input was unavailable. You can type your Eircode.';};
  try{speech.start();$('status').textContent='Listening for your Eircode…';}catch{$('status').textContent='Voice input was unavailable. You can type your Eircode.';}
});
const contractor=new URLSearchParams(location.search).get('contractor');
if(contractor)showCard(contractor).catch(()=>{$('status').textContent='The contractor card could not be loaded.';});
