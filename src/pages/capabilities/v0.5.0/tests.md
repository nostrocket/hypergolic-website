---
layout: ../../../layouts/CapabilityTestReport.astro
title: Capability checks for v0.5.0
description: Signed Android installation and Outbox results, with earlier Android and iOS development checks for the new capabilities.
release: Hypergolic v0.5.0 · Android build 5
date: 10 December 2026
---

## Signed Android release

Two Android 16 ARM64 emulators ran the production APK with SHA-256 `9399f96e8d21c869ec898def2699be2dbb76bdda5cae0ae24dd9f13c2746ace7`. A clean install on 16 KiB pages cold-launched to Home and opened Discover. The 4 KiB emulator upgraded in place from v0.4.0, retaining the account, open workspace cards, network relay order and a saved game sound setting. [Signed build receipt](https://github.com/nostrocket/hypergolic/releases/download/v0.5.0/build.json) · [Release notes and download](https://github.com/nostrocket/hypergolic/releases/tag/v0.5.0)

## Outbox

Doc Review opened a public change and its Comments view on the signed Android APK. The shell accepted the five filters that the previous build rejected. A cold, connected run still showed “relay subscription unavailable” after 5 and 30 seconds, including with Ditto as the only Network relay. Doc Review could not find the referenced version `8f0ffd5` to display the file changes. An iOS 26.5 Simulator development build at `9206c0f8` opened the same change and its empty Comments panel. It also could not load the referenced version. [Published napplet results](/compatibility/)

On the upgraded Android emulator, Browse Printables displayed three verified public prints through one live Outbox filter. A separate automated test delivered a signed event matching only the fifth filter. The release accepts up to five filters in a live Outbox subscription and 32 in a one-time Outbox query. Raw Relay queries and subscriptions accept four. [Tagged Outbox implementation and limits](https://github.com/nostrocket/hypergolic/blob/v0.5.0/docs/outbox-routing.md)

## Catalog

Catalog Lab read the account’s verified local catalog on an Android API 35 emulator at `464c8832` and an iOS 26.5 Simulator at `c4e7f23d`. On Android, a tester selected a listed handler, approved the Intent review and opened Notepad. These Lab checks used development builds. [Catalog operations](https://github.com/nostrocket/hypergolic/blob/v0.5.0/docs/catalog.md)

## System

On the Android development emulator, System Lab stored a sample and read 8,192 bytes used out of a 524,288-byte quota. The named storage scope returned the same numbers. On the iOS Simulator, the Lab checked the capability list and the storage quota. Relay health and event-cache measurements remain unavailable in the release. [System responses and scope](https://github.com/nostrocket/hypergolic/blob/v0.5.0/docs/system-status.md)

## Resource

Resource Lab fetched and displayed the same immutable Hashtree PNG on the Android and iOS development builds. Both retrieved 5,446 bytes with SHA-256 `d4d06df6ffaa5ffeb478e414a0eb240bd1f8b3490428cf531a3539f189e50b3a`. The check exercised an immutable file read through Resource. [Supported immutable references](https://github.com/nostrocket/hypergolic/blob/v0.5.0/docs/resource-access.md#immutable-hashtree-reads)

## Keyboard

On the Android development emulator, a registered shortcut fired with an ordinary link focused, Enter activated the link, and typing the same letter in an input edited its value. The iOS Simulator confirmed registration and removal of the shortcut. Physical keyboard behavior remains unverified. [Keyboard profile](https://github.com/nostrocket/hypergolic/blob/v0.5.0/docs/capability-contract.md)

Earlier results retain the versions and devices on which they were observed. [v0.4.0 checks](/capabilities/v0.4.0/tests/) · [v0.3.0 checks](/capabilities/v0.3.0/tests/) · [v0.2.0 phone tests](/capabilities/v0.2.0/tests/)
