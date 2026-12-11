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

# Serve the Donegal profile PDFs individually from Pages using the R2 guide bundle.
guide_archive=$(mktemp)
trap 'rm -f "$guide_archive"' EXIT
curl -fsSL --retry 2 --max-time 120 \
    https://pub-f6c029b0e1af4ed2a21d4b5baca5d44b.r2.dev/Donegal-Home-Energy-Guides-Complete.zip \
    -o "$guide_archive"
python3 - "$guide_archive" <<'PY'
from pathlib import Path
import sys
from zipfile import ZipFile

output = Path("dist/c/home-retrofitting/guides")
output.mkdir(exist_ok=True)
with ZipFile(sys.argv[1]) as archive:
    for source in (
        "heat-pumps/05-heat-pumps-donegal.pdf",
        "heating-controls/05-heating-controls-donegal.pdf",
        "heat-pumps/06-seai-heat-pump-grant-application-process.pdf",
        "heating-controls/06-seai-heating-controls-grant-green-financing.pdf",
    ):
        public_name = Path(source).name.replace("-seai-", "-")
        (output / public_name).write_bytes(archive.read(source))
PY
