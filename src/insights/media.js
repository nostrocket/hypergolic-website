import { validIcon } from './contract.js';

export const blossom = 'https://blossom.primal.net';
export const mediaOrigins = [blossom, 'https://r2a.primal.net'];
const maxBytes = 128 * 1024;

function matchesMime(bytes, mime) {
  const starts = (offset, expected) => expected.every((v, i) => bytes[offset + i] === v);
  if (mime === 'image/png') return starts(0, [137, 80, 78, 71, 13, 10, 26, 10]);
  if (mime === 'image/jpeg') return starts(0, [255, 216, 255]);
  return starts(0, [82, 73, 70, 70]) && starts(8, [87, 69, 66, 80]);
}

export async function verifiedIcon(icon, request = fetch) {
  if (!validIcon(icon)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await request(blossom + '/' + icon.hash, { signal: controller.signal,
      credentials: 'omit', redirect: 'follow', referrerPolicy: 'no-referrer' });
    // The page's connect-src also enforces the allowed origins across redirects.
    if (response.url && !mediaOrigins.includes(new URL(response.url).origin)) return null;
    const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (!response.ok || type && type !== 'application/octet-stream' && type !== icon.mime ||
        Number(response.headers.get('content-length')) > maxBytes) return null;
    const reader = response.body.getReader();
    const chunks = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) return null;
      chunks.push(value);
    }
    const blob = new Blob(chunks, { type: icon.mime });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (!matchesMime(bytes, icon.mime)) return null;
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('') === icon.hash ? blob : null;
  } catch { return null; }
  finally { clearTimeout(timer); controller.abort(); }
}
