import { getBaseShareUrl } from '../components/sharing.js';

/**
 * PersonalisationManager
 * Handles all 6 sender personalisation fields with safe UTF-8 Base64URL encoding/decoding,
 * full backwards-compatibility with legacy (?g= and ?from=&to=&msg=) links,
 * and strict distinction between personalised Receiver links vs root Sender mode.
 */

export const PERSONALISATION_LIMITS = {
  receiver: 40,
  sender: 40,
  message: 320,
  specialMessage: 260,
  wishes: 180,
  details: 90
};

export const DEFAULT_PREVIEW_SURPRISE = {
  isPersonalised: false,
  receiver: 'Dear Friend',
  sender: 'Christmas 2K26',
  message:
    'May your Christmas glow with quiet alpine wonder, timeless warmth, and unforgettable moments shared with the ones you cherish.',
  specialMessage:
    'Tonight, under a sky woven with northern lights and falling snow, may every quiet hope find its way to you.',
  wishes: 'Peace, warmth, laughter, and a magical new year ahead.',
  details: 'Winter Solstice · 2K26'
};

function sanitize(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, maxLen);
}

function encodeBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(encoded) {
  let base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export class PersonalisationManager {
  constructor(search = window.location.search) {
    this.data = this.parseFromSearch(search);
  }

  parseFromSearch(search = window.location.search) {
    try {
      const params = new URLSearchParams(search);

      // 1. Primary Ultimate Cinematic payload (?s=...)
      const sRaw = params.get('s');
      if (sRaw && sRaw.length <= 2400) {
        const parsed = JSON.parse(decodeBase64Url(sRaw));
        if (parsed && typeof parsed === 'object') {
          const receiver = sanitize(parsed.r, PERSONALISATION_LIMITS.receiver);
          const sender = sanitize(parsed.s, PERSONALISATION_LIMITS.sender);
          const message = sanitize(parsed.m, PERSONALISATION_LIMITS.message);
          const specialMessage = sanitize(parsed.p || '', PERSONALISATION_LIMITS.specialMessage);
          const wishes = sanitize(parsed.w || '', PERSONALISATION_LIMITS.wishes);
          const details = sanitize(parsed.d || '', PERSONALISATION_LIMITS.details);

          if (receiver || sender || message) {
            return {
              isPersonalised: true,
              receiver: receiver || 'Someone Special',
              sender: sender || 'Someone Who Cares',
              message:
                message ||
                'Wishing you a Christmas filled with happiness, warmth, and unforgettable memories.',
              specialMessage,
              wishes,
              details
            };
          }
        }
      }

      // 2. Backwards compatibility: legacy greeting payload (?g=...)
      const gRaw = params.get('g');
      if (gRaw && gRaw.length <= 1400) {
        const parsed = JSON.parse(decodeBase64Url(gRaw));
        if (parsed && typeof parsed === 'object') {
          const sender = sanitize(parsed.s, PERSONALISATION_LIMITS.sender);
          const receiver = sanitize(parsed.r, PERSONALISATION_LIMITS.receiver);
          const message = sanitize(parsed.m, PERSONALISATION_LIMITS.message);
          if (sender || receiver || message) {
            return {
              isPersonalised: true,
              receiver: receiver || 'Someone Special',
              sender: sender || 'Someone Who Cares',
              message:
                message ||
                'Wishing you a luminous Christmas filled with wonder, warmth, and starlight.',
              specialMessage: '',
              wishes: '',
              details: ''
            };
          }
        }
      }

      // 3. Human-readable query params (?to=&from=&msg=...)
      const to = sanitize(params.get('to') || '', PERSONALISATION_LIMITS.receiver);
      const from = sanitize(params.get('from') || '', PERSONALISATION_LIMITS.sender);
      const msg = sanitize(params.get('msg') || '', PERSONALISATION_LIMITS.message);
      const note = sanitize(params.get('note') || '', PERSONALISATION_LIMITS.specialMessage);
      const wish = sanitize(params.get('wish') || '', PERSONALISATION_LIMITS.wishes);
      if (to || from || msg) {
        return {
          isPersonalised: true,
          receiver: to || 'Someone Special',
          sender: from || 'Someone Who Cares',
          message:
            msg || 'Wishing you a luminous Christmas filled with wonder, warmth, and starlight.',
          specialMessage: note,
          wishes: wish,
          details: ''
        };
      }
    } catch {
      // Malformed query falls back gracefully to Sender Creator mode
    }

    return { ...DEFAULT_PREVIEW_SURPRISE };
  }

  hasPersonalisedLink() {
    return Boolean(this.data && this.data.isPersonalised);
  }

  getData() {
    return this.data;
  }

  setData(input) {
    const clean = {
      isPersonalised: true,
      receiver: sanitize(input.receiver, PERSONALISATION_LIMITS.receiver),
      sender: sanitize(input.sender, PERSONALISATION_LIMITS.sender),
      message: sanitize(input.message, PERSONALISATION_LIMITS.message),
      specialMessage: sanitize(input.specialMessage || '', PERSONALISATION_LIMITS.specialMessage),
      wishes: sanitize(input.wishes || '', PERSONALISATION_LIMITS.wishes),
      details: sanitize(input.details || '', PERSONALISATION_LIMITS.details)
    };
    this.data = clean;
    return clean;
  }

  buildShareUrl(input = this.data) {
    const payload = {
      r: sanitize(input.receiver, PERSONALISATION_LIMITS.receiver),
      s: sanitize(input.sender, PERSONALISATION_LIMITS.sender),
      m: sanitize(input.message, PERSONALISATION_LIMITS.message)
    };
    const p = sanitize(input.specialMessage || '', PERSONALISATION_LIMITS.specialMessage);
    const w = sanitize(input.wishes || '', PERSONALISATION_LIMITS.wishes);
    const d = sanitize(input.details || '', PERSONALISATION_LIMITS.details);
    if (p) payload.p = p;
    if (w) payload.w = w;
    if (d) payload.d = d;

    const url = new URL(getBaseShareUrl());
    url.searchParams.set('s', encodeBase64Url(JSON.stringify(payload)));
    return url.toString();
  }
}
