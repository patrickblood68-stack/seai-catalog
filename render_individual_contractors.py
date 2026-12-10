"""Render the individual-grants register snapshot as searchable HTML."""
from base64 import b64encode
from html import escape
import json
from pathlib import Path

SNAPSHOT = Path("registers/individual-contractors.json")
ROUTE = "/contractors/individual/"
JIM_ID = "14466"
JIM_ROUTE = "/contractors/jim-mullin-plumbing-heating-14466/"


def filter_select(label, values, field):
    options = "".join(f"<option>{escape(value)}</option>" for value in sorted(values))
    return f'<label>{label} <select disabled data-field="{field}"><option value="">Any</option>{options}</select></label>'


def render_jim_profile(output, contractor, snapshot, origin):
    directory = output / JIM_ROUTE.strip("/")
    directory.mkdir(parents=True, exist_ok=True)
    name = contractor["name"]
    areas = escape(", ".join(contractor["serviceAreas"]))
    measures = "".join(f"<li>{escape(measure)}</li>" for measure in contractor["measures"])
    profile_url = origin + JIM_ROUTE
    icon = Path("public/jim-mullin-icon.png").read_bytes()
    (directory / "icon.png").write_bytes(icon)

    contact_lines = [
        "BEGIN:VCARD", "VERSION:3.0", "N:Mullin;Jim;;;",
        f"FN:{name}", f"ORG:{name}",
        "TEL;TYPE=WORK,VOICE:+353749370304",
        "EMAIL;TYPE=INTERNET,WORK:mullinrenewables@gmail.com",
        f"URL:{profile_url}",
        "PHOTO;ENCODING=b;TYPE=PNG:" + b64encode(icon).decode("ascii"),
        "END:VCARD",
    ]
    folded_lines = []
    for line in contact_lines:
        while len(line) > 75:
            folded_lines.append(line[:75])
            line = " " + line[75:]
        folded_lines.append(line)
    vcard = ("\r\n".join(folded_lines) + "\r\n").encode("utf-8")
    for filename in ("jim-mullin-contact.vcf", "jim-mullin.vcf"):
        (directory / filename).write_bytes(vcard)

    (directory / "index.html").write_text(f"""<!doctype html>
<html lang="en-IE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(name)} | Contractor directory</title>
<link rel="canonical" href="{escape(profile_url)}">
<link rel="icon" href="icon.png">
<link rel="apple-touch-icon" href="icon.png">
<style>
body {{margin: 0; font: 1rem/1.55 system-ui, sans-serif; color: #101f3c; background: #edf4ef;}}
main {{max-width: 62rem; margin: auto; padding: 1.25rem;}}
a {{color: #17533b;}}
article {{margin-top: 1rem; padding: clamp(1.25rem, 4vw, 2.5rem); background: white; border-radius: 1rem; box-shadow: 0 .4rem 1.8rem #163b2420;}}
header {{display: flex; align-items: center; gap: 1rem;}}
header img {{border-radius: 1rem;}}
h1 {{font-size: clamp(1.65rem, 4vw, 2.6rem); line-height: 1.12; margin: 0;}}
header p {{margin: .4rem 0 0;}}
.actions {{display: flex; flex-wrap: wrap; align-items: flex-start; gap: .75rem; margin: 1.5rem 0;}}
.action, summary {{display: inline-block; font-weight: 650; padding: .65rem 1rem; border: 1px solid #17533b; border-radius: .5rem;}}
.action {{background: #17533b; color: white; text-decoration: none;}}
summary {{cursor: pointer; color: #17533b;}}
summary::before {{content: "+ ";}}
details[open] summary::before {{content: "− ";}}
details p {{max-width: 38rem;}}
ul {{display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: .5rem; list-style: none; padding: 0;}}
li {{background: #e8f2ed; padding: .65rem .8rem; border-radius: .5rem;}}
@media (max-width: 36rem) {{
  main {{padding: .8rem;}}
  header {{align-items: flex-start;}}
  header img {{width: 48px; height: 48px;}}
  .actions {{display: grid;}}
  summary {{display: block;}}
}}
</style>
</head>
<body><main>
<nav><a href="{ROUTE}">Individual contractor directory</a></nav>
<article>
<header><img src="icon.png" alt="" width="68" height="68"><div>
<h1>{escape(name)}</h1>
<p>Heat pumps and heating controls · Malin Head, Co. Donegal</p>
</div></header>
<p>SEAI contractor no. {JIM_ID} · Service area: {areas}</p>
<div class="actions">
<a class="action" href="jim-mullin-contact.vcf">Add Jim to Contacts</a>
<details>
<summary>Save to home screen</summary>
<p><strong>iPhone:</strong> Open this page in Safari, tap Share, then Add to Home Screen.</p>
<p><strong>Android:</strong> Open this page in Chrome, tap the menu, then Install and create shortcut → Create shortcut.</p>
</details>
</div>
<p>Open the contact card and confirm the save on your phone. If it downloads first, open the file from your browser’s downloads.</p>
<p><a href="tel:+353749370304">074 937 0304</a> · <a href="mailto:mullinrenewables@gmail.com">mullinrenewables@gmail.com</a></p>
<h2>Registered measures</h2>
<ul>{measures}</ul>
<p><a href="{escape(snapshot["sourceUrl"])}">Check the live SEAI contractor register</a>. Snapshot checked <time>{escape(snapshot["checked"])}</time>.</p>
</article>
</main></body></html>
""", encoding="utf-8")


