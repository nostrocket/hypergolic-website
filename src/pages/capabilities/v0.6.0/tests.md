---
layout: ../../../layouts/CapabilityTestReport.astro
title: Capability checks for v0.6.0
description: Signed Android install and upgrade results, with separate development checks for playback, nearby transfers and napplet access.
release: Hypergolic v0.6.0 · Android build 6
date: 14 December 2026
---

## Android

Two Android 16 ARM64 emulators ran the [published APK](https://github.com/nostrocket/hypergolic/releases/tag/v0.6.0) with SHA-256 `698bddd3f558b49d272b9d88edeb8fb1ff7b3b370be9e970cba5ac9a6fb8e3e5`. The signing certificate matched v0.5.0. [Build receipt](https://github.com/nostrocket/hypergolic/releases/download/v0.6.0/build.json)

- **Upgrade on 4 KiB pages.** The account, workspace cards, permissions, relay order and saved portrait setting survived. The first check ran before the napplet rendered. Once loaded, Ninefold Sudoku restored all 81 squares and the remaining hints.
- **Fresh install on 16 KiB pages.** Android System UI briefly stopped responding over Home. After waiting, the app opened Discover at full width. A read-only account disabled signing and publishing. Switching back restored the local signer. Discover showed eight results after a cold restart.

The following checks used development builds or automated tests. The signed APK checks did not exercise an external signer or live Outbox delivery.

## Audio

On the Android phone and iPhone, the [development build](https://github.com/nostrocket/hypergolic/commit/10aad84e909fb7f3b9f13d2b0af72d4c14a62a40) played an M4A episode after source approval. Home, return to the napplet, pause, resume and Stop worked. Android system controls paused and resumed playback while locked. The iPhone tester confirmed both lock-screen controls. A separate Android emulator run advanced 30 minutes while locked.

Startup can be slow. TalkBack can move behind the approval prompt, and remote rewind may leave the position unchanged. The [playback profile](https://github.com/nostrocket/hypergolic/blob/v0.6.0/docs/media-playback.md) explains the differences between a napplet’s player and the shell player.

## Bluetooth

On [earlier development builds](https://github.com/nostrocket/hypergolic/commit/b6fa33e1), an Android phone and iPhone exchanged an Outbox message and a 65,536-byte file in each direction over Bluetooth. The event IDs and file hashes matched. Withdrawing access during separate transfers stopped completion. Neither receiver found the interrupted file or message. A sender cannot rule out earlier delivery after dispatch.

## Delivery

A controlled test dropped an acknowledgement. The shell retried the same signed bytes only at the missing inbox. The napplet still saw an uncertain result. [Retry limits](https://github.com/nostrocket/hypergolic/blob/v0.6.0/docs/outbox-routing.md#internal-delivery-journal) · [Earlier v0.5.0 live checks](/capabilities/v0.5.0/tests/#outbox)

## Runtime

Android API 36 emulator and iOS 26.5 Simulator development checks covered early capability discovery, denied access, keyboard registration, editor exclusion, eight System queries, image reads, file revision conflicts, recovery after restart and Intent cancellation and return. Count returned an approximate zero. A positive exact count, populated cache and relay results, and physical keyboards remain unverified.

The [release CI run](https://github.com/nostrocket/hypergolic/actions/runs/49177569850) passed all 17 jobs. The [legacy manifest exception](https://github.com/nostrocket/hypergolic/issues/104) remains open.
