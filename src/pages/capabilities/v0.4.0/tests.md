---
layout: ../../../layouts/CapabilityTestReport.astro
title: Capability checks for v0.4.0
description: Results from the signed Android build and the development builds that exercised Nearby, documents, controllers and relay counts.
release: Hypergolic v0.4.0 · Android build 4
date: 9 December 2026
---

## Signed Android release

Two Android 16 ARM64 emulators ran the production-signed APK with SHA-256 `0eed932108808b5604e17098298e6e73e2194f892c38ffc0766d2d215a4b8b38`. The 4 KB page-size emulator upgraded from v0.3.0 and retained its account, workspace cards, relay order and Boost Ball sound setting. A fresh installation on 16 KB pages cold-launched to Home and opened Discover. [Release notes](https://github.com/nostrocket/hypergolic/releases/tag/v0.4.0) · [Signed build receipt](https://github.com/nostrocket/hypergolic/releases/download/v0.4.0/build.json)

On the fresh install, the default Lookup relays could not resolve Boost Ball. Adding `wss://relay.ditto.pub` to Lookup let the same address open the expected signed publication. The game rendered, opened Free Play setup and retained its sound setting across a restart. The test stopped at player setup, before driving or frame-rate measurement.

## Neighbor

On standalone development builds, an Android phone and an iPhone exchanged DingDong rings and signed BitChat messages with Wi-Fi and cellular off. QR invitations worked in both directions. The Android phone also presented an invitation over NFC for the iPhone to read. Each person reviewed the invitation and compared the Bluetooth code. These checks cover foreground connections between Hypergolic phones. [Nearby and invitations](https://github.com/nostrocket/hypergolic/blob/v0.4.0/docs/nap-support.md#neighbor) · [Transport checks](https://github.com/nostrocket/hypergolic/blob/v0.4.0/tools/conformance/neighbor/README.md)

## FS

In the published Notepad napplet on an Android development build, a tester selected a file from Downloads, edited the imported copy, saved it and reloaded the edit. Private Documents retain the selected bytes. The source file stays under the control of its device provider. [File operations and limits](https://github.com/nostrocket/hypergolic/blob/v0.4.0/docs/documents.md)

## Gamepad

On an iPhone development build, a tester played the published NES napplet with an Xbox controller. Chromium and WebKit replays checked focus transfers, neutral input on focus loss and silence after unsubscribing. [Controller checks and scope](https://github.com/nostrocket/hypergolic/blob/v0.4.0/docs/conformance.md#gamepad)

## Count

On an Android development build, Printable Detail displayed a project and opened its comments list without a numeric badge. It requested an exact count. A separate query to the same relay returned zero without an accuracy marker. The mobile host requires the relay to identify a result as exact before returning an exact zero. Browser and native transport checks covered the response rules. A relay-certified exact result on the phones remains unverified. [Count profile](https://github.com/nostrocket/hypergolic/blob/v0.4.0/docs/nap-support.md#event-counts) · [Count checks](https://github.com/nostrocket/hypergolic/blob/v0.4.0/docs/conformance.md#count)

Earlier reports retain their original build and device scope. [v0.3.0 checks](/capabilities/v0.3.0/tests/) · [v0.2.0 phone tests](/capabilities/v0.2.0/tests/)
