export const capabilityRelease = 'v0.5.0';
export const capabilityReviewDate = '2026-12-10';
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
    detail: 'Read, write, remove and list values in shared or per-instance storage. Each account, publisher and napplet version has its own storage.',
    remaining: 'Repeat the linked v0.2.0 device cases on this release.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#storage' },
    estimates: [],
    references: [
      { label: 'Release contract', url: `${releaseSource}/docs/capability-contract.md` },
      { label: 'Storage operations', url: `${releaseSource}/src/runtime/capability-broker.ts` },
      { label: 'Storage draft', url: `${draftSource}/f71e84ebca7474db260346cbfc2d88f41b4e421e/naps/NAP-STORAGE.md` },
    ],
  },
  {
    domain: 'common', status: 'full',
    detail: 'All eight operations, including NIP-19 conversion, profile and follow reads, follow changes, reactions and reports. Social writes require approval. Each signed event must fit within 8 KiB.',
    remaining: 'Repeat the linked v0.2.0 device cases on this release.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#common' },
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Release social operations', url: `${releaseSource}/docs/common-social.md` },
      { label: 'Social publication', url: `${releaseSource}/src/common/social-plan.ts` },
      { label: 'Common draft', url: `${draftSource}/8cd0eae8550575771bb616a384e2dfbcade31673/naps/NAP-COMMON.md` },
    ],
  },
  {
    domain: 'config', status: 'partial',
    detail: 'Register a settings schema, subscribe to values and schema errors, and open a settings editor. An unchanged field follows new defaults. An explicitly saved choice persists.',
    remaining: 'Support valid schemas beyond the current limits of 4,096 characters per string and 256 items per array. Verify registration and updates on devices.',
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Release behavior', url: `${releaseSource}/docs/notifications-configuration.md` },
      { label: 'Schema validation', url: `${releaseSource}/src/presentation/config-schema.ts` },
      { label: 'Config draft', url: `${draftSource}/448013e6d8cb8c75dce49576b3e7c0d46d960eac/naps/NAP-CONFIG.md` },
    ],
  },
  {
    domain: 'cvm', status: 'partial',
    detail: 'Send reviewed, encrypted requests to a known free tool provider. On a pre-release Android build, Funclet returned artist search results and Shiftfield displayed its leaderboard.',
    remaining: 'Verify direct calls on a physical iPhone. Provider discovery, registry lookup and execution need implementation. Paid calls also need budgets, approval and settlement.',
    estimates: [{ size: 'S', scope: 'Free-provider profile' }, { size: 'XXL', tokens: '900k–2M', scope: 'Broader paid ecosystem' }],
    references: [
      { label: 'Pre-release Android provider tests', url: `${releaseSource}/docs/cvm.md#published-provider-checks` },
      { label: 'CVM request dispatch', url: `${releaseSource}/src/cvm/cvm-session.ts` },
      { label: 'CVM draft', url: `${draftSource}/28cf1bdb5c6412bfbfcecb79a5a5121e18376f2f/naps/NAP-CVM.md` },
    ],
  },
  {
    domain: 'identity', status: 'partial',
    detail: 'Read the connected signer’s public key and the selected account’s public profile, relay preferences, follows, mutes, badges and lists. A public-only account or disconnected signer returns an empty key.',
    remaining: 'Blocked users and zap history return distinct errors. The account has no hard-block list.',
    estimates: [{ size: 'M' }],
    references: [
      { label: 'Release identity coverage', url: `${releaseSource}/docs/public-identity-data.md` },
      { label: 'Identity reads', url: `${releaseSource}/src/identity/identity-projection.ts` },
      { label: 'Identity draft', url: `${draftSource}/5ac0490461ca6fec2f0d2e45b4835cf9bc08de24/naps/NAP-IDENTITY.md` },
    ],
  },
  {
    domain: 'inc', status: 'full',
    detail: 'Send approved messages on exact topics such as napplet:ping, or open a channel to a running view. Each subscription has its own handle, even when two use the same callback.',
    remaining: 'Repeat the foreground routing and channel lifecycle journeys on production devices. Channels close when the shell enters the background.',
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Topic validation', url: `${releaseSource}/src/routing/routing-contract.ts` },
      { label: 'Guest runtime dependency', url: `${releaseSource}/runtime/package.json` },
      { label: 'Topic and channel tests', url: `${releaseSource}/tests/routing/inc.test.ts` },
      { label: 'Release routing', url: `${releaseSource}/docs/intent-inc.md` },
      { label: 'Channel routing', url: `${releaseSource}/src/routing/routing-broker.ts` },
      { label: 'INC draft', url: `${draftSource}/377bf939c6c906817084b43dd21d424de646dbc2/naps/NAP-INC.md` },
    ],
  },
  {
    domain: 'intent', status: 'partial',
    detail: 'Discover installed named, root and snapshot handlers. Choose a compatible handler, approve the request and optionally save a default.',
    remaining: 'The selected profile excludes handler hints. Verify recommendation fallback and cold dispatch on both mobile platforms.',
    estimates: [{ size: 'M' }],
    references: [
      { label: 'Release routing', url: `${releaseSource}/docs/intent-inc.md` },
      { label: 'Manifest selection', url: `${releaseSource}/src/napplets/verified-artifact.ts` },
      { label: 'Intent draft', url: `${draftSource}/43cb3a4e855570ec4b90b9cc05f0c721e5ad0aab/naps/NAP-INTENT.md` },
    ],
  },
  {
    domain: 'keys', status: 'partial',
    detail: 'Register shortcuts in a focused napplet. The shell handles eligible key combinations on a canvas, button, ordinary link or the document body.',
    remaining: 'Other controls and editors handle their own input. Verify hardware key forwarding on both platforms.',
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Build 5 checks', url: '/capabilities/v0.5.0/tests/#keyboard' },
      { label: 'Release key policy', url: `${releaseSource}/docs/capability-contract.md` },
      { label: 'Key forwarding', url: `${releaseSource}/runtime/patches/@kehto__shell@0.20.0.patch` },
      { label: 'Keys draft', url: `${draftSource}/8869a4cf77b023f4b049f47c546910a0280dc1a6/naps/NAP-KEYS.md` },
    ],
  },
  {
    domain: 'link', status: 'full',
    detail: 'Open an approved HTTPS link or a verified named napplet. Discover explains failed opens. After you decline a napplet’s request, later requests from it wait for you to tap Review request.',
    remaining: 'Verify HTTPS handoff and named-link review against each supported device handler.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#link' },
    estimates: [{ size: 'XS' }],
    references: [
      { label: 'Release link policy', url: `${releaseSource}/docs/external-links.md` },
      { label: 'Link request handling', url: `${releaseSource}/runtime/src/link-adapter.ts` },
      { label: 'Link draft', url: `${draftSource}/100e5c939ae6b1ea82cc58587c6da45a1cf8a760/naps/NAP-LINK.md` },
    ],
  },
  {
    domain: 'media', status: 'partial',
    detail: 'Play foreground HTTPS MP4 video and MP3 radio in the shell. Live radio is limited to 15 minutes or 32 MiB per session.',
    remaining: 'Apply a napplet’s metadata updates to the player. Verify title changes and playback controls on Android and iOS.',
    estimates: [{ size: 'L' }],
    references: [
      { label: 'Release playback profile', url: `${releaseSource}/docs/media-playback.md` },
      { label: 'Media message handling', url: `${releaseSource}/runtime/src/media-wire.ts` },
      { label: 'Media draft', url: `${draftSource}/7806f438530251fce5129f8e6239d6b642278759/naps/NAP-MEDIA.md` },
    ],
  },
  {
    domain: 'notify', status: 'full',
    detail: 'In-app notifications with channel permissions, badges, action buttons, body clicks and dismissals.',
    remaining: 'Repeat the linked v0.2.0 device cases on this release.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#notify' },
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Release behavior', url: `${releaseSource}/docs/notifications-configuration.md` },
      { label: 'Notification centre', url: `${releaseSource}/src/shell/Notifications.tsx` },
      { label: 'Notify draft', url: `${draftSource}/e14f5c9d6a6dd2a69ccf79668c4a3c1e955e1ac9/naps/NAP-NOTIFY.md` },
    ],
  },
  {
    domain: 'outbox', status: 'partial',
    detail: 'Resolve relay lists and query up to 200 events with up to 32 filters per request. A live subscription accepts five filters. Publish after approval. Neighbor access enables neighborhood destinations.',
    remaining: 'Doc Review still reported a relay subscription error on Android after the five filters were accepted. Publication can also redistribute a signed relay list alongside the primary event.',
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Build 5 checks', url: '/capabilities/v0.5.0/tests/#outbox' },
      { label: 'Build 3 public reads', url: '/capabilities/v0.3.0/tests/#outbox' },
      { label: 'Release routing and divergence', url: `${releaseSource}/docs/outbox-routing.md` },
      { label: 'Publication plan', url: `${releaseSource}/src/outbox/publication-plan.ts` },
      { label: 'Outbox draft', url: `${draftSource}/8865f73d52a4864afee145f28d26520476273927/naps/NAP-OUTBOX.md` },
    ],
  },
  {
    domain: 'relay', status: 'partial',
    detail: 'Query or subscribe with up to four filters and publish cleartext events after approval. Public subscriptions skip encrypted events. With Neighbor access, subscribe to a neighborhood address.',
    remaining: 'Implement encrypted publication and decrypt incoming encrypted events for the intended recipient. Verify both directions with real relays.',
    estimates: [{ size: 'L' }],
    references: [
      { label: 'Release contract', url: `${releaseSource}/docs/capability-contract.md` },
      { label: 'Subscription delivery', url: `${releaseSource}/src/network/relay-subscriptions.ts` },
      { label: 'Relay draft', url: `${draftSource}/0be8abce18beb46ca37bd4ddd042f58d30b4eedc/naps/NAP-RELAY.md` },
    ],
  },
  {
    domain: 'resource', status: 'partial',
    detail: 'Fetch complete files from HTTPS, Blossom, one-hop Nostr references and data URLs. Renewed Resource access can read immutable Hashtree files, including supported encrypted chunks. Static SVGs can render as PNG.',
    remaining: 'Mutable Hashtree roots, directory listings, writes and streaming remain unavailable. Downloads and supported formats have bounded sizes.',
    estimates: [{ size: 'M', scope: 'Resource reads with a Hashtree backend' }],
    references: [
      { label: 'Build 5 checks', url: '/capabilities/v0.5.0/tests/#resource' },
      { label: 'Supported schemes', url: `${releaseSource}/src/resources/resource-contract.ts` },
      { label: 'Release resource profile', url: `${releaseSource}/docs/resource-access.md` },
      { label: 'Resource response', url: `${releaseSource}/runtime/src/resource-adapter.ts` },
      { label: 'Resource draft', url: `${draftSource}/8c0645d32ceb159bc3e8bcec1107a92862b7e86a/naps/NAP-RESOURCE.md` },
    ],
  },
  {
    domain: 'shell', status: 'partial',
    detail: 'Modern published napplets discover installed features synchronously and can call Theme before the shell reports readiness. Service discovery follows the environment message.',
    remaining: 'Legacy publications still depend on their startup handshake. Verify early calls across supported guest formats.',
    estimates: [{ size: 'XS' }],
    references: [
      { label: 'Early discovery checks', url: `${releaseSource}/tools/conformance/host.mjs` },
      { label: 'Published guest transports', url: `${releaseSource}/docs/published-open.md#guest-transport` },
      { label: 'Startup behavior', url: `${releaseSource}/runtime/patches/@kehto__shell@0.20.0.patch` },
      { label: 'Session readiness', url: `${releaseSource}/runtime/src/main.ts` },
      { label: 'Shell draft', url: `${draftSource}/377bf939c6c906817084b43dd21d424de646dbc2/naps/NAP-SHELL.md` },
    ],
  },
  {
    domain: 'theme', status: 'full',
    detail: 'Supplies background, text and primary colours and broadcasts changes when the system switches appearance.',
    remaining: 'Repeat the linked v0.2.0 device cases on this release.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#theme' },
    estimates: [{ size: 'XS' }],
    references: [
      { label: 'Theme service', url: `${releaseSource}/runtime/src/shell-theme.ts` },
      { label: 'Theme draft', url: `${draftSource}/5ac0490461ca6fec2f0d2e45b4835cf9bc08de24/naps/NAP-THEME.md` },
    ],
  },
  {
    domain: 'upload', status: 'full',
    detail: 'Select one file even when a napplet offers multiple selection. Approve a Blossom upload, follow progress and receive its URL, SHA-256, size and media type.',
    remaining: 'Repeat the linked v0.2.0 device cases on this release.',
    verification: { release: 'v0.2.0', platforms: testedPhones, evidence: '/capabilities/v0.2.0/tests/#upload' },
    estimates: [{ size: 'M' }],
    references: [
      { label: 'Release upload workflow', url: `${releaseSource}/docs/upload-access.md` },
      { label: 'Upload completion', url: `${releaseSource}/src/uploads/upload-service.ts` },
      { label: 'Upload draft', url: `${draftSource}/a7cc17463cbf5d9cb87884b31071bc4fc826034c/naps/NAP-UPLOAD.md` },
    ],
  },
  {
    domain: 'neighbor', status: 'partial',
    detail: 'See the neighborhoods you carry and which peers are reachable. Pair nearby phones and approve invitations by QR or NFC. Relay, Outbox, Resource and Upload each need their own grant for exchanging events or files.',
    remaining: 'Bluetooth discovery runs in the foreground and requires Android 12 or later on Android. Outbox reads from neighborhood addresses omit full-text search.',
    estimates: [],
    references: [
      { label: 'Nearby checks', url: '/capabilities/v0.4.0/tests/#neighbor' },
      { label: 'Release operations', url: `${releaseSource}/docs/nap-support.md#neighbor` },
      { label: 'Neighbor draft', url: `${draftSource}/7b81774ae8d0ab5c8dc66778d5fe0aae3b4005c3/naps/NAP-NEIGHBOR.md` },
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
    detail: 'Immutable Hashtree files can be read through Resource. There is no standalone Hashtree grant.',
    remaining: 'Resolve mutable roots, list and edit directories, publish roots, and manage pins, transfers and jobs.',
    estimates: [{ size: 'XL' }],
    references: [
      { label: 'Immutable Resource reads', url: `${releaseSource}/docs/resource-access.md#immutable-hashtree-reads` },
      releaseGrants,
      { label: 'Proposal', url: 'https://github.com/napplet/naps/pull/73' },
    ],
  },
  {
    domain: 'fs', status: 'partial',
    detail: 'Open and save private documents for each account and napplet. Browse device files imports one selected file into Documents. Later edits affect the copy.',
    remaining: 'Add nested folders, file removal, moves and watches. Verify the existing document picker and saved files on a physical iPhone.',
    estimates: [{ size: 'L' }],
    references: [
      { label: 'File picker checks', url: '/capabilities/v0.4.0/tests/#fs' },
      { label: 'Documents and device checks', url: `${releaseSource}/docs/documents.md` },
      { label: 'File operations', url: `${releaseSource}/src/files/documents.ts` },
      { label: 'File System draft', url: `${draftSource}/bd1b9e912f05203bf38f7a1b04f920744fe6d625/naps/NAP-FS.md` },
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
    domain: 'count', status: 'partial',
    detail: 'Count public events matching up to four constrained filters on the first configured network relay. Count has its own grant. A napplet can allow estimates or ask for a relay-confirmed exact result.',
    remaining: 'Broad and private queries are outside the mobile profile. A relay can leave accuracy unspecified, so an exact count may be unavailable even when a comments list opens.',
    estimates: [],
    references: [
      { label: 'Count checks', url: '/capabilities/v0.4.0/tests/#count' },
      { label: 'Release operations', url: `${releaseSource}/docs/nap-support.md#event-counts` },
      { label: 'Count draft', url: `${draftSource}/9353a0c6c02c595f7e65ebd6df3802a7a45fc6bf/naps/NAP-COUNT.md` },
    ],
  },
  {
    domain: 'dm', status: 'none',
    detail: 'No napplet-facing API.',
    remaining: 'Integrate one encrypted messaging protocol end to end, including history, sending, live delivery, account-isolated storage and relay recovery.',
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
    detail: 'With Lists and Relay access, a napplet can ask to add one named napplet to the account’s public recommendations. The shell checks the existing list and reviews the change before signing.',
    remaining: 'Support removals, other list types, multiple entries and private items. The current operation edits only the public napplets curation list.',
    estimates: [{ size: 'M' }],
    references: [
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
    remaining: 'The published build’s emulator checks covered touch input. Controller and focus checks used development builds and browser fixtures.',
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
    domain: 'system', status: 'partial',
    detail: 'Inspect the capabilities, services and scopes visible to this napplet. Storage access adds its own usage, rounded to 4 KiB, and quota. Media reports grant availability.',
    remaining: 'Relay transport health, event-cache measurements and live media health are unavailable.',
    estimates: [{ size: 'S' }],
    references: [
      { label: 'Build 5 checks', url: '/capabilities/v0.5.0/tests/#system' },
      { label: 'Scoped system status', url: `${releaseSource}/docs/system-status.md` },
      { label: 'System draft', url: `${draftSource}/b896ed2d49e432211d2851633162b5c3071cb9d4/naps/NAP-SYSTEM.md` },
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
