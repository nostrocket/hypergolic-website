// Public Android releases, newest first. Use the exact asset name from GitHub.
export const releases = [
  {
    tag: 'v0.3.0',
    date: '2026-11-29',
    apk: 'hypergolic-0.3.0-3-arm64.apk',
    summary: 'On Android 11 or later, use your screen lock to protect the workspace and choose which accounts require confirmation before signing. Save and reopen documents in Notepad, or swipe up to close a card in Overview.',
  },
  {
    tag: 'v0.2.0',
    date: '2026-11-19',
    apk: 'hypergolic-0.2.0-2-arm64.apk',
    summary: 'Pin favorites to Home, switch between napplets in Overview, and set touch controls for each game. Discover also shows recommendations from other Nostr users.',
  },
  {
    tag: 'v0.1.0',
    date: '2026-11-13',
    apk: 'hypergolic-0.1.0-1-arm64.apk',
    summary: 'Browse napplets, review the access they request, and reopen your saved workspace. Sign with a local key or an Android signer like Amber.',
  },
];

export const comingUp: string[] = [
  'Choose a file from your phone when a napplet asks you to open one. The napplet gets its own copy.',
  'Play compatible games with an Xbox controller on Android or iPhone. Buttons and sticks control only the active napplet.',
];
