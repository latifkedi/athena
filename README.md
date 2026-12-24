# Athena: a sourced library of topics

[![Deploy](https://github.com/latifkedi/athena/actions/workflows/deploy.yml/badge.svg)](https://github.com/latifkedi/athena/actions/workflows/deploy.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Content: CC BY-SA 4.0](https://img.shields.io/badge/content-CC%20BY--SA%204.0-lightgrey.svg)](content/LICENSE.md)

[Türkçe](README.tr.md) | English

**Live site: <https://latifkedi.github.io/athena/>**

Athena is a bilingual (Turkish/English) static website that presents human knowledge, from the first stone tools to
recent discoveries, as a library of about 250 topics in 24 fields: from physics, medicine and computing to law, the arts
and parapsychology, and on to philosophy, kalam, Sufism, religions and mythology. Search for a topic or a person, or walk
along the shelves.

![The home page of Athena: a search box above four shelves with 24 fields](docs/home.png)

## Principles

- **We deliver no verdicts.** Athena does not label a claim as true, false or plausible. Each topic lays out claims,
  supporting and challenging evidence (tagged by kind: experiment, observation, proof, scripture, experience and so on),
  positions held by different communities and, where a date is uncertain, the competing dating views.
- **No topic without sources.** Every claim cites a source, identified by a DOI, arXiv id, ISBN or URL wherever one
  exists, with a Wayback Machine archive link where possible. `npm run check` stops the build when a source is missing and
  warns about works from 1970 on that have no identifier.
- **Turkish and English are equal.** Every topic, title and interface string exists in both languages.

## Features

- Instant search by name that forgives spelling (Gazali, Gazzâlî, GAZZALİ) and full-text search (Pagefind)
- Topic pages that show related topics beside the text
- A timeline of documented dates and guided journeys through several topics (`content/journeys.yaml`)
- Side-by-side comparison of positions on open questions
- Typed links between ideas: builds on, influenced by, opposes, replaces
- Person pages, citation box and RSS feeds
- Light and dark theme; every page can be read without JavaScript
- A dashboard of measurable limits and open questions
- Monthly automated jobs: newest papers (OpenAlex, preprint servers), source archiving, broken-link checks and a review
  list of papers that may concern existing topics; a separate monthly check of DOI and arXiv metadata

## Tech stack

[Astro](https://astro.build), [Pagefind](https://pagefind.app), Satori and Resvg (social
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
`npm run links` (check source links), `npm run review` (match new papers to existing topics, writes `review.md`) and
`npm run verify` (check DOIs and arXiv ids, writes `verify-report.md`).

## Content structure

```
content/nodes/<field>/    one YAML file per topic
content/shelves.yaml      the four shelves and the order of the fields on them
content/journeys.yaml     guided journeys
content/dashboard.yaml    measurable limits and open questions
content/shared-sources.yaml  sources reused by several topics (referenced as @key)
content/feed/, archive.json, linkcheck.json  generated monthly data
src/                      Astro pages, components, search and styles
scripts/                  content check, paper feed, archiving, verification
```

A topic (the file name equals its `id`), shortened from `content/nodes/astronomi/kepler.yaml`:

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

Two optional fields help the monthly jobs: `keywords: [...]` on a topic lists extra words that match new papers to it, and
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

Corrections, missing sources, opposing views and new topics are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the
guidelines and the review checklist.

## Citing

Citation metadata is in [CITATION.cff](CITATION.cff); GitHub's "Cite this repository" button reads it.

## License

Code is released under the [MIT License](LICENSE). Content in `content/` is released under
[CC BY-SA 4.0](content/LICENSE.md).
