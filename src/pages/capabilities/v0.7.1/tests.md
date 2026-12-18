---
layout: ../../../layouts/CapabilityTestReport.astro
title: Capability checks for v0.7.1
description: Signed Android upgrade and clean install, permission reviews, follow lists, reply recovery and podcast playback.
release: Hypergolic v0.7.1 · Android build 10
date: 18 December 2026
---

## Android

Two Android 16 emulators ran the [signed APK](https://github.com/nostrocket/hypergolic/releases/tag/v0.7.1). Its SHA-256 is `3bcc2fcc5bfc3274eac43377edcf61fbf78f9647291389901cd0799120ff968b`. The [build receipt](https://github.com/nostrocket/hypergolic/releases/download/v0.7.1/build.json) identifies the source and signing certificate.

- **Upgrade on 4 KiB pages.** Updating v0.7.0 in place kept the account, display preference, Home pin and two workspace cards. After a cold start, Ninefold Sudoku restored all 81 cells and the same number of hints.
- **Home updates.** A manual check advanced the time of the last successful check. Android accessibility reported **Check now** as enabled again. No newer version was available for that pin.
- **Clean install on 16 KiB pages.** Discover loaded eight results. A public profile disabled signing. Switching back restored the local signer and the original workspace after restart. Cancelling a permission review kept the filtered result. No external signer was installed.

On one development Android phone, CPU use on awake Home fell from 7.87% to 1.48% of one core across two 148-second measurements. Diagnostics was closed and no napplet was loaded. A loaded napplet behind Home keeps normal timing. Battery life and overnight memory use were outside this comparison.

## Follows and lists

Controlled tests read signed lists with 10,000 follows and exercised changes to a 5,000-member list. The shell checks the current revision before sending a replacement. The [publication limit](https://github.com/nostrocket/hypergolic/blob/v0.7.1/docs/common-social.md) can prevent saving a large list even when it can be read.

[Public list edits](https://github.com/nostrocket/hypergolic/blob/v0.7.1/docs/public-identity-data.md#public-list-membership) require renewed Lists access, Relay, Identity and a compatible signer. Checks covered adding and removing public members and preserving encrypted content. These were controlled checks. A live publication with an external signer remains unverified.

## Replies and readers

[Outbox checks](https://github.com/nostrocket/hypergolic/blob/v0.7.1/docs/outbox-routing.md) used a signed reply, its original destinations and each relay’s response. Missing evidence left delivery uncertain. Tests of anonymous zap receipts checked that the key and message stayed hidden. No payment or live public reply was sent during APK acceptance.

[Reader tests](https://github.com/nostrocket/hypergolic/blob/v0.7.1/docs/intent-interoperability.md) routed a note to two interchangeable test readers. In the signed Android app, the included Profile napplet opened after review and could be set and cleared as the default. An independently published replacement reader and a second shell remain unverified.

## Listening

Chromium and WebKit ran the runtime extracted from the signed APK with simulated native responses. Feed preview, playback, speed, end-of-episode sleep, saving and cancellation passed. Feed reads use [Resource](https://github.com/nostrocket/hypergolic/blob/v0.7.1/docs/resource-access.md). [End of chapter](https://github.com/nostrocket/hypergolic/blob/v0.7.1/docs/media-playback.md) is a shell control for supported MP3s with embedded chapter times. Its timing was tested separately in controlled cases.

The owner reported that the Android and iPhone development builds passed Wi-Fi checks for feed refresh, a different episode, playback while away from the napplet, 1.25× speed, screen lock, skip and resume. The public package covers Android only.

[Source](https://github.com/nostrocket/hypergolic/commit/a07a70ba54b83f3d72317cf22dfd041a85e98f95) · [CI checks](https://github.com/nostrocket/hypergolic/actions/runs/50042253188) · [Signing workflow](https://github.com/nostrocket/hypergolic/actions/runs/50045991266)
