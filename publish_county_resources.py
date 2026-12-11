"""Publish individual PDFs and county resource indexes from the public R2 bundles."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import quote
from zipfile import ZipFile

BUCKET = "https://pub-f6c029b0e1af4ed2a21d4b5baca5d44b.r2.dev"
COUNTIES = (
    "Carlow Cavan Clare Cork Donegal Dublin Galway Kerry Kildare Kilkenny Laois "
    "Leitrim Limerick Longford Louth Mayo Meath Monaghan Offaly Roscommon Sligo "
    "Tipperary Waterford Westmeath Wexford Wicklow"
).split()
TOPICS = {
    "ber-and-retrofit", "ev-and-home-charging", "heat-pumps", "heating-controls",
    "insulation", "solar-pv", "solar-thermal", "ventilation", "windows-and-doors",
}
OUTPUT = Path("dist/c/home-retrofitting/guides")


def title_for(stem):
    words = re.sub(r"^\d+-", "", stem).split("-")
    acronyms = {"ber", "ev", "mvhr", "pv", "vrt"}
    return " ".join(
        word.upper() if word in acronyms else word.capitalize()
        for word in words if word.casefold() != "seai"
    )


def publish_county(county):
    filename = f"{county}-Home-Energy-Guides-Complete.zip"
    if county == "Carlow":
        filename = "Carlow-65-Linked-Guides.zip"
    destination = OUTPUT / county.lower()
    with TemporaryDirectory() as temporary:
        archive_path = Path(temporary) / "guides.zip"
        subprocess.run(
            ["curl", "-fsSL", "--retry", "2", "--max-time", "180",
             f"{BUCKET}/{quote(filename)}", "-o", str(archive_path)],
            check=True,
        )
        with ZipFile(archive_path) as archive:
            entries = []
            for name in sorted(archive.namelist()):
                path = Path(name)
                if len(path.parts) != 2 or path.parts[0] not in TOPICS or path.suffix != ".pdf":
                    continue
                public_name = path.name.replace("-seai-", "-")
                target = destination / path.parent / public_name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(archive.read(name))
                entries.append({
                    "topic": path.parts[0],
                    "title": title_for(path.stem),
                    "file": target.relative_to(OUTPUT).as_posix(),
                })
    if not entries:
        raise ValueError(f"No PDF resources found for {county}")
    (destination / "index.json").write_text(json.dumps(entries), encoding="utf-8")
    print(f"Published {len(entries)} PDFs for {county}", flush=True)


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(publish_county, COUNTIES))
