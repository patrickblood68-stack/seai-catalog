"""Render the SEAI provider directory from dated register snapshots."""
from html import escape
import json
from pathlib import Path


def provider_table(title, providers):
    rows = []
    for provider in sorted(providers, key=lambda row: row["name"].casefold()):
        cells = [provider["name"], provider["coverage"]]
        rows.append("<tr>" + "".join(f"<td>{escape(cell)}</td>" for cell in cells) + "</tr>")
    return (
        f"<section><h2>{title}</h2><p>{len(rows)} listings</p><table>"
        "<thead><tr><th scope='col'>Provider</th><th scope='col'>Areas served</th></tr></thead>"
        f"<tbody>{''.join(rows)}</tbody></table></section>"
    )


def render_profile(provider, index):
    name = escape(provider["name"])
    coverage = escape(provider["coverage"])
    counties = provider["coverage"].split(", ")
    area = "All counties" if provider["coverage"] == "All" else f"{len(counties)} counties"
    upgrades = "Yes" if provider["individualUpgrades"] else "No"
    phone = escape(provider["phone"])
    phone_number = escape(provider["phone"].replace(" ", ""))
    website = escape(provider["website"])
    website_title = escape(provider["websiteTitle"])
    topics = "".join(f"<li>{escape(topic)}</li>" for topic in provider["websiteTopics"])
    topics_html = f'<ul class="tags">{topics}</ul>' if topics else "<p>No topics recorded.</p>"
    profile_id = f"profile-{index}"
    return f"""
<article class="card" data-coverage="{coverage}">
  <h3>{name}</h3>
  <dl class="stats">
    <div><dt>Areas served</dt><dd>{area}</dd></div>
    <div><dt>Individual upgrades</dt><dd>{upgrades}</dd></div>
  </dl>
  <button type="button" class="open-profile" aria-haspopup="dialog"
    aria-controls="{profile_id}" aria-label="View profile for {name}">View profile <span aria-hidden="true">↗</span></button>
  <dialog id="{profile_id}" aria-labelledby="{profile_id}-title">
    <header>
      <h2 id="{profile_id}-title" tabindex="-1" autofocus>{name}</h2>
      <form method="dialog"><button type="submit">Close</button></form>
    </header>
    <div class="profile-details">
      <section>
        <h3>Coverage and upgrades</h3>
        <p>{coverage}</p>
        <p>Individual upgrades listed by SEAI: <strong>{upgrades}</strong></p>
      </section>
      <section>
        <h3>Contact</h3>
        <p><a href="tel:{phone_number}">{phone}</a></p>
        <p><a href="{website}">Visit company website</a></p>
      </section>
      <section>
        <h3>Topics on the company website</h3>
        {topics_html}
        <p>Confirm availability directly with the provider.</p>
      </section>
      <section>
        <h3>Sources</h3>
        <p>SEAI register snapshot · <time>{escape(provider["registerDate"])}</time></p>
        <p><a href="{website}">{website_title}</a> · <time>{escape(provider["sourceDate"])}</time></p>
      </section>
    </div>
  </dialog>
</article>"""


