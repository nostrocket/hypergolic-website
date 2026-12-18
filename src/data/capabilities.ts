export const capabilityRelease = 'v0.7.1';
export const capabilityReviewDate = '2026-12-19';
export const releaseSource = `https://github.com/nostrocket/hypergolic/blob/${capabilityRelease}`;
const releaseGrants = { label: 'Release grants', url: `${releaseSource}/src/runtime/capability-protocol.ts` };

const testedPhones = ['Android 16 phone', 'iPhone 16 (iOS 27.0.1)'] as const;

const draftSource = 'https://github.com/napplet/naps/blob';

export const support = {
  full: { label: 'Full support', symbol: '●' },
  partial: { label: 'Partial support', symbol: '◐' },
  none: { label: 'No support', symbol: '○' },
} as const;

export const tokenBands = {
  XXS: 'under 15k',
  XS: '15k–40k',
  S: '40k–100k',
  M: '100k–250k',
  L: '250k–500k',
  XL: '500k–900k',
  XXL: '900k–2M+',
} as const;

type Estimate = {
  size: keyof typeof tokenBands;
  scope?: string;
  tokens?: string;
};

type Capability = {
  domain: string;
  status: keyof typeof support;
  detail: string;
  remaining: string;
  verification?: { release: string; platforms: readonly string[]; evidence: string };
  estimates: Estimate[];
  references: { label: string; url: string }[];
};

