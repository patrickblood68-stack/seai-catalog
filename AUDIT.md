# Home Retrofitting Release Audit

The Cloudflare Pages build runs `verify_site_audit.py` against the generated
files. Missing or invalid PDFs, mismatched county indexes, broken `llms.txt`
links, incorrect canonicals, and invalid roadmap or contractor schema block that
deployment. The build prints any catalogue evidence that is due for source
review. A date warning stays visible without making an unrelated site release
depend on an editorial recheck.

## Prior Audit Findings Carried Forward

- The roadmap begins with a BER and includes grant approval and measure-specific
  registration checks. Its structured steps come from the same HTML.
- County and province coverage use the shared directory logic. The 139 routing
  keys were checked against the CSO HPA04 dataset. Routing keys that span county
  boundaries still ask users to choose their county.
- The extended contractor profile is the sitemap destination. The intermediary
  QR card carries a noindex directive and keeps its working link to that profile.
- Contact and sharing actions use normalized phone numbers. Contact and graphic
  downloads create temporary URLs only when clicked. Test live microphone
  recognition and SMS handoff separately on iOS Safari and Android Chrome after
  changes to those interactions.
- Contractor cards omit CRO and SoloCheck details. The operator’s registration
  remains in the footer.

## Grant Guidance Review

Check the evidence record against the linked official source before changing
its `lastCheckedAt` or `reviewBy` values. Record any correction to eligibility,
grant amounts, or deadlines in the evidence and site copy where it appears.
Source snapshots retain their original provenance.

## PDF Collection Review

Start with `/c/home-retrofitting/guides/audit-index.json` on the deployed host.
It groups exact PDF copies by SHA-256 and lists every URL where each copy is
served. Review each unique document once for content, and keep every published
path covered by automated checks. The December 2026 baseline was 1,690 URLs,
290 unique PDFs, 56 guides shared by all counties, and 234 county-specific
guides. A changed hash needs a fresh review if the document’s claims are to
be marked verified.

The inventory and extracted text are audit evidence. They did not establish
that the PDF grant claims are current. Record completed PDF reviews by hash,
date, and official source so they can be reused for identical copies. Use the
original PDFs for layout, illustrations, and any material that text extraction
might miss.

## Release Verification

1. Build on a development branch and check the Pages build results.
2. Sample the roadmap, About Us, a county-and-measure route, a contractor card,
   `llms.txt`, and a PDF on the deployed host. The Cloudflare Access preview
   requires sign-in.
3. After publishing, repeat the samples on the production URL and confirm that
   canonical links and the sitemap point to production.
