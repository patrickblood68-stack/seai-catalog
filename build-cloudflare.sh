#!/bin/sh
set -eu

mkdir -p dist
cp public/404.html public/robots.txt llms.txt llms-full.txt dist/
cp -R data schemas inventory dist/
python3 render_public_guides.py
cp -R public/c public/home-retrofitting dist/
cp registers/individual-contractors.json dist/home-retrofitting/contractors.json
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