def render_individual_contractors(output, origin):
    snapshot = json.loads(SNAPSHOT.read_text(encoding="utf-8"))
    checked = escape(snapshot["checked"])
    contractors = sorted(snapshot["contractors"], key=lambda row: (row["name"].casefold(), row["id"]))
    rows = []
    measures = set()
    for contractor in contractors:
        areas = contractor["serviceAreas"]
        upgrades = contractor["measures"]
        measures.update(upgrades)
        name = escape(contractor["name"])
        if contractor["id"] == JIM_ID:
            render_jim_profile(output, contractor, snapshot, origin)
            name = f'<a href="{JIM_ROUTE}">{name}</a>'
        base = escape(contractor["locatedIn"] or "Unspecified")
        rows.append(
            f'<article data-id="{escape(contractor["id"])}" data-base="{base}" '
            f'data-areas="{escape("|".join(areas))}" data-measures="{escape("|".join(upgrades))}">'
            f'<p class="location">Based in {base}</p><h2>{name}</h2>'
            f'<p class="upgrades">{escape(", ".join(upgrades))}</p>'
            f'<p class="coverage">Service areas: {escape(", ".join(areas)) or "Unspecified"}</p>'
            f'<small>SEAI ID {escape(contractor["id"])}</small></article>'
        )
    cards = "\n".join(rows)
    counties = "Carlow Cavan Clare Cork Donegal Dublin Galway Kerry Kildare Kilkenny Laois Leitrim Limerick Longford Louth Mayo Meath Monaghan Offaly Roscommon Sligo Tipperary Waterford Westmeath Wexford Wicklow".split()
    area_filter = filter_select("Your county", counties, "county")
    measure_filter = filter_select("Home upgrade", measures, "measures")
    directory = output / ROUTE.strip("/")
    directory.mkdir(parents=True, exist_ok=True)
    (directory / "index.html").write_text(f"""<!doctype html>
<html lang="en-IE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SEAI contractors for individual home energy grants</title>
<style>
* {{box-sizing:border-box}}
body {{margin:0;background:#f5f7f2;color:#163327;font:1rem/1.5 system-ui,sans-serif}}
main {{max-width:76rem;margin:auto;padding:clamp(1rem,4vw,3rem)}}
a {{color:#17624b;text-underline-offset:.2em}}
.hero {{margin:1rem 0 1.5rem;padding:clamp(1.5rem,5vw,4rem);background:#173e32;color:#fff;border-radius:1.75rem}}
.hero h1 {{font-size:clamp(2rem,6vw,4rem);line-height:1.04;letter-spacing:-.05em;max-width:15ch;margin:0}}
.hero p {{color:#d9ebe1;margin-bottom:0}}
form {{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:1rem;padding:1.25rem;background:#fff;border-radius:1rem}}
label {{display:grid;gap:.35rem;font-weight:650}}
input,select,button {{font:inherit;padding:.65rem;border:1px solid #aebfb4;border-radius:.55rem;background:white;color:inherit;width:100%}}
.grid {{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr));gap:1rem}}
article {{padding:1.25rem;background:white;border:1px solid #dfe8df;border-radius:1rem;overflow-wrap:anywhere}}
article h2 {{font-size:1.2rem;line-height:1.25;margin:.45rem 0}}
article p {{margin:.5rem 0}}
.location {{color:#17624b;font-weight:700;font-size:.85rem}}
.coverage,small,footer {{color:#455d51;font-size:.87rem}}
button {{display:block;width:auto;margin:1.25rem auto;cursor:pointer}}
footer {{margin-top:2rem}}
[hidden] {{display:none!important}}
</style>
</head>
<body><main>
<nav><a href="/contractors/">All contractor options</a></nav>
<header class="hero"><h1>Find a contractor for your home upgrade</h1>
<p>Choose your county and the work you need. See local businesses first.</p></header>
<form>
{area_filter}
{measure_filter}
<label>Business name or SEAI ID <input type="search" disabled></label>
</form>
<p id="count" role="status">{len(rows):,} contractors</p>
<div class="grid">{cards}</div>
<button id="more" type="button" hidden>Show more contractors</button>
<footer>Independent directory. Register checked <time datetime="{checked}">{checked}</time>.
Confirm your contractor’s registration in the <a href="{escape(snapshot["sourceUrl"])}">live SEAI register</a>.</footer>
</main>
<script>
const form = document.querySelector("form");
const search = form.querySelector("input");
const county = form.querySelector('[data-field="county"]');
const measure = form.querySelector('[data-field="measures"]');
const count = document.querySelector("#count");
const more = document.querySelector("#more");
const grid = document.querySelector(".grid");
const cards = [...grid.children];
const regions = {{
  Connacht: "Galway Leitrim Mayo Roscommon Sligo",
  Dublin: "Dublin",
  "Leinster (Excluding Dublin)": "Carlow Kildare Kilkenny Laois Longford Louth Meath Offaly Westmeath Wexford Wicklow",
  Munster: "Clare Cork Kerry Limerick Tipperary Waterford",
  Ulster: "Cavan Donegal Monaghan"
}};
const pageSize = 12;
let limit = pageSize;
function update() {{
  const query = search.value.trim().toLocaleLowerCase("en-IE");
  const region = Object.keys(regions).find(key => regions[key].split(" ").includes(county.value));
  const local = card => Boolean(county.value) && card.dataset.base.toLowerCase().split(" ").includes(county.value.toLowerCase());
  const matches = cards.filter(card =>
    (card.dataset.id + " " + card.querySelector("h2").textContent).toLocaleLowerCase("en-IE").includes(query) &&
    (!region || card.dataset.areas.split("|").includes(region)) &&
    (!measure.value || card.dataset.measures.split("|").includes(measure.value)));
  matches.sort((a,b) => Number(local(b)) - Number(local(a)));
  cards.forEach(card => card.hidden = true);
  for (const card of matches.slice(0, limit)) {{
    grid.append(card);
    card.hidden = false;
  }}
  count.textContent = matches.length
    ? "Showing " + Math.min(limit, matches.length) + " of " + matches.length.toLocaleString("en-IE") + " contractors"
    : "No matching contractors. Try another upgrade or clear the search.";
  more.hidden = limit >= matches.length;
}}
for (const field of [search, county, measure]) field.disabled = false;
form.addEventListener("submit", event => event.preventDefault());
form.addEventListener("input", () => {{limit = pageSize; update();}});
more.addEventListener("click", () => {{limit += pageSize; update();}});
update();
</script></body></html>
""", encoding="utf-8")