export const capabilities: Capability[] = [
  {
    domain: 'storage', status: 'full',
    detail: 'Read, write, remove and list values in shared or per-instance storage. Each account, publisher and napplet version has its own storage. Each namespace allows 256 keys and 1 MiB in total, with up to 512 KiB per value.',
    remaining: 'The linked phone tests cover v0.2.0. Verification on this release is pending.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#storage' },
    estimates: [],
    references: [
      { label: 'v0.7.1 checks', url: '/capabilities/v0.7.1/tests/#android' },
      { label: 'Storage limits', url: `${releaseSource}/docs/workspace-storage.md` },
      { label: 'v0.7.0 checks', url: '/capabilities/v0.7.0/tests/#android' },
      { label: 'v0.6.1 checks', url: '/capabilities/v0.6.1/tests/#android' },
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#android' },
      { label: 'Release contract', url: `${releaseSource}/docs/capability-contract.md` },
      { label: 'Storage operations', url: `${releaseSource}/src/runtime/capability-broker.ts` },
      { label: 'Storage draft', url: `${draftSource}/4f4cf0ca7ecbd24c284a5d63bcd85e3de6af37ca/naps/NAP-STORAGE.md` },
    ],
  },
  {
    domain: 'common', status: 'full',
    detail: 'Convert NIP-19 identifiers, look up profiles, read and edit follows, react and report. Profile reads need Relay or Outbox. Follows need Identity. Social writes need approval, Identity and either Relay or Outbox.',
    remaining: 'Follow replacements allow 960 KiB per signed frame. Reactions and reports allow 8 KiB. A readable follow list can still be too large to replace.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#common' },
    estimates: [{ size: 'S' }],
    references: [
      { label: 'v0.7.1 checks', url: '/capabilities/v0.7.1/tests/#follows-and-lists' },
      { label: 'Release social operations', url: `${releaseSource}/docs/common-social.md` },
      { label: 'Social publication', url: `${releaseSource}/src/common/social-plan.ts` },
      { label: 'Common draft', url: `${draftSource}/8cd0eae8550575771bb616a384e2dfbcade31673/naps/NAP-COMMON.md` },
    ],
  },
  {
    domain: 'config', status: 'partial',
    detail: 'Register settings, open the shell editor and subscribe to changes. Saved choices override new defaults for the same account and verified napplet version.',
    remaining: 'Some valid schemas exceed the limits of 128 properties or 64 choices per field. Schemas also have a four-level depth limit, 32 KiB and 2,048 JSON nodes.',
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Schema checks', url: `${releaseSource}/tests/presentation/config-schema.test.ts` },
      { label: 'Release behavior', url: `${releaseSource}/docs/notifications-configuration.md` },
      { label: 'Schema validation', url: `${releaseSource}/src/presentation/config-schema.ts` },
      { label: 'Config draft', url: `${draftSource}/bed9cb5b1e7c9b5babee8870aa18b12949af1d62/naps/NAP-CONFIG.md` },
    ],
  },
  {
    domain: 'cvm', status: 'partial',
    detail: 'Discover providers, look up tools, read resources and review encrypted calls to free tools. Renew earlier grants to use the directory.',
    remaining: 'Calls need the app in the foreground and time out after two minutes. Sessions close when the operation finishes. Paid calls and persistent provider subscriptions are unavailable.',
    estimates: [{ size: 'S', scope: 'Free-provider profile' }, { size: 'XXL', tokens: '900k–2M', scope: 'Broader paid ecosystem' }],
    references: [
      { label: 'Request limits', url: `${releaseSource}/src/cvm/cvm-contract.ts` },
      { label: 'Provider directory', url: `${releaseSource}/docs/cvm.md#selected-behavior` },
      { label: 'Pre-release Android provider tests', url: `${releaseSource}/docs/cvm.md#published-provider-checks` },
      { label: 'CVM request dispatch', url: `${releaseSource}/src/cvm/cvm-session.ts` },
      { label: 'CVM draft', url: `${draftSource}/28cf1bdb5c6412bfbfcecb79a5a5121e18376f2f/naps/NAP-CVM.md` },
    ],
  },
  {
    domain: 'identity', status: 'full',
    detail: 'Read the connected signer’s public key and get notified when it changes. Look up the account’s profile, relays, follows, badges, mutes, blocks, lists and received zap receipts.',
    remaining: 'Sensitive reads need separate approval. Bookmarks expose public entries only. Anonymous receipts hide the sender’s key and message. Disconnecting the signer clears the key.',
    estimates: [{ size: 'M' }],
    references: [
      { label: 'Identity change checks', url: `${releaseSource}/tests/native/identity-data/ShellUserProof.kt` },
      { label: 'v0.7.1 checks', url: '/capabilities/v0.7.1/tests/#replies-and-readers' },
      { label: 'v0.7.0 checks', url: '/capabilities/v0.7.0/tests/#android' },
      { label: 'Release identity coverage', url: `${releaseSource}/docs/public-identity-data.md` },
      { label: 'Identity reads', url: `${releaseSource}/src/identity/identity-projection.ts` },
      { label: 'Identity draft', url: `${draftSource}/005a70fd3e3f80f8221219c298c3a74170735b82/naps/NAP-IDENTITY.md` },
    ],
  },
  {
    domain: 'inc', status: 'full',
    detail: 'Send approved messages on exact topics such as napplet:ping, or open a channel to a running view. Each subscription has its own handle, even when two use the same callback.',
    remaining: 'Channels close when Hypergolic enters the background. Routing and channel checks on production devices are pending.',
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Topic validation', url: `${releaseSource}/src/routing/routing-contract.ts` },
      { label: 'Guest runtime dependency', url: `${releaseSource}/runtime/package.json` },
      { label: 'Topic and channel tests', url: `${releaseSource}/tests/routing/inc.test.ts` },
      { label: 'Release routing', url: `${releaseSource}/docs/intent-inc.md` },
      { label: 'Channel routing', url: `${releaseSource}/src/routing/routing-broker.ts` },
      { label: 'INC draft', url: `${draftSource}/005a70fd3e3f80f8221219c298c3a74170735b82/naps/NAP-INC.md` },
    ],
  },
  {
    domain: 'intent', status: 'full',
    detail: 'Find installed napplets and ask one to open a profile, display a note or handle another task. Set or clear a default per account in Settings → Default Napplets.',
    remaining: 'The handler must advertise the matching task. Opening a closed handler requires focus. Sharing still needs approval, and a recommendation never installs a napplet automatically.',
    estimates: [{ size: 'M' }],
    references: [
      { label: 'Handler selection', url: `${releaseSource}/src/routing/intent-selection.ts` },
      { label: 'v0.7.1 checks', url: '/capabilities/v0.7.1/tests/#replies-and-readers' },
      { label: 'v0.7.0 checks', url: '/capabilities/v0.7.0/tests/#default-napplets-and-relay-recovery' },
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#runtime' },
      { label: 'Release routing', url: `${releaseSource}/docs/intent-inc.md` },
      { label: 'Manifest selection', url: `${releaseSource}/src/napplets/verified-artifact.ts` },
      { label: 'Intent draft', url: `${draftSource}/005a70fd3e3f80f8221219c298c3a74170735b82/naps/NAP-INTENT.md` },
    ],
  },
  {
    domain: 'keys', status: 'partial',
    detail: 'Register up to 32 actions per view. Hypergolic reserves each shortcut across open views. A second action requesting the same shortcut stays unbound.',
    remaining: 'Shortcuts can use a single letter, digit, Space or arrow key. Modifier combinations stay unbound. Editors keep their own input.',
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Binding rules', url: `${releaseSource}/runtime/src/keys-adapter.ts` },
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#runtime' },
      { label: 'Build 5 checks', url: '/capabilities/v0.5.0/tests/#keyboard' },
      { label: 'Release key policy', url: `${releaseSource}/docs/capability-contract.md` },
      { label: 'Key forwarding', url: `${releaseSource}/runtime/patches/@kehto__shell@0.20.0.patch` },
      { label: 'Keys draft', url: `${draftSource}/f3292a15479a5a99520e89176abba51d6d9a9cef/naps/NAP-KEYS.md` },
    ],
  },
  {
    domain: 'link', status: 'full',
    detail: 'Open an approved HTTPS link or a verified named napplet. Discover explains failed opens. After you decline a napplet’s request, later requests from it wait for you to tap Review request.',
    remaining: 'HTTPS handoff depends on the device’s installed handlers. Other link types are unavailable.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#link' },
    estimates: [{ size: 'XS' }],
    references: [
      { label: 'v0.7.0 checks', url: '/capabilities/v0.7.0/tests/#android' },
      { label: 'Release link policy', url: `${releaseSource}/docs/external-links.md` },
      { label: 'Link request handling', url: `${releaseSource}/runtime/src/link-adapter.ts` },
      { label: 'Link draft', url: `${draftSource}/100e5c939ae6b1ea82cc58587c6da45a1cf8a760/naps/NAP-LINK.md` },
    ],
  },
  {
    domain: 'media', status: 'full',
    detail: 'Use a napplet’s own foreground player or ask Hypergolic to play an approved HTTPS source. Both support playback controls, status updates, audio focus and session shutdown. Recorded MP3 and AAC/M4A audio can continue while locked.',
    remaining: 'MP4 video and live MP3 radio stay in the foreground. Radio stops at 15 minutes or 32 MiB. Segmented streams are unavailable. Hypergolic’s optional listening extension adds speed controls, sleep timers, offline saves and up to four approved tracks. Changing the list needs fresh approval. Saves allow 256 MiB per file and 1 GiB total. End of chapter works with supported MP3 chapter times.',
    estimates: [{ size: 'L' }],
    references: [
      { label: 'Playback and session tests', url: `${releaseSource}/runtime/tests/finite-media.spec.ts` },
      { label: 'v0.7.1 checks', url: '/capabilities/v0.7.1/tests/#listening' },
      { label: 'v0.7.0 checks', url: '/capabilities/v0.7.0/tests/#media' },
      { label: 'v0.6.2 checks', url: '/capabilities/v0.6.2/tests/#media' },
      { label: 'v0.6.1 checks', url: '/capabilities/v0.6.1/tests/#media' },
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#audio' },
      { label: 'Release playback profile', url: `${releaseSource}/docs/media-playback.md` },
      { label: 'Media message handling', url: `${releaseSource}/runtime/src/media-wire.ts` },
      { label: 'Media draft', url: `${draftSource}/7806f438530251fce5129f8e6239d6b642278759/naps/NAP-MEDIA.md` },
    ],
  },
  {
    domain: 'notify', status: 'full',
    detail: 'In-app notifications with channel permissions, badges, action buttons, body clicks and dismissals.',
    remaining: 'The linked phone tests cover v0.2.0. Verification on this release is pending.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#notify' },
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Release behavior', url: `${releaseSource}/docs/notifications-configuration.md` },
      { label: 'Notification centre', url: `${releaseSource}/src/shell/Notifications.tsx` },
      { label: 'Notify draft', url: `${draftSource}/67877ef6c31ec8acee3125c1d8b4c781010e37dc/naps/NAP-NOTIFY.md` },
    ],
  },
  {
    domain: 'outbox', status: 'full',
    detail: 'Look up relay preferences, fetch an event by ID, query with up to 32 filters or subscribe with up to five. After approval, Hypergolic signs once and sends the same event to the selected relays and required inboxes.',
    remaining: 'Retries target unconfirmed public destinations with the same account, version and grant in the foreground. A missing acknowledgement can leave delivery uncertain. A napplet can check a public reply against its original inboxes.',
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Publication routing tests', url: `${releaseSource}/tests/outbox/publication-plan.test.ts` },
      { label: 'v0.7.1 checks', url: '/capabilities/v0.7.1/tests/#replies-and-readers' },
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#delivery' },
      { label: 'Delivery retries', url: `${releaseSource}/docs/outbox-routing.md#internal-delivery-journal` },
      { label: 'Build 5 checks', url: '/capabilities/v0.5.0/tests/#outbox' },
      { label: 'Build 3 public reads', url: '/capabilities/v0.3.0/tests/#outbox' },
      { label: 'Release routing', url: `${releaseSource}/docs/outbox-routing.md` },
      { label: 'Publication plan', url: `${releaseSource}/src/outbox/publication-plan.ts` },
      { label: 'Outbox draft', url: `${draftSource}/8865f73d52a4864afee145f28d26520476273927/naps/NAP-OUTBOX.md` },
    ],
  },
  {
    domain: 'relay', status: 'partial',
    detail: 'Query or subscribe with up to four filters. Live feeds can reconnect and report possible gaps. Review publication of public events or encrypted kind 4 messages. Recipient reads require separate permission and a private connection to the shell.',
    remaining: 'Encrypted publication and reads cover kind 4 messages with one recipient and a local signer using NIP-44 or NIP-04. Private reads require separate kind 4 filters. Mixed public and private feeds are unavailable.',
    estimates: [{ size: 'L' }],
    references: [
      { label: 'Private message checks', url: `${releaseSource}/tools/conformance/relay.mjs` },
      { label: 'v0.7.0 checks', url: '/capabilities/v0.7.0/tests/#default-napplets-and-relay-recovery' },
      { label: 'Encrypted messages', url: `${releaseSource}/docs/relay-subscriptions.md#encrypted-relay-messages` },
      { label: 'Release contract', url: `${releaseSource}/docs/capability-contract.md` },
      { label: 'Subscription delivery', url: `${releaseSource}/src/network/relay-subscriptions.ts` },
      { label: 'Relay draft', url: `${draftSource}/9f30b3505335a52c574ff570576687d6467021ff/naps/NAP-RELAY.md` },
    ],
  },
  {
    domain: 'resource', status: 'full',
    detail: 'Inspect supported schemes, fetch a file or an ordered batch and cancel pending reads. Sources include HTTPS, Blossom, data URLs, one-hop Nostr events and verified Hashtree files by hash or signed root. Static SVGs render as PNG when supported.',
    remaining: 'Up to eight URLs per batch and 10 MiB per file. UTF-8 RSS and Atom feeds allow 2 MiB. Redirect destinations stay private. Owner-only Hashtree roots are blocked. Reads return complete files, without streaming or directory listings.',
    estimates: [{ size: 'M', scope: 'Resource reads with a Hashtree backend' }],
    references: [
      { label: 'Batch and encoding tests', url: `${releaseSource}/tests/network/resource-transfer.test.ts` },
      { label: 'v0.7.1 checks', url: '/capabilities/v0.7.1/tests/#listening' },
      { label: 'v0.6.1 checks', url: '/capabilities/v0.6.1/tests/#resource' },
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#runtime' },
      { label: 'Build 5 checks', url: '/capabilities/v0.5.0/tests/#resource' },
      { label: 'Supported schemes', url: `${releaseSource}/src/resources/resource-contract.ts` },
      { label: 'Release resource profile', url: `${releaseSource}/docs/resource-access.md` },
      { label: 'Resource response', url: `${releaseSource}/runtime/src/resource-adapter.ts` },
      { label: 'Resource draft', url: `${draftSource}/ae5b9c64ab8a4d8909f288829a01e99d6bd713bc/naps/NAP-RESOURCE.md` },
    ],
  },
  {
    domain: 'shell', status: 'full',
    detail: 'Modern napplets can discover available domains and use them immediately. Each gets one snapshot of its own capabilities and services, also available to late listeners.',
    remaining: 'The older read-only bridge has no Shell domain. Legacy window messages still require a handshake.',
    estimates: [{ size: 'XS' }],
    references: [
      { label: 'Readiness contract', url: `${releaseSource}/docs/capability-contract.md#shell-readiness` },
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#runtime' },
      { label: 'Early discovery checks', url: `${releaseSource}/tools/conformance/host.mjs` },
      { label: 'Published guest transports', url: `${releaseSource}/docs/published-open.md#guest-transport` },
      { label: 'Startup behavior', url: `${releaseSource}/runtime/patches/@kehto__shell@0.20.0.patch` },
      { label: 'Session readiness', url: `${releaseSource}/runtime/src/main.ts` },
      { label: 'Shell draft', url: `${draftSource}/005a70fd3e3f80f8221219c298c3a74170735b82/naps/NAP-SHELL.md` },
    ],
  },
  {
    domain: 'theme', status: 'full',
    detail: 'Supplies background, text and primary colours and broadcasts changes when the system switches appearance.',
    remaining: 'The linked phone tests cover v0.2.0. Verification on this release is pending.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#theme' },
    estimates: [{ size: 'XS' }],
    references: [
      { label: 'Theme service', url: `${releaseSource}/runtime/src/shell-theme.ts` },
      { label: 'Theme draft', url: `${draftSource}/005a70fd3e3f80f8221219c298c3a74170735b82/naps/NAP-THEME.md` },
    ],
  },
  {
    domain: 'upload', status: 'full',
    detail: 'Select one file even when a napplet offers multiple selection. Approve a Blossom upload, follow progress and receive its URL, SHA-256, size and media type.',
    remaining: 'The linked phone tests cover v0.2.0. Verification on this release is pending.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#upload' },
    estimates: [{ size: 'M' }],
    references: [
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#bluetooth' },
      { label: 'Release upload workflow', url: `${releaseSource}/docs/upload-access.md` },
      { label: 'Upload completion', url: `${releaseSource}/src/uploads/upload-service.ts` },
      { label: 'Upload draft', url: `${draftSource}/f5cc981e527e2cc1572793a7a6e5082e5271ac49/naps/NAP-UPLOAD.md` },
    ],
  },
  {
    domain: 'neighbor', status: 'full',
    detail: 'Create or leave a neighborhood, check reachable peers, invite others, mute authors and control sharing. Approve invitations by QR or NFC and review shared napplet updates offline.',
    remaining: 'Bluetooth discovery runs in the foreground and needs Android 12 or later on Android. Events and files need separate Relay, Outbox, Resource or Upload access. Neighborhood Outbox reads omit full-text search.',
    estimates: [],
    references: [
      { label: 'Sharing withdrawal tests', url: `${releaseSource}/tests/runtime/neighbor-peer-content.test.ts` },
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#bluetooth' },
      { label: 'Nearby checks', url: '/capabilities/v0.4.0/tests/#neighbor' },
      { label: 'Release operations', url: `${releaseSource}/docs/nap-support.md#neighbor` },
      { label: 'Neighbor draft', url: `${draftSource}/e17ceb62a74f6bbbc29b80cce014ddaee9fb9b6b/naps/NAP-NEIGHBOR.md` },
    ],
  },
  {
    domain: 'mesh', status: 'none',
    detail: 'Historical, withdrawn proposal. Experimental LAN code is present but unavailable to napplets in ordinary builds.',
    remaining: 'Hypothetical completion of the withdrawn draft would integrate paired LAN components in ordinary builds and verify pairing, delivery, forwarding and revocation on devices.',
    estimates: [{ size: 'L' }],
    references: [
      releaseGrants,
      { label: 'Mesh implementation guide', url: `${releaseSource}/docs/mesh-lan-profile.md` },
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/122' },
    ],
  },
  {
    domain: 'value', status: 'none',
    detail: 'No value-transfer or zap API.',
    remaining: 'Integrate one wallet backend for quotes, approval, sending and status. Recover interrupted payments without paying twice when the first outcome is unknown.',
    estimates: [{ size: 'XL' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/30' },
    ],
  },
  {
    domain: 'pow', status: 'none',
    detail: 'No proof-of-work API.',
    remaining: 'Implement queued, cancellable proof-of-work jobs with progress, pause, resume and approved publication. Test battery use and foreground transitions on devices.',
    estimates: [{ size: 'M' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/39' },
    ],
  },
  {
    domain: 'blossom', status: 'none',
    detail: 'Blossom reads and uploads are available through resource and upload. The standalone Blossom API is unavailable.',
    remaining: 'Extend existing verified reads and approved uploads with standalone endpoints, server lists, authorization and blob management, including deletion.',
    estimates: [{ size: 'L' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/71' },
    ],
  },
  {
    domain: 'hashtree', status: 'none',
    detail: 'Resource can read files by hash and through signed mutable roots. There is no standalone Hashtree grant.',
    remaining: 'Directory listing, writes, root publication and pin management remain unavailable.',
    estimates: [{ size: 'XL' }],
    references: [
      { label: 'Hashtree file reads', url: `${releaseSource}/docs/resource-access.md#hashtree-reads` },
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/73' },
    ],
  },
  {
    domain: 'fs', status: 'full',
    detail: 'Read and write private files, create folders, move and remove entries, choose files or folders and watch for changes. Browse device files imports a copy of one file.',
    remaining: 'Renew older flat-directory grants to use folders. Each account and napplet gets 8 MiB for up to 128 files and folders, with 2 MiB per file. Each view can watch eight paths. Changes can arrive together.',
    estimates: [{ size: 'L' }],
    references: [
      { label: 'File and folder tests', url: `${releaseSource}/tests/storage/documents.test.ts` },
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#runtime' },
      { label: 'File picker checks', url: '/capabilities/v0.4.0/tests/#fs' },
      { label: 'Documents and device checks', url: `${releaseSource}/docs/documents.md` },
      { label: 'File operations', url: `${releaseSource}/src/files/documents.ts` },
      { label: 'File System draft', url: `https://github.com/hzrd149/naps/blob/bd1b9e912f05203bf38f7a1b04f920744fe6d625/naps/NAP-FS.md` },
    ],
  },
  {
    domain: 'torrent', status: 'none',
    detail: 'No standalone API.',
    remaining: 'Embed a torrent engine on both platforms. Add retained jobs, file selection, verified range reads, seeding, recovery and storage controls.',
    estimates: [{ size: 'XXL' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/72' },
    ],
  },
  {
    domain: 'nzb', status: 'none',
    detail: 'No standalone API.',
    remaining: 'Integrate an external downloader, queue, history and job controls. Authorize access to completed output separately. An embedded Usenet engine would add scope.',
    estimates: [{ size: 'M' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/136' },
    ],
  },
  {
    domain: 'soulseek', status: 'none',
    detail: 'No standalone API.',
    remaining: 'Integrate a reusable Soulseek engine for search, peer browsing, downloads, transfer controls and bounded access to completed files.',
    estimates: [{ size: 'XL' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/135' },
    ],
  },
  {
    domain: 'git', status: 'none',
    detail: 'No standalone API.',
    remaining: 'Integrate scoped repository handles and object reads. The estimate includes writes and publication. The five required read and lifetime operations would take less work.',
    estimates: [{ size: 'XL' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/137' },
    ],
  },
  {
    domain: 'catalog', status: 'full',
    detail: 'Read a snapshot of verified named napplets cached for the active account, including their roles, conventions and current handlers. Applications without an advertised role also appear.',
    remaining: 'Parameter details appear only when verifiable. The shell allows one scan at a time, one per account every five seconds, and up to 512 KiB per snapshot.',
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Build 5 checks', url: '/capabilities/v0.5.0/tests/#catalog' },
      { label: 'Verified local catalog', url: `${releaseSource}/docs/catalog.md` },
      { label: 'Catalog draft', url: `${draftSource}/7573383ffe33b9ef7c57248ec84736cc93d8d184/naps/NAP-CATALOG.md` },
      releaseGrants,
    ],
  },
  {
    domain: 'count', status: 'full',
    detail: 'Count public events matching any of up to four filters on the first configured network relay. Count works without Relay access. Ask for an exact count or allow an estimate.',
    remaining: 'Each filter needs public event kinds and an author, event ID or tag. Broad and private queries are excluded. An exact request fails if the relay cannot confirm accuracy.',
    estimates: [],
    references: [
      { label: 'Exact and estimated counts', url: `${releaseSource}/docs/conformance.md#count` },
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#runtime' },
      { label: 'Count checks', url: '/capabilities/v0.4.0/tests/#count' },
      { label: 'Release operations', url: `${releaseSource}/docs/nap-support.md#event-counts` },
      { label: 'Count draft', url: `${draftSource}/9353a0c6c02c595f7e65ebd6df3802a7a45fc6bf/naps/NAP-COUNT.md` },
    ],
  },
  {
    domain: 'dm', status: 'none',
    detail: 'Relay supports reviewed kind 4 messages. There is no standalone DM grant.',
    remaining: 'A separate messaging API with conversation history and relay recovery remains unavailable.',
    estimates: [{ size: 'XL' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/74' },
    ],
  },
  {
    domain: 'email', status: 'none',
    detail: 'No napplet-facing API.',
    remaining: 'Implement accounts, credentials, mailbox and thread reads, composition and sending. Give reader and composer napplets separate grants.',
    estimates: [{ size: 'XL' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/139' },
    ],
  },
  {
    domain: 'lists', status: 'partial',
    detail: 'With Relay access, review changes to up to 16 napplet recommendations. Add or remove up to 16 public members of a mute list, follow set or starter pack with Relay, Identity and a compatible signer. Private bookmark changes require Relay, Identity and a local signer.',
    remaining: 'Removing a member requires explicit public visibility. Removing both public and private entries in one request is unavailable. Private bookmark changes need explicit private visibility. Conflicting edits can require a fresh review.',
    estimates: [{ size: 'M' }],
    references: [
      { label: 'Supported changes', url: `${releaseSource}/src/lists/bookmarks-contract.ts` },
      { label: 'v0.7.1 checks', url: '/capabilities/v0.7.1/tests/#follows-and-lists' },
      { label: 'Public list members', url: `${releaseSource}/docs/public-identity-data.md#public-list-membership` },
      { label: 'Private bookmark changes', url: `${releaseSource}/docs/public-identity-data.md#private-bookmark-changes` },
      { label: 'Public recommendations', url: `${releaseSource}/docs/discovery.md#details-and-public-recommendations` },
      { label: 'List operations', url: `${releaseSource}/src/lists/napplet-recommendations.ts` },
      { label: 'Build 3 signing review', url: '/capabilities/v0.3.0/tests/#lists' },
      { label: 'Lists draft', url: `${draftSource}/7cf00cdb7bca6bb59dc5ef082e9fe8ac9278fa46/naps/NAP-LISTS.md` },
    ],
  },
  {
    domain: 'navigation', status: 'none',
    detail: 'The shell handles Back, Overview and fullscreen navigation. Napplets have no Navigation API for their own history.',
    remaining: 'Keep per-instance history of committed intent locations. Replay Back and Forward to the same instance and reconcile the location it reports.',
    estimates: [{ size: 'M' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/126' },
    ],
  },
  {
    domain: 'ble', status: 'none',
    detail: 'No napplet-facing API.',
    remaining: 'Add device selection, scoped GATT sessions, service discovery, reads, writes, notifications and teardown. Test real peripherals on both platforms.',
    estimates: [{ size: 'L' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/62' },
    ],
  },
  {
    domain: 'capture', status: 'none',
    detail: 'No napplet-facing API.',
    remaining: 'Add microphone consent, native recording, bounded encoded output, cancellation and teardown on interruption or account change. Test physical microphones on both platforms.',
    estimates: [{ size: 'M' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/94' },
    ],
  },
  {
    domain: 'display', status: 'none',
    detail: 'No napplet-facing API.',
    remaining: 'Integrate one documented display backend. Enumerate devices, issue opaque IDs, translate logical RGB updates and handle disconnects.',
    estimates: [{ size: 'M' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/97' },
    ],
  },
  {
    domain: 'gamepad', status: 'full',
    detail: 'Read connected controllers through the Gamepad API. Buttons and sticks control the focused napplet. Other subscribers see connection changes and neutral input.',
    remaining: 'Touch checks on the signed v0.5.0 APK did not exercise a controller. Controller and focus checks used development builds and browser fixtures.',
    estimates: [],
    references: [
      { label: 'Controller checks', url: '/capabilities/v0.4.0/tests/#gamepad' },
      { label: 'Focus and disconnect checks', url: `${releaseSource}/docs/conformance.md#gamepad` },
      { label: 'Gamepad draft', url: `${draftSource}/0b28f77e3dfa0f07dd7c0f9d61a7090ee99f3a5e/naps/NAP-GAMEPAD.md` },
    ],
  },
  {
    domain: 'location', status: 'none',
    detail: 'No napplet-facing API.',
    remaining: 'Mediate coarse, precise and background access separately. Reconcile OS permissions and grants and enforce the restriction on direct WebView geolocation.',
    estimates: [{ size: 'L' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/125' },
    ],
  },
  {
    domain: 'motion', status: 'none',
    detail: 'No napplet-facing API.',
    remaining: 'Mediate native sensor sampling with permission and focus checks. Verify that unfocused frames cannot keep reading sensors directly.',
    estimates: [{ size: 'M' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/124' },
    ],
  },
  {
    domain: 'serial', status: 'none',
    detail: 'No napplet-facing API.',
    remaining: 'Implement device selection, open, read, write, close, permissions and disconnect recovery. Assumes a chosen accessory with a viable transport on both platforms.',
    estimates: [{ size: 'L' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/61' },
    ],
  },
  {
    domain: 'webrtc', status: 'none',
    detail: 'No napplet-facing API.',
    remaining: 'Implement shell-owned sessions and Nostr signaling for negotiation, send, receive and termination. Test two devices across different networks.',
    estimates: [{ size: 'L' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/59' },
    ],
  },
  {
    domain: 'llm', status: 'none',
    detail: 'No napplet-facing API.',
    remaining: 'Integrate one hosted model provider, shell-owned credentials, prompt-disclosure consent, generation, partial results and cancellation.',
    estimates: [{ size: 'M' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/134' },
    ],
  },
  {
    domain: 'system', status: 'full',
    detail: 'Use eight read-only queries to check grants, services, relay subscriptions, profile cache usage, active media sessions, storage usage and available scopes.',
    remaining: 'Results cover the caller’s own grants and activity. Cache usage appears after a profile read. Storage and cache sizes round up to 4 KiB. Other sessions and output hardware health stay private.',
    estimates: [{ size: 'S' }],
    references: [
      { label: 'All eight queries and revocation', url: `${releaseSource}/tests/runtime/system-snapshot.test.ts` },
      { label: 'v0.6.0 checks', url: '/capabilities/v0.6.0/tests/#runtime' },
      { label: 'Build 5 checks', url: '/capabilities/v0.5.0/tests/#system' },
      { label: 'Scoped system status', url: `${releaseSource}/docs/system-status.md` },
      { label: 'System draft', url: `${draftSource}/43a112db9d1c22aaa644939a673d126d31fca8a6/naps/NAP-SYSTEM.md` },
      releaseGrants,
      { label: 'Workspace diagnostics', url: `${releaseSource}/src/shell/NappletDiagnostics.tsx` },
    ],
  },
  {
    domain: 'webmcp', status: 'none',
    detail: 'No napplet-facing API.',
    remaining: 'Let a napplet register tools for an authorized agent. Add consumer authorization, attribution, schema validation, invocation, progress and cancellation.',
    estimates: [{ size: 'L' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/150' },
    ],
  },
  {
    domain: 'worker', status: 'none',
    detail: 'Local blob workers are enabled for one reviewed Mapplets release. Other ordinary published napplets cannot start them. The separate Worker API is unavailable.',
    remaining: 'Add runtime-owned worker creation, isolated execution, ordered messaging, termination and cleanup.',
    estimates: [{ size: 'M' }],
    references: [
      releaseGrants,
      { label: 'Worker policy', url: `${releaseSource}/docs/local-workers.md` },
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/107' },
    ],
  },
  {
    domain: 'class', status: 'none',
    detail: 'This deferred domain is unavailable.',
    remaining: 'Settle how the deferred class proposal fits current manifests and grants, then implement posture assignment and reporting. Sizing assumes a settled contract.',
    estimates: [{ size: 'M' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/16' },
    ],
  },
  {
    domain: 'connect', status: 'none',
    detail: 'This deferred domain is unavailable.',
    remaining: 'Resolve the class model, then enforce reviewed per-origin grants for fetch, sockets and event streams. Verify revocation and isolation in both WebViews.',
    estimates: [{ size: 'XL' }],
    references: [
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/19' },
    ],
  },
];

export function auditedDraft({ domain, references }: Capability) {
  return references.find(({ url }) => url.endsWith(`/naps/NAP-${domain.toUpperCase()}.md`))?.url;
}
