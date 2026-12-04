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

## Napplet Insights prototype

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

### Publish an official Exosquare edition

Run these commands with the queued edition date:

```sh
node scripts/insights.mjs queue-release YYYY-MM-DD
node scripts/insights.mjs preview-snapshot YYYY-MM-DD
node scripts/insights.mjs approve YYYY-MM-DD --relay wss://relay.nip46.com
node scripts/insights.mjs publish YYYY-MM-DD
```

The release queue rechecks the previous official edition on its verified
relays and checks the relay's advertised size limit if the new event is larger.
For the first edition, `probe-relays YYYY-MM-DD` can establish compatibility
after authorization. That command sends a labeled, ten-minute probe from a
disposable key to each candidate relay. Select the official Exosquare
account in Amber for the approval. The CLI checks the account and the exact
event before saving the signed release and matching manifest. The separate
publish command submits that approved event, verifies read-back on a fresh
connection and records a per-relay receipt. Rerunning publish reuses the same
signed event and skips relays already serving it. The short social post is a
separate event.

### Prepare and sign an edition announcement

Host the rendered PNG at `public/assets/insights/YYYY-MM-DD-share.png`. Once
the dated page and image are live, save the post copy in
`.insights-queue/YYYY-MM-DD.nostr-post.txt`, ending with the dated edition URL.

```sh
node scripts/insights.mjs queue-post YYYY-MM-DD
node scripts/insights.mjs preview-post YYYY-MM-DD
node scripts/insights.mjs approve-post YYYY-MM-DD --relay wss://relay.nip46.com
```

Queueing verifies the live page, signed snapshot, and PNG before adding the
image URL and its media metadata to the note. Amber approval saves the signed
note locally.


### Weekly preparation

`node scripts/insights.mjs prepare-weekly` collects or reuses the current UTC
week's unsigned draft, renders its share card, and writes the readable review
and exact event template to the local queue. It skips an already-published
edition. Schedule this command on Friday and review the generated preview
before requesting Amber approval. The signing command checks that the event
ID still matches the preview for the official Exosquare key.


Weekly collection fixes one UTC observation cutoff and pages each relay's
publication heads using an inclusive timestamp cursor. It checks deletions
by exact event ID and address in batches, and records relay limits in the
preview. A relay marked complete finished the queries within the configured
budgets. The sample reflects what those relays made available at the cutoff.

Weekly activity counts observed publication heads whose signed event timestamp
falls in the edition's Monday-to-Monday UTC interval. Updates count once per
napplet, and older heads reached through pagination stay in the overall sample.
