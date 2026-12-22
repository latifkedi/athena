# Athena: the tree of human knowledge

[![Deploy](https://github.com/latifkedi/athena/actions/workflows/deploy.yml/badge.svg)](https://github.com/latifkedi/athena/actions/workflows/deploy.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Content: CC BY-SA 4.0](https://img.shields.io/badge/content-CC%20BY--SA%204.0-lightgrey.svg)](content/LICENSE.md)

[Türkçe](README.tr.md) | English

**Live site: <https://latifkedi.github.io/athena/>**

Athena is a bilingual (Turkish/English) static website that presents human knowledge, from the first stone tools to
recent discoveries, as a world tree. **Branches** (above ground) are fields of inquiry: mathematics, physics, chemistry,
biology, medicine, astronomy, computing, linguistics, the arts and more. **Roots** (below ground) are traditions of
thought and belief: philosophy, kalam, Sufism, religions, mythology and esoteric traditions.

## Principles

- **We deliver no verdicts.** Athena does not label a claim as true, false or plausible. Each node lays out claims,
  supporting and challenging evidence (tagged by kind: experiment, observation, proof, scripture, experience and so on),
  positions held by different communities and, where a date is uncertain, the competing dating views.
- **No node without sources.** Every claim cites a source, identified by a DOI, arXiv id, ISBN or URL wherever one
  exists, with a Wayback Machine archive link where possible. `npm run check` stops the build when a source is missing and
  warns about works from 1970 on that have no identifier.
- **Turkish and English are equal.** Every node, title and interface string exists in both languages.

## Features

- Interactive tree view (D3), with a time slider that grows the tree up to a chosen year
- Guided journeys through the tree (`content/journeys.yaml`)
- Side-by-side comparison of positions on open questions
- Typed links between ideas: builds on, influenced by, opposes, replaces
- Person pages, full-text search (Pagefind), citation box, RSS feeds and a downloadable poster of the tree
- A dashboard of measurable limits and open questions
- Monthly automated jobs: newest papers (OpenAlex, preprint servers), source archiving, broken-link checks and a review
  list of papers that may concern existing nodes; a separate monthly check of DOI and arXiv metadata

## Tech stack

[Astro](https://astro.build), [D3](https://d3js.org), [Pagefind](https://pagefind.app), Satori and Resvg (social
images), YAML content, GitHub Actions and GitHub Pages.

## Quick start

Requirements: Node.js 22 (as used in CI) and npm.

```bash
npm ci
npm run dev       # local development server
npm run check     # validate content: schema, sources, wording
npm test          # unit tests of the scripts
npm run build     # check + static site in dist/ + search index
npm run test:site # links and page heads in dist/, then a browser smoke test (once: npx playwright install chromium)
npm run preview   # serve the built site
```

Other scripts: `npm run feed` (fetch newest papers), `npm run archive` (archive source links in the Wayback Machine),
`npm run links` (check source links), `npm run review` (match new papers to existing nodes, writes `review.md`) and
`npm run verify` (check DOIs and arXiv ids, writes `verify-report.md`).

## Content structure

```
content/nodes/<branch>/   one YAML file per node
content/tree.yaml         grouping and order of the main branches
content/journeys.yaml     guided journeys
content/dashboard.yaml    measurable limits and open questions
content/shared-sources.yaml  sources reused by several nodes (referenced as @key)
content/feed/, archive.json, linkcheck.json  generated monthly data
src/                      Astro pages, components and the D3 tree
scripts/                  content check, paper feed, archiving, verification
```

A node (the file name equals its `id`), shortened from `content/nodes/astronomi/kepler.yaml`:

```yaml
id: kepler
parent: astronomi
type: text            # field | idea | event | tradition | practice | question | technology | text
date: { year: 1609 }  # only for documented events; use `datings` when the date is disputed
people: [Johannes Kepler, Tycho Brahe]
title:
  tr: Kepler yasaları
  en: "Kepler's laws"
summary:   { tr: ..., en: ... }   # for everyone
technical: { tr: ..., en: ... }   # for specialists
claims:
  - tr: Gezegenler, bir odağında Güneş bulunan elips yörüngelerde döner.
    en: Planets move in elliptical orbits with the Sun at one focus.
    src: [kepler1609]
evidence:
  - { kind: observation, stance: for, tr: ..., en: ..., src: [kepler1609] }
sources:
  kepler1609:
    type: book
    authors: Kepler, J.
    title: Astronomia Nova
    year: 1609
related: [newton-principia, astroloji]
links:
  - { to: kopernik, rel: builds-on }
```

Two optional fields help the monthly jobs: `keywords: [...]` on a node lists extra words that match new papers to it, and
`doi_year: 2011` on a source gives the registered year when its DOI leads to a reprint (`year` stays the original one, and
a `note` says so).

## Optional settings

None are required. They are added in GitHub under Settings, Secrets and variables, Actions.

| Name | Type | Purpose |
|---|---|---|
| `IA_ACCESS_KEY`, `IA_SECRET_KEY` | Secret | Keys of a free archive.org account; archiving runs much faster with authenticated Save Page Now. |
| `OPENALEX_API_KEY` | Secret | Only if OpenAlex starts requiring a key. |
| `GOATCOUNTER` | Variable | Site code of a [GoatCounter](https://www.goatcounter.com) visitor counter (cookie-free). |

To publish your own copy on GitHub Pages, set Settings, Pages, Source to GitHub Actions, adjust `site` and `base` in
`astro.config.mjs`, and run the Deploy workflow.

## Contributing

Corrections, missing sources, opposing views and new nodes are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the
guidelines and the review checklist.

## Citing

Citation metadata is in [CITATION.cff](CITATION.cff); GitHub's "Cite this repository" button reads it.

## License

Code is released under the [MIT License](LICENSE). Content in `content/` is released under
[CC BY-SA 4.0](content/LICENSE.md).
