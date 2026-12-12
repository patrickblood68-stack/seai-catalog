# SEAI home energy grants source index

A machine-readable catalog of 25 SEAI pages derived from 26 supplied HTML
snapshots. It indexes page titles, descriptions, headings and links between
records. The source URL points to SEAI. Details such as current eligibility
and grant amounts should be checked on the live source.

Start at [catalog.json](catalog.json). For agent integration, see
[llms.txt](llms.txt). Provenance includes the original ZIP member path and
SHA-256 for each snapshot. The attic insulation snapshots share a record
because they have the same canonical URL and matching visible main text.

To validate locally, run `python -m pip install -r requirements.txt` and
`python validate.py`. GitHub Actions runs the same check. To publish the
static catalog, serve catalog.json, data/, schemas/, llms.txt and llms-full.txt.

The Home Retrofitting release checks and grant/PDF review process are described
in [AUDIT.md](AUDIT.md). Cloudflare Pages checks the generated files on every
build and publishes a deduplicated PDF audit index.
