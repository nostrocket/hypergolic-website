---
layout: ../../../layouts/CapabilityTestReport.astro
title: Capability checks for v0.3.0
description: What the signed Android release exercised, with separate development-build evidence for documents and provider calls.
release: Hypergolic v0.3.0 · Android build 3
date: 29 November 2026
---

Two Android 16 ARM64 emulators ran the distributed APK. One upgraded from public v0.2.0 on 4 KB pages. The other started fresh on 16 KB pages. Both installed copies matched SHA-256 `5bb68e953d6b4fa41d709ea883a03341c2229d4fd94d38abb80a93a0cfcf946e`. [Release notes](https://github.com/nostrocket/hypergolic/releases/tag/v0.3.0) · [Signed build receipt](https://github.com/nostrocket/hypergolic/releases/download/v0.3.0/build.json)

## Lists

Discover asked to recommend a named napplet. On the upgraded emulator, native signing review showed the active account, the public list event (kind 30267), two reachable destination relays and an excluded relay. Choosing **Reject** returned “Recommendation cancelled.” This check covered the review and cancellation path. A successful publication and a relay acknowledgement still need a separate test. [Recommendation contract](https://github.com/nostrocket/hypergolic/blob/v0.3.0/docs/discovery.md#details-and-public-recommendations)

## Outbox

On the fresh emulator, the published Follow Packs napplet requested Outbox routing. Cancelling the access review returned to Settings. On a second attempt, approving access opened Follow Packs and it displayed public packs with 36, 4 and 40 members. This exercised the guest’s read workflow. Individual Outbox protocol messages and publication acknowledgements remain unverified in this run. [Outbox implementation and limits](https://github.com/nostrocket/hypergolic/blob/v0.3.0/docs/outbox-routing.md)

## Documents and provider calls before release

Separate Android development builds exercised both features on a physical phone. In Notepad, the tester saved an edit, restarted Hypergolic and reopened the exact text through the document picker. With free CVM providers, Funclet’s artist search returned 20 results and Shiftfield displayed five board rows. The tagged reports identify the signed napplets and test conditions. Physical iPhone acceptance for the Notepad flow and the corrected provider lookup remains open. [Document checks](https://github.com/nostrocket/hypergolic/blob/v0.3.0/docs/documents.md#verification) · [Provider checks](https://github.com/nostrocket/hypergolic/blob/v0.3.0/docs/cvm.md)

The earlier six-domain phone report covers its own build and devices. [Android and iPhone results for v0.2.0](/capabilities/v0.2.0/tests/)
