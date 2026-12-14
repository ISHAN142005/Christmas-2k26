/**
 * Social Sharing Utilities: Clipboard copy, WhatsApp native URL, and Web Share API.
 */

export const DEFAULT_SHARE_TITLE = 'CHRISTMAS 2K26 — Enter the Christmas Universe';
export const DEFAULT_SHARE_TEXT =
  'Step into a magical Christmas universe. Discover an interactive world of glowing stars, a spectacular particle Christmas tree and unforgettable Christmas wishes.';

export function getBaseShareUrl() {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  return url.toString();
}

export async function copyTextToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function buildWhatsAppUrl(text, url) {
  const fullText = `${text}\n\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(fullText)}`;
}

export function canUseNativeShare() {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export async function triggerNativeShare({ title, text, url }) {
  if (!canUseNativeShare()) return { shared: false, unsupported: true };
  try {
    await navigator.share({
      title: title || DEFAULT_SHARE_TITLE,
      text: text || DEFAULT_SHARE_TEXT,
      url: url || getBaseShareUrl()
    });
    return { shared: true, unsupported: false };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return { shared: false, cancelled: true };
    }
    return { shared: false, error: err };
  }
}

export function openWhatsAppShare({ text, url }) {
  const href = buildWhatsAppUrl(text || DEFAULT_SHARE_TEXT, url || getBaseShareUrl());
  window.open(href, '_blank', 'noopener,noreferrer');
}
