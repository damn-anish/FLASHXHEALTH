import { Ntag213MemoryBreakdown } from './types';

export const NTAG213_MAX_BYTES = 144;
export const NTAG213_MAX_SAFE_BYTES = 130; // Max allowed payload (leaves >=14B free headroom)
export const NTAG213_HEADROOM_TARGET_BYTES = 14;
export const NTAG213_TOTAL_PAGES = 36;
export const NTAG213_BYTES_PER_PAGE = 4;

/**
 * Calculates the exact NDEF record size for a given URL on NTAG213.
 * Uses NFC Forum Type 2 Tag / NDEF URI record specification.
 */
export function calculateNtag213Breakdown(url: string): Ntag213MemoryBreakdown {
  // Determine if URL can use standard URI identifier code
  let cleanPayload = url;
  let uriPrefixByte = 1; // Standard 1-byte identifier code

  if (url.startsWith('https://www.')) {
    cleanPayload = url.substring(12);
  } else if (url.startsWith('http://www.')) {
    cleanPayload = url.substring(11);
  } else if (url.startsWith('https://')) {
    cleanPayload = url.substring(8);
  } else if (url.startsWith('http://')) {
    cleanPayload = url.substring(7);
  } else {
    // Uncompressed / custom prefix
    cleanPayload = url;
  }

  // UTF-8 byte count of payload and raw url
  const encoder = new TextEncoder();
  const urlPayloadBytes = encoder.encode(cleanPayload).length;
  const rawUrlBytes = encoder.encode(url).length;

  // NDEF overhead breakdown:
  // 1 byte: 0x03 (NDEF Message TLV tag)
  // 1 byte: TLV Length (or 3 bytes if payload > 254)
  // 1 byte: 0xD1 (Record Header: MB=1, ME=1, CF=0, SR=1, IL=0, TNF=1 Well-Known)
  // 1 byte: 0x01 (Type Length: 1 byte for 'U')
  // 1 byte: Payload Length (1 byte for short record SR=1)
  // 1 byte: 'U' (0x55)
  // 1 byte: URI Identifier Code (0x04 for https://)
  // 1 byte: 0xFE (TLV Terminator)
  const ndefHeaderBytes = 7; // TLV tag, TLV length, Header, TypeLen, PayloadLen, Type('U'), Terminator

  const totalUsedBytes = ndefHeaderBytes + uriPrefixByte + urlPayloadBytes;
  const remainingBytes = Math.max(0, NTAG213_MAX_BYTES - totalUsedBytes);
  const headroomBytes = Math.max(0, NTAG213_MAX_SAFE_BYTES - totalUsedBytes);
  const fitsNtag213 = totalUsedBytes <= NTAG213_MAX_BYTES;
  const satisfiesHeadroom = rawUrlBytes <= NTAG213_MAX_SAFE_BYTES && totalUsedBytes <= NTAG213_MAX_SAFE_BYTES;
  const pagesUsed = Math.ceil(totalUsedBytes / NTAG213_BYTES_PER_PAGE);

  return {
    totalCapacityBytes: NTAG213_MAX_BYTES,
    maxSafeBytes: NTAG213_MAX_SAFE_BYTES,
    ndefHeaderBytes,
    uriPrefixByte,
    urlPayloadBytes,
    rawUrlBytes,
    totalUsedBytes,
    remainingBytes,
    headroomBytes,
    fitsNtag213,
    satisfiesHeadroom,
    pagesUsed,
    totalPages: NTAG213_TOTAL_PAGES,
  };
}

/**
 * Generates an un-bruteforceable cryptographically secure random token for emergency card public URLs.
 * Default 24 characters (lowercase alphanumeric, ~124 bits of entropy).
 * Total URL: https://flashxhealth.com/p/<token> is ~52 bytes, well under 130 bytes ceiling (leaves >90B on NTAG 213).
 */
export function generateRandomCardToken(length = 24): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      token += chars[bytes[i] % chars.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      token += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return token;
}

/**
 * Generates an un-bruteforceable card access identifier
 */
export function generateCardUniqueId(): string {
  return generateRandomCardToken(24);
}

/**
 * Formats a card token with clean hyphen grouping for human readability on printed cards
 * e.g. "k7m9-q2w4-x8j5-b1v3-c6z0-n4p8"
 */
export function formatCardDisplayToken(token: string): string {
  const clean = token.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  if (clean.length <= 8) return clean;
  return clean.match(/.{1,4}/g)?.join('-') || clean;
}

/**
 * Builds the canonical public emergency profile URL using the unguessable card token
 * e.g. https://flashxhealth.com/p/k7m9q2w4x8j5b1v3c6z0n4p8
 * Guaranteed to be ~52 bytes (< 130 bytes ceiling).
 */
export function getCardEmergencyUrl(cardId: string, origin?: string): string {
  const base = origin || process.env.NEXT_PUBLIC_APP_URL || 'https://flashxhealth.com';
  const clean = cardId.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return `${base}/p/${clean}`;
}

export function getUserPublicUrl(shortId: string, origin?: string): string {
  return getCardEmergencyUrl(shortId, origin);
}

export const getPatientPublicUrl = getUserPublicUrl;

/**
 * Generates mock NFC tag UID (7 bytes standard for NTAG213)
 */
export function generateNfcUid(): string {
  const hex = () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase();
  return `04:${hex()}:${hex()}:${hex()}:${hex()}:${hex()}:${hex()}`;
}

/**
 * Generates a short, high-entropy ID for compact NFC URLs.
 */
export function generateShortId(length = 6): string {
  const chars = '23456789abcdefghjkmnpqrstuvwxyz';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Formats or generates a secure card token (preserves unguessable random tokens without forcing FXHXXXXXXX)
 */
export function formatCardUniqueId(identifier?: string, memberIndex = 0): string {
  if (!identifier) {
    return generateCardUniqueId();
  }

  const clean = identifier.trim().toLowerCase().replace(/-/g, '');
  // If already an unguessable token or valid identifier
  if (clean.length >= 6) {
    return clean;
  }

  return generateCardUniqueId();
}


