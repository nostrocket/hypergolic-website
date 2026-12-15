---
layout: ../../../layouts/CapabilityTestReport.astro
title: Capability checks for v0.6.2
description: Android upgrade and fresh install checks, plus playback requests tested with the runtime from the signed APK.
release: Hypergolic v0.6.2 · Android build 8
date: 15 December 2026
---

## Android

Two Android 16 emulators ran the [signed APK](https://github.com/nostrocket/hypergolic/releases/tag/v0.6.2). Its SHA-256 is `45d1c221bfa72d430d6272670f5a3b747a7f9eb268b274073bd26968893eb66b`. See the [build receipt](https://github.com/nostrocket/hypergolic/releases/download/v0.6.2/build.json).

- **Upgrade on 4 KiB pages.** The upgrade from v0.6.1 kept the account, pinned napplets, display settings, workspace and saved game.
- **Fresh install on 16 KiB pages.** The app opened after a clean installation.

Profile switching and cancelling an access review worked. Initial live lookups failed. After restarting the app, a retry with Ninefold succeeded.

## Media

The [optional listening extension](https://github.com/nostrocket/hypergolic/blob/v0.6.2/docs/media-playback.md#optional-listening-extension) lets a compatible napplet request speed changes, sleep timers, offline downloads and continuous playback. It requires background audio access. The shell asks you to approve the tracks before playback or download.

Chrome and WebKit ran the runtime extracted from the signed APK. All four types of request passed with simulated replies from the native player. These checks covered the interface between the napplet and the shell. They did not exercise playback or downloads on a physical phone. The [earlier phone checks](/capabilities/v0.6.1/tests/#media) used development builds.

## Release checks

[Automated checks](https://github.com/nostrocket/hypergolic/actions/runs/49496205718) covered the [release source](https://github.com/nostrocket/hypergolic/commit/76b605012471bfd3eeeeb6fa22b780cececf2708). The [Android workflow](https://github.com/nostrocket/hypergolic/actions/runs/49500991203) built and signed the APK.
