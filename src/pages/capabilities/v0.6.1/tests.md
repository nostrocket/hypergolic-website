---
layout: ../../../layouts/CapabilityTestReport.astro
title: Capability checks for v0.6.1
description: Signed Android upgrade and fresh install results, followed by development phone checks for offline audio and automated checks for public feeds.
release: Hypergolic v0.6.1 · Android build 7
date: 15 December 2026
---

## Android

Two Android 16 ARM64 emulators ran the [release APK](https://github.com/nostrocket/hypergolic/releases/tag/v0.6.1) with SHA-256 `b05e21602494249557fe3316bd779f187bf901aa7bb7f5fee8c3bfe0478db084`. The [build receipt](https://github.com/nostrocket/hypergolic/releases/download/v0.6.1/build.json) identifies the signed file.

- **Upgrade on 4 KiB pages.** The account, pinned napplets, settings, relays and full saved Sudoku game survived the upgrade from v0.6.0.
- **Fresh install on 16 KiB pages.** Discover showed eight results. Permission review opened and could be cancelled. Signing was unavailable on the read-only profile. Returning to the local account restored signing. The app retained its state across a cold restart.

The signed APK checks covered 28 ARM64 libraries. They did not exercise an external signer or live Outbox delivery.

## Media

On a [development build](https://github.com/nostrocket/hypergolic/commit/78a10708b2fcd49854c334607513419501089972), an Android phone played a saved episode offline for 30 minutes with the screen locked. A listener confirmed clear speech at the start and end. The lock-screen controls paused playback, rewound 15 seconds, resumed and stopped it.

On the iPhone, a tester reopened the app offline and resumed a saved episode at the expected position. On both phones, the tester heard clear speech at 1.5× and confirmed that disconnecting headphones paused playback without switching to the speaker.

These phone checks used development builds. In the [release player](https://github.com/nostrocket/hypergolic/blob/v0.6.1/docs/media-playback.md), choose **Save offline** before Play for supported audio. The speaker menu offers speed and sleep timer controls.

## Resource

[Automated tests](https://github.com/nostrocket/hypergolic/blob/v0.6.1/tests/network/resource.test.ts) covered public HTTPS reads of RSS and Atom feeds. A second request for the same URL returned updated content. The tests also checked rejection of malformed feeds and document type declarations.

The [release limits](https://github.com/nostrocket/hypergolic/blob/v0.6.1/docs/resource-access.md) allow UTF-8 feeds up to 2 MiB. The napplet reads the feed as data and must request each media file separately.

## Release checks

All 17 jobs passed in the [release CI run](https://github.com/nostrocket/hypergolic/actions/runs/49446914372). The [Android workflow](https://github.com/nostrocket/hypergolic/actions/runs/49449213037) built and signed the APK. The [legacy manifest exception](https://github.com/nostrocket/hypergolic/issues/104) remains open.
