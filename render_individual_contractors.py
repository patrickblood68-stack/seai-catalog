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
    service_areas = set()
    measures = set()
    for contractor in contractors:
        areas = contractor["serviceAreas"]
        upgrades = contractor["measures"]
        service_areas.update(areas)
        measures.update(upgrades)
        cells = [contractor["id"], contractor["name"], contractor["locatedIn"], ", ".join(areas), ", ".join(upgrades)]
        cell_html = [f"<td>{escape(cell)}</td>" for cell in cells]
        if contractor["id"] == JIM_ID:
            render_jim_profile(output, contractor, snapshot, origin)
            cell_html[1] = f'<td><a href="{JIM_ROUTE}">{escape(contractor["name"])}</a></td>'
        rows.append(
            f'<tr data-areas="{escape("|".join(areas))}" data-measures="{escape("|".join(upgrades))}">'
            + "".join(cell_html) + "</tr>"
        )
    table = "\n".join(rows)
    area_filter = filter_select("Service area", service_areas, "areas")
    measure_filter = filter_select("Registered measure", measures, "measures")
    directory = output / ROUTE.strip("/")
    directory.mkdir(parents=True, exist_ok=True)
    (directory / "index.html").write_text(f"""<!doctype html>
<html lang="en-IE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SEAI contractors for individual home energy grants</title>
<style>
body {{font: 1rem/1.5 system-ui, sans-serif; color: #17291f; background: #f1f5f1;}}
main {{max-width: 76rem; margin: auto; padding: 1rem;}}
a {{color: #17533b;}}
form {{display: flex; flex-wrap: wrap; gap: 1rem;}}
label {{display: grid; gap: .25rem;}}
input, select {{font: inherit; max-width: 100%;}}
.table {{overflow-x: auto;}}
table {{width: 100%; border-collapse: collapse; background: white;}}
th, td {{padding: .55rem; text-align: left; vertical-align: top; border-bottom: 1px solid #cbd8cd;}}
</style>
</head>
<body><main>
<nav><a href="/contractors/">Contractors and One Stop Shops</a></nav>
<h1>SEAI contractors for individual home energy grants</h1>
<p>Each SEAI contractor ID appears once. Use the service area to find contractors who cover your home. The location column shows where each contractor is based.</p>
<p>Register checked <time datetime="{checked}">{checked}</time>. Confirm registration for your upgrade in the <a href="{escape(snapshot["sourceUrl"])}">live SEAI contractor register</a>.</p>
<form>
<label>Name or SEAI ID <input type="search" disabled></label>
{area_filter}
{measure_filter}
</form>
<p id="count" role="status">{len(rows):,} contractors</p>
<div class="table"><table>
<thead><tr><th scope="col">SEAI ID</th><th scope="col">Company</th><th scope="col">Located in</th><th scope="col">Service areas</th><th scope="col">Registered measures</th></tr></thead>
<tbody>{table}</tbody>
</table></div>
</main>
<script>
const form = document.querySelector("form");
const searchInput = form.querySelector("input");
const area = form.querySelector('[data-field="areas"]');
const measure = form.querySelector('[data-field="measures"]');
const count = document.querySelector("#count");
const rows = [...document.querySelectorAll("tbody tr")];
for (const field of [searchInput, area, measure]) field.disabled = false;
form.addEventListener("submit", event => event.preventDefault());
form.addEventListener("input", () => {{
  const query = searchInput.value.trim().toLocaleLowerCase("en-IE");
  let matches = 0;
  for (const row of rows) {{
    const label = row.cells[0].textContent + " " + row.cells[1].textContent;
    const visible = label.toLocaleLowerCase("en-IE").includes(query) &&
      (!area.value || row.dataset.areas.split("|").includes(area.value)) &&
      (!measure.value || row.dataset.measures.split("|").includes(measure.value));
    row.hidden = !visible;
    matches += Number(visible);
  }}
  count.textContent = matches.toLocaleString("en-IE") + " contractors";
}});
</script></body></html>
""", encoding="utf-8")
