# Hypergolic website

[![MIT license](https://img.shields.io/badge/license-MIT-237647)](LICENSE)
[![Built with Astro](https://img.shields.io/badge/built_with-Astro-8328cb?logo=astro&logoColor=white)](astro.config.mjs)
[![GitHub Pages workflow](https://img.shields.io/badge/deploy-GitHub_Pages-24292f?logo=github&logoColor=white)](.github/workflows/deploy.yml)
[![Latest Android release](https://img.shields.io/github/v/release/nostrocket/hypergolic?label=Android&color=396343)](https://github.com/nostrocket/hypergolic/releases/latest)

Hypergolic brings small Nostr apps called *napplets* into one Android workspace. This repository contains the Astro source for its website, where visitors can explore the app and download the signed Android release.

[Visit hypergolic.sh](https://hypergolic.sh/) · [Explore the app source](https://github.com/nostrocket/hypergolic) · [Download for Android](https://github.com/nostrocket/hypergolic/releases/latest)

![Hypergolic’s four-point spark above a night launch. Nostr, beyond the feed.](public/assets/social-preview.jpg)

## Capabilities and relay data

The [capability table](https://hypergolic.sh/capabilities/) describes the audited Android release and links each domain to its sources and available test evidence. The [napplet explorer](https://hypergolic.sh/explorer/) opens read-only WebSocket connections from the visitor’s browser to nos.lol, relay.ditto.pub and relay.primal.net. Opening the explorer shares the visitor’s IP address with those relays. A visitor can pause the session or start a fresh observation.

The explorer verifies signed events before selecting the latest root or named publication per Nostr identity. Its heatmap covers every domain in the release table plus additional domains observed on the relays. Counts show required and optional declarations on comparable heads. Snapshot versions, legacy publications and exclusions are available under Publications. Coverage lists the observation window, per-relay limits, failures and targeted deletion checks. Results vary with the relay set, session time and retention. Opening a shared URL repeats the query against the current observation.

## Local development

Use Node.js 26 and pnpm 12.18.0. From the repository root, install dependencies and start Astro.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local address Astro prints in your terminal. Edits to the homepage and styles appear as you save.

## Production build

| Command | Result |
| --- | --- |
| `pnpm build` | Generate the static site in `dist/`. |
| `pnpm preview` | Serve the production build locally. |
| `pnpm test` | Run the offline publication and relay tests. |
| `pnpm run build:pages` | Test the explorer, build all three routes, and verify canonical URLs, the custom domain, and linked assets. Requires Python 3. |
| `pnpm run package:pages` | Run the Pages checks and create `artifact.tar`. Requires Python 3 and `tar`. |

Pull requests targeting `main` build and package the site. Pushes to `main` publish the verified artifact to GitHub Pages. [Deployment workflow](.github/workflows/deploy.yml)

## Contributing

Release highlights, upcoming features and the current Android download asset live in [src/data/releases.ts](src/data/releases.ts). When updating the release, audit [the capability data](src/data/capabilities.ts) against the same application tag and keep device reports tied to their tested builds. Homepage layout and copy live in [src/pages/index.astro](src/pages/index.astro). The responsive layout and typography live in [src/styles/site.css](src/styles/site.css), and the site’s images and fonts live in [public/assets](public/assets/). Run `pnpm run build:pages` to check your changes before opening a pull request.

## License

The website source is available under the [MIT License](LICENSE). Barlow and JetBrains Mono are distributed under the SIL Open Font License 1.1. [Barlow notice](public/assets/fonts/Barlow-OFL.txt) · [JetBrains Mono notice](public/assets/fonts/JetBrainsMono-OFL.txt)

## Napplet Insights

Collect a bounded, read-only relay observation for the current UTC week:

```sh
node scripts/insights.mjs collect
```

The local `.insights-queue/` holds one unsigned JSON snapshot and its publication
manifest per week, plus the share card (SVG), caption and alt text. Run `node scripts/insights.mjs render-post YYYY-MM-DD`
to render the card to PNG with Chrome or Chromium. A repeat run
for the same UTC week reuses the queued snapshot. Schedule collection near the end of each UTC week to
keep the observation times comparable.

Preview the queued editions locally with `INSIGHTS_PREVIEW_DRAFTS=1 pnpm dev`
and open `/insights/`. Standard builds read `data/insights/` and require a
verified signature from the pinned Exosquare key, the expected kind and series
tag, and a matching manifest digest. Set `INSIGHTS_DIRECTORY` to change the
input directory. Each edition's URL uses its UTC week start.

To test Amber, create or select a disposable account in Amber and use its public
npub. The command shows a private pairing QR on macOS (Swift/Xcode Command Line
Tools required), or a one-time pairing URI elsewhere:

```sh
node scripts/insights.mjs test-sign 2026-11-23 --relay wss://relay.example --test-npub npub1...
```

Scan to pair, then approve the signing request in Amber. The CLI checks the
selected account, exact event hash and signature, then saves the signed test
event locally. The signing relay carries the encrypted NIP-46 messages.
The prototype snapshot kind is provisional. Confirm its registry status and
read/write support on the intended publication relays before a public release.

A release entry under `data/insights/` is named `YYYY-MM-DD.json` and
contains the signed snapshot as `event` and the matching `manifest`. For card
artwork, put each available icon under `data/insights/icons/<sha256>`. The
build checks the bytes against the signed manifest's hash and renders a
letter fallback when an icon is unavailable.

### Read editions from Nostr

The static Insights page starts with its verified archive. On each visit it reads kind
7801 from the three Explorer relays, filtering by the pinned Exosquare public key and
the `hypergolic-napplet-insights` topic. The reader verifies the event ID, signature,
series, UTC week, coverage and aggregate schema before including an edition. The
recent-history request asks for 128 events per relay. Direct links also query the
signed week tag or legacy event ID. Discovery has a nine-second deadline.

The two archived weeks keep their dated paths and static signed JSON. New editions
use `/insights/?week=YYYY-MM-DD`; links to unindexed v1 events add their event ID.
Reloading a shared URL uses the static Insights entry point on GitHub Pages.
Browsers with JavaScript disabled can read the bundled archive. Link-preview
crawlers get the static index metadata for query-string editions.

Events with the same ID count once. Within a UTC week the earliest original wins.
A correction names its immediate predecessor in the signed `supersedes` field,
uses the same author and week, and has an equal or later signing timestamp. At a
fork the newest direct child wins. Timestamp ties use the lowest hexadecimal
event ID. The reader looks up missing parents by exact ID, up to four rounds
of 32 IDs within the lookup deadline. A correction takes effect once its chain
connects to the original.

#### Weekly card contract

The existing v1 format remains readable. Its digest authenticates the corresponding
archive manifest. Relay-only v1 editions can supply totals and charts. The page
explains when a positive weekly count has no individual card details.

The Friday publisher uses v2. It keeps those fields, changes `schemaVersion` to 2, and adds
`weeklyCards` to signed content plus a signed `["d", weekStartUtc]` index tag.
Method 2 counts each head's signed publication timestamp within the half-open UTC
week. Each card carries its Explorer coordinate or event ID, title (160 characters),
description (140), publication timestamp and optional raster icon hash and MIME.
The reader accepts up to 32 unique cards in 48 KiB of UTF-8 content. When cards
are capped, the page shows the signed total and how many cards are available.

Using the Nov 30 manifest, the v2 projection includes all 20 weekly cards in
7,530 bytes of content. The v1 content is 2,025 bytes and the full manifest is
195,800 bytes. The dashboard needs only the card projection. If full-manifest
inspection is added later, the publisher can upload the exact UTF-8 manifest bytes
under the existing signed SHA-256 on an agreed Blossom server. That feature would
need a byte limit, digest comparison before JSON parsing and a matching week.
The current reader performs no remote manifest lookup.

Card art uses content hashes on `blossom.primal.net`, whose current delivery host
is `r2a.primal.net`. The browser limits outbound connections, omits credentials
and referrers, checks the response's raster format and SHA-256, then displays a
local blob URL. The budget is 32 unique declarations, three simultaneous reads,
128 KiB and five seconds per image. Initials remain visible when an image fails.

#### Local review

Use Node 26 and `pnpm install --frozen-lockfile`. Run `pnpm run build:pages` and
serve `dist/` at the web root to review the official read-only site. For the fixture
preview run `node scripts/preview-insights.mjs` and open
`http://127.0.0.1:4481/insights/?week=2026-12-07`. The loopback relay on port 4482
returns an original, a duplicate and a correction signed by a disposable in-memory
key. This artificial week reuses Nov 30 card data. The fixture author is compiled
into the development session only. The Friday collector uses the official key for its unsigned review template.

### Publish an official Exosquare edition

On Friday, `prepare-weekly` collects the current UTC week, creates the v2 cards,
stages the unsigned release, and writes a readable preview plus the exact event
template and expected ID. A rerun reuses the same draft. Inspect both previews
before requesting the Exosquare signature. Then run the following from the
checkout that owns the queue.

```sh
node scripts/insights.mjs approve YYYY-MM-DD --relay wss://relay.nip46.com
node scripts/insights.mjs publish YYYY-MM-DD
```

For historical drafts, use `queue-release YYYY-MM-DD` and
`preview-snapshot YYYY-MM-DD` first. To approve several reviewed snapshots
in one Amber pairing, give `approve` their dates separated by spaces.
Each event requires its own matching signature. A retry picks up at the first
unsigned edition. Run `publish` for each date to verify its receipt and share link.

The release queue rechecks the previous official edition on its verified
relays and checks the relay's advertised size limit if the new event is larger.
For the first edition, `probe-relays YYYY-MM-DD` can establish compatibility
after authorization. That command sends a labeled, ten-minute probe from a
disposable key to each candidate relay. Select the official Exosquare
account in Amber for the approval. The CLI checks the account and the exact
event before saving the signed release and matching manifest. The separate
publish command submits that approved event, verifies read-back on a fresh
connection and records a per-relay receipt. Rerunning publish reuses the same
signed event and skips relays already serving it. For v2 it also runs the site’s
week query and confirms the selected event ID. Each subsequent page load can
discover the edition at `/insights/?week=YYYY-MM-DD` without a website change. The short social post is a
separate event.

### Prepare and sign an edition announcement

For v2, save optional announcement copy in
`.insights-queue/YYYY-MM-DD.nostr-post.txt` and end it with the query-string
edition URL. The snapshot and its cards are available independently of this note.
For v1 archives, the existing announcement flow expects the dated page and
its hosted share PNG.

```sh
node scripts/insights.mjs queue-post YYYY-MM-DD
node scripts/insights.mjs preview-post YYYY-MM-DD
node scripts/insights.mjs approve-post YYYY-MM-DD --relay wss://relay.nip46.com
```

Queueing a v2 announcement verifies relay discovery. To attach a branded image,
place the rendered PNG at `public/assets/insights/YYYY-MM-DD-share.png` and
publish that asset. Queueing checks the hosted bytes before it adds the
image URL and attachment metadata to the note. Amber approval saves the
signed note locally.

### Relay coverage and historical editions

Weekly collection fixes one UTC cutoff and pages each publication kind separately.
An inclusive timestamp cursor and event-ID deduplication handle overlap. A larger
same-second query checks a stalled cursor. An unconfirmed group of tied events,
a relay warning or a reader limit is reported in the preview. The scan continues
into older timestamps when possible.

The collector checks its verified publication IDs against earlier signed manifests,
local draft source IDs and optional lookup hints in `.insights-queue/known-event-ids.json`.
It requests missing IDs in bounded batches, checks signatures and applies deletions
before choosing the surviving heads. Broad-query omissions and unresolved IDs
appear in the signed coverage and mark the sample partial. A complete request
cannot establish what a relay no longer retains.

Weekly activity counts each selected head whose signed timestamp falls in the
Monday-to-Monday UTC week. Retrospective editions record both the historical cutoff
and the actual retrieval time and identify reconstructed points in chart data.

## Observed napplet journeys

The static compatibility page reads `src/data/observed-compatibility.json`.
To add a result, open the selected publication in the ordinary Hypergolic
launch review. Match its signed event ID and HTML SHA-256 to the Explorer
entry, exercise the published app, and retain the observation with the shell
build receipt. Record the actual date, platform and OS, shell version and commit,
and the build artifact SHA-256 when available. Include the steps that worked and
what prevented further progress. Use Functional for a completed journey, Partial
for a partially completed journey, and Blocked when the primary task could not
proceed. Each platform and shell build has its own row. Leave unobserved journeys
out of this data file.

Run `pnpm run build:pages` and open `/compatibility/` in the local preview.
The Explorer continues to display declared requirements. The Capabilities page
links to protocol and Lab evidence.
