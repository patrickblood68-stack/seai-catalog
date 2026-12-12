"""Verify the Pages output and publish a deduplicated PDF audit index."""
import hashlib
import json
from datetime import date
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
import re
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

from publish_county_resources import COUNTIES

DIST = Path("dist")
ROUTE = "/c/home-retrofitting/"
APP = DIST / ROUTE.strip("/")
GUIDES = APP / "guides"
NS = {"sitemap": "http://www.sitemaps.org/schemas/sitemap/0.9"}


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.canonicals = []
        self.ids = set()
        self.headings = set()
        self.schemas = []
        self.in_schema = False
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attributes):
        attributes = dict(attributes)
        if "id" in attributes:
            self.ids.add(attributes["id"])
        if tag in {"title", "h1"}:
            self.headings.add(tag)
        if tag == "link" and attributes.get("rel") == "canonical":
            self.canonicals.append(attributes.get("href"))
        if tag == "script" and attributes.get("type") == "application/ld+json":
            self.in_schema = True

    def handle_data(self, data):
        if self.in_schema and data.strip():
            self.schemas.append(json.loads(data))

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_schema = False


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify_discovery():
    sitemap_file = APP / "sitemap.xml"
    urls = [node.text for node in ElementTree.parse(sitemap_file).findall(
        "sitemap:url/sitemap:loc", NS
    )]
    require(bool(urls) and len(urls) == len(set(urls)), "Missing or duplicate sitemap URLs")
    origin = urlsplit(urls[0]).netloc
    for url in urls:
        parsed = urlsplit(url)
        require(parsed.scheme == "https" and parsed.netloc == origin, f"Unexpected sitemap host: {url}")
        route = parsed.path
        require(route.startswith(ROUTE) and route.endswith("/"), f"Unexpected sitemap route: {route}")
        html = DIST / route.strip("/") / "index.html"
        page = Page(html)
        require(page.canonicals == [url], f"Canonical mismatch: {url}")
        require(page.headings == {"title", "h1"}, f"Missing page title or heading: {url}")
        if route == ROUTE:
            howto = next((schema for schema in page.schemas if schema.get("@type") == "HowTo"), {})
            steps = howto.get("step", [])
            require(len(steps) == 7, "Roadmap must have seven structured steps")
            for position, step in enumerate(steps, 1):
                anchor = urlsplit(step.get("url", "")).fragment
                require(step.get("position") == position and anchor in page.ids,
                        f"Roadmap schema does not match step {position}")
        elif re.fullmatch(ROUTE + r"contractors/\d+/", route):
            identifier = route.strip("/").split("/")[-1]
            company = next((schema for schema in page.schemas
                            if schema.get("@type") == "HomeAndConstructionBusiness"), {})
            require(company.get("url") == url and company.get("identifier", {}).get("value") == identifier,
                    f"Contractor schema does not match {url}")
    links = re.findall(r"\]\((/[^)]+)\)", (DIST / "llms.txt").read_text(encoding="utf-8"))
    require(bool(links), "llms.txt has no local discovery links")
    for link in links:
        path = DIST / unquote(urlsplit(link).path).lstrip("/")
        require(path.is_file() or (path / "index.html").is_file(), f"Broken llms.txt link: {link}")
    print(f"Audit: verified {len(urls)} sitemap pages, matching canonicals and llms.txt links")


def publish_pdf_audit():
    entries_by_hash = {}
    seen = set()
    for county in COUNTIES:
        slug = county.lower()
        index = GUIDES / slug / "index.json"
        entries = json.loads(index.read_text(encoding="utf-8"))
        require(bool(entries), f"Empty PDF index: {county}")
        for entry in entries:
            relative = PurePosixPath(entry["file"])
            require(len(relative.parts) == 3 and relative.parts[0] == slug
                    and ".." not in relative.parts and relative.suffix == ".pdf",
                    f"Unexpected PDF path in {county}: {relative}")
            require(relative not in seen, f"Duplicate PDF path: {relative}")
            seen.add(relative)
            content = (GUIDES / relative).read_bytes()
            require(content.startswith(b"%PDF-"), f"Invalid PDF header: {relative}")
            digest = hashlib.sha256(content).hexdigest()
            item = entries_by_hash.setdefault(digest, {
                "sha256": digest,
                "title": entry["title"],
                "topic": entry["topic"],
                "byteSize": len(content),
                "paths": [],
            })
            item["paths"].append(ROUTE + "guides/" + relative.as_posix())
    existing = {PurePosixPath(p.relative_to(GUIDES).as_posix()) for p in GUIDES.rglob("*.pdf")}
    require(existing == seen, "PDF files and county indexes do not match")
    unique = sorted(entries_by_hash.values(), key=lambda item: (item["topic"], item["title"], item["paths"][0]))
    audit = {
        "scope": "Inventory and byte-level duplicate check. Grant claims require separate source review.",
        "countyCount": len(COUNTIES),
        "publishedPdfCount": len(seen),
        "uniquePdfCount": len(unique),
        "documents": unique,
    }
    (GUIDES / "audit-index.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n",
                                            encoding="utf-8")
    print(f"Audit: verified {len(seen)} PDF paths in {len(COUNTIES)} counties, {len(unique)} unique PDFs")


def report_evidence_review():
    evidence = json.loads((DIST / "data/page-evidence-v1.json").read_text(encoding="utf-8"))
    today = date.today()
    due = []
    for item in evidence:
        checked = date.fromisoformat(item["lastCheckedAt"])
        review = date.fromisoformat(item["reviewBy"])
        require(review >= checked, f"Review date precedes check date: {item['sourcePageId']}")
        if review <= today:
            due.append(item["sourcePageId"])
    if due:
        print("Audit: source recheck due for " + ", ".join(due))
    else:
        print("Audit: no catalogue evidence records due for source recheck")


if __name__ == "__main__":
    publish_pdf_audit()
    verify_discovery()
    report_evidence_review()
