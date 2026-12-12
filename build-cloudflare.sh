#!/bin/sh
set -eu

mkdir -p dist
cp public/404.html public/robots.txt llms.txt llms-full.txt dist/
cp -R data schemas inventory dist/
python3 render_public_guides.py
cp -R public/c dist/
python3 - <<'PY'
from pathlib import Path

card = Path("dist/c/seai-17297/index.html")
source = card.read_text(encoding="utf-8")
head, rest = source.split("<!-- CARD START -->", 1)
preview, profile = rest.split("<!-- CARD END -->", 1)
section, script = profile.split("</main>", 1)
card.write_text(
    head + preview + '<p><a href="profile/#guides">View Guides And Contact Options</a></p></main></html>\n',
    encoding="utf-8",
)
target = card.parent / "profile" / "index.html"
target.parent.mkdir(exist_ok=True)
target.write_text(
    head + '<nav><a href="../">← Back To Business Card</a></nav>' + section.replace(
        '<details class="panel" open><summary>View Guides', '<details id="guides" class="panel" open><summary>View Guides'
    ) + "</main>" + script,
    encoding="utf-8",
)
PY

# Publish only the fields used by the retrofit directory.
python3 - <<'PY'
import json
import re
from pathlib import Path

snapshot = json.loads(Path("registers/individual-contractors.json").read_text(encoding="utf-8"))
fields = ("id", "name", "locatedIn", "serviceAreas", "measures")
contractors = [{field: row[field] for field in fields} for row in snapshot["contractors"]]
shops = json.loads(Path("registers/one-stop-shops.json").read_text(encoding="utf-8"))
def company_key(name):
    name = re.sub(r"\s+(?:limited|ltd)\.?$", "", name.casefold().strip())
    return re.sub(r"[^\w]", "", name)

shop_names = {company_key(shop["name"]) for shop in shops["registered"]}
for row in contractors:
    row["checked"] = snapshot["checked"]
    if company_key(row["name"]) in shop_names:
        row["oneStopShop"] = True

output = Path("dist/c/home-retrofitting/contractors.json")
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(json.dumps(contractors, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
PY

# Publish county PDF resources from the existing R2 bundles.
python3 publish_county_resources.py

# Generate crawlable contractor cards and structured data from the published register.
node render_retrofit_schema.mjs

# Run the release checks against the generated Pages output.
python3 verify_site_audit.py
