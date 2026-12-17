---
layout: ../../../layouts/CapabilityTestReport.astro
title: Capability checks for v0.7.0
description: Signed Android upgrade, clean install, napplet updates and checks of the runtime used by compatible napplets.
release: Hypergolic v0.7.0 · Android build 9
date: 17 December 2026
---

## Android

Two Android 16 emulators ran the [signed APK](https://github.com/nostrocket/hypergolic/releases/tag/v0.7.0). Its SHA-256 is `be596ac62ade45460e4feea51a3c6e9adcc9b923d351810b63330356dc5936e2`. The [build receipt](https://github.com/nostrocket/hypergolic/releases/download/v0.7.0/build.json) records the signing certificate and source.

- **Upgrade on 4 KiB pages.** An in-place update from v0.6.2 kept the identity, display preference, Home pin and two workspace cards. After a cold start, Ninefold Sudoku restored all 81 cells and the hint count.
- **Home updates.** A manual check advanced the last successful check time for the retained pin. No new version was available. Android still reported the button as busy to accessibility tools after the visible label returned to Check now.
- **Clean install on 16 KiB pages.** Discover loaded eight results after a cold start. Switching to a read-only profile disabled signing. Switching back restored the local signer. Ninefold Sudoku reached permission review on the first attempt and cancelling preserved the search result. No external signer was installed.

## Default napplets and relay recovery

You can choose a compatible handler for each task in [Default Napplets](https://github.com/nostrocket/hypergolic/blob/v0.7.0/docs/intent-inc.md). The signed Android app opened the included Profile napplet after access review. Setting it as the default and clearing that choice both worked. The [companion tests](https://github.com/nostrocket/hypergolic/blob/v0.7.0/docs/intent-interoperability.md) used an unsigned note reader. Handoffs to an independent reader and use on a second shell remain unverified.

Controlled tests covered interrupted relay lookups and resuming subscriptions. Extended Wi-Fi interruptions on physical phones remain unverified. The [release checks](https://github.com/nostrocket/hypergolic/actions/runs/49975381701) passed with one [known gap for legacy manifests](https://github.com/nostrocket/hypergolic/issues/104).

## Media

Chromium and WebKit exercised the runtime extracted from the signed APK with simulated native player replies. Requests for playback speed, a sleep timer, continuous listening and offline downloads passed. These tests do not establish audio quality or background playback on physical devices.

## Release checks

[Source commit](https://github.com/nostrocket/hypergolic/commit/8cf905f948f2fbf40ac0f5ad2369b874e2188ab1) · [Android signing workflow](https://github.com/nostrocket/hypergolic/actions/runs/49978337489) · [Capability models](https://github.com/nostrocket/hypergolic/actions/runs/49975381754)