def render_directory(output):
    snapshot = json.loads(Path("registers/one-stop-shops.json").read_text(encoding="utf-8"))
    profiles = json.loads(Path("research/one-stop-shops.json").read_text(encoding="utf-8"))
    registered = {row["name"]: row for row in snapshot["registered"]}
    if len(profiles) != len(registered) or {row["name"] for row in profiles} != registered.keys():
        raise ValueError("One Stop Shop research must contain one profile per registered provider")
    for profile in profiles:
        if profile["registerDate"] != snapshot["checked"] or any(
            profile[key] != registered[profile["name"]][key]
            for key in ("coverage", "individualUpgrades")
        ):
            raise ValueError(f"Register details do not match for {profile['name']}")
    cards = "".join(
        render_profile(provider, index)
        for index, provider in enumerate(sorted(profiles, key=lambda row: row["name"].casefold()), 1)
    )
    participating = provider_table("Participating One Stop Shops for Better Energy Homes", snapshot["participating"])
    directory = output / "contractors"
    directory.mkdir(parents=True, exist_ok=True)
    (directory / "index.html").write_text(f"""<!doctype html>
<html lang="en-IE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Find an SEAI contractor or One Stop Shop</title>
<style>
body {{ margin: 0; font: 1rem/1.55 system-ui, sans-serif; color: #17291f; background: #f1f5f1; }}
main {{ max-width: 76rem; margin: auto; padding: 1.25rem clamp(1rem, 3vw, 2rem) 3rem; }}
a {{ color: #17533b; }}
h1, h2, h3 {{ line-height: 1.2; }}
input, button {{ font: inherit; }}
input {{ width: min(100%, 28rem); box-sizing: border-box; padding: .6rem; }}
button {{ cursor: pointer; }}
:focus-visible {{ outline: 3px solid #236f53; outline-offset: 3px; }}
table {{ width: 100%; border-collapse: collapse; background: white; }}
th, td {{ padding: .55rem; text-align: left; vertical-align: top; border-bottom: 1px solid #cbd8cd; }}
#search label {{ display: block; font-weight: 650; }}
.cards {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 25rem), 1fr)); gap: 1rem; margin-bottom: 3rem; }}
.card {{ box-sizing: border-box; display: flex; flex-direction: column; min-height: 13rem; padding: 1rem 1.25rem; border: 1px solid #b8cdbf; border-radius: .85rem; border-top: .35rem solid #21654b; background: #fff; }}
.card[hidden] {{ display: none; }}
.card h3 {{ margin: 0; font-size: 1.15rem; overflow-wrap: anywhere; }}
.stats {{ display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; margin: .85rem 0; }}
.stats div {{ padding: .5rem .7rem; border-radius: .45rem; background: #e8f2ed; }}
.stats dt {{ font-size: .85rem; }}
.stats dd {{ margin: 0; font-size: 1.1rem; font-weight: 750; }}
.open-profile, dialog button {{ border: 1px solid #17533b; border-radius: .4rem; padding: .4rem .8rem; color: #fff; background: #17533b; }}
.open-profile {{ align-self: flex-start; margin-top: auto; }}
dialog {{ box-sizing: border-box; width: min(72rem, calc(100% - 2rem)); max-width: none; max-height: 90dvh; padding: clamp(1rem, 3vw, 2rem); border: 1px solid #b8cdbf; border-radius: .85rem; color: inherit; background: #f1f5f1; overflow: auto; }}
dialog::backdrop {{ background: rgb(17 39 30 / .68); }}
dialog header {{ display: flex; align-items: flex-start; justify-content: space-between; gap: .75rem; margin-bottom: 1.25rem; }}
dialog h2 {{ margin: 0; font-size: clamp(1.35rem, 3vw, 2rem); overflow-wrap: anywhere; }}
.profile-details {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 23rem), 1fr)); gap: .75rem; }}
.profile-details section {{ padding: 1rem; background: #fff; border: 1px solid #cbd8cd; border-radius: .55rem; overflow-wrap: anywhere; }}
.profile-details h3, .profile-details p:last-child {{ margin: 0; }}
.tags {{ display: flex; flex-wrap: wrap; gap: .4rem; padding: 0; list-style: none; }}
.tags li {{ padding: .2rem .55rem; border-radius: .35rem; background: #e8f2ed; }}
html:has(dialog[open]) {{ overflow: hidden; }}
</style>
</head>
<body><main>
<nav><a href="/#guides">Home energy guides</a></nav>
<h1>Find an SEAI contractor or One Stop Shop</h1>
<section>
<h2>Contractors for individual grants</h2>
<p><a href="/contractors/individual/">Browse the contractor directory</a> by service area and registered measure.</p>
<p><a href="https://hes.seai.ie/GrantProcess/ContractorSearch.aspx">Search SEAI’s live contractor register</a> by service area, upgrade type, company name or contractor ID.</p>
</section>
<p>One Stop Shop listings checked <time datetime="{snapshot["checked"]}">16 November 2026</time>.
Check the <a href="https://www.seai.ie/find-grants-and-contractors/find-contractors/registered-one-stop-shops">live registered list</a>
or <a href="https://www.seai.ie/grants/find-a-registered-professional/energy-partners">live participating list</a> before choosing a provider.</p>
<section aria-labelledby="registered">
<h2 id="registered">Registered One Stop Shops</h2>
<div id="search" hidden>
  <label for="filter">Filter One Stop Shops by provider or county</label>
  <input id="filter" type="search">
</div>
<p id="count" role="status">{len(profiles)} registered providers</p>
<div class="cards">{cards}</div>
</section>
{participating}
</main>
<script>
const search = document.querySelector("#search");
const filter = document.querySelector("#filter");
const count = document.querySelector("#count");
const cards = [...document.querySelectorAll(".card")];
const rows = [...document.querySelectorAll("tbody tr")];
search.hidden = false;
for (const button of document.querySelectorAll(".open-profile")) {{
  const dialog = document.getElementById(button.getAttribute("aria-controls"));
  button.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("close", () => button.focus());
}}
filter.addEventListener("input", () => {{
  const query = filter.value.trim().toLocaleLowerCase("en-IE");
  const matches = (name, coverage) => coverage === "All" ||
    (name + " " + coverage).toLocaleLowerCase("en-IE").includes(query);
  let visible = 0;
  for (const card of cards) {{
    card.hidden = !matches(card.querySelector("h3").textContent, card.dataset.coverage);
    visible += Number(!card.hidden);
  }}
  for (const row of rows) {{
    row.hidden = !matches(row.cells[0].textContent, row.cells[1].textContent);
  }}
  count.textContent = visible + (visible === 1 ? " registered provider" : " registered providers");
}});
</script>
</body></html>
""", encoding="utf-8")
