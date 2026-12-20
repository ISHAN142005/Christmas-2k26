import {
  copyTextToClipboard,
  openWhatsAppShare,
  triggerNativeShare,
  canUseNativeShare,
  getBaseShareUrl
} from './sharing.js';
import { exportMemoryCardPng } from './cardExporter.js';

/**
 * PRIORITY 7: "YOUR LITTLE CHRISTMAS MOMENT" — Personalized Christmas Memory Card
 * Emerald & gold keepsake card with gentle animated snowfall, PNG download,
 * and URL-encoded sharing (?memory=...).
 */

const LIMITS = {
  name: 40,
  memory: 200,
  message: 220
};

function sanitize(str, max) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, max);
}

function encodeBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(encoded) {
  let b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function decodeMemoryFromUrl(search = window.location.search) {
  try {
    const raw = new URLSearchParams(search).get('memory');
    if (!raw || raw.length > 1400) return null;
    const p = JSON.parse(decodeBase64Url(raw));
    if (!p || typeof p !== 'object') return null;
    const name = sanitize(p.n, LIMITS.name);
    const memory = sanitize(p.f, LIMITS.memory);
    const message = sanitize(p.m, LIMITS.message);
    if (name || memory || message) {
      return {
        name: name || 'Someone Special',
        memory: memory || 'Snowfall glowing beneath golden Christmas lights.',
        message: message || 'Holding this winter memory close with love.'
      };
    }
  } catch {
    // Ignore malformed query
  }
  return null;
}

export function buildMemoryShareUrl(data) {
  const url = new URL(getBaseShareUrl());
  const payload = {
    n: sanitize(data.name, LIMITS.name),
    f: sanitize(data.memory, LIMITS.memory),
    m: sanitize(data.message, LIMITS.message)
  };
  url.searchParams.set('memory', encodeBase64Url(JSON.stringify(payload)));
  return url.toString();
}

export function initMemoryCardFeature({ onToast, onCelebrate, onSoundTap, onOpenChange }) {
  const modal = document.getElementById('memory-modal');
  const closeBtn = document.getElementById('memory-close');
  const form = document.getElementById('memory-form');
  const nameInput = document.getElementById('memory-name');
  const memoryInput = document.getElementById('memory-favourite');
  const messageInput = document.getElementById('memory-message');
  const errorBox = document.getElementById('memory-error');

  const previewCard = document.getElementById('memory-card-preview');
  const prevAuthor = document.getElementById('memory-prev-author');
  const prevFav = document.getElementById('memory-prev-favourite');
  const prevMsg = document.getElementById('memory-prev-message');

  const downloadBtn = document.getElementById('memory-download-btn');
  const copyBtn = document.getElementById('memory-copy-btn');
  const waBtn = document.getElementById('memory-wa-btn');
  const nativeBtn = document.getElementById('memory-native-btn');

  if (nativeBtn && !canUseNativeShare()) {
    nativeBtn.hidden = true;
  }

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.hidden = !msg;
  }

  function updatePreview() {
    const name = sanitize(nameInput?.value || '', LIMITS.name);
    const memory = sanitize(memoryInput?.value || '', LIMITS.memory);
    const message = sanitize(messageInput?.value || '', LIMITS.message);

    if (prevAuthor) prevAuthor.textContent = name ? `By ${name}` : 'By Your Name';
    if (prevFav) {
      prevFav.textContent = memory
        ? `"${memory}"`
        : '"Gathering by the warm glow of the Christmas tree as winter snow falls quietly outside."';
    }
    if (prevMsg) {
      prevMsg.textContent =
        message || 'May this season bring us many more unforgettable moments together.';
    }
  }

  function getValidated() {
    const name = sanitize(nameInput?.value || '', LIMITS.name);
    const memory = sanitize(memoryInput?.value || '', LIMITS.memory);
    const message = sanitize(messageInput?.value || '', LIMITS.message);
    if (!name) return { valid: false, error: 'Please enter your name.' };
    if (!memory || memory.length < 3) {
      return { valid: false, error: 'Please share a favourite Christmas memory.' };
    }
    if (!message || message.length < 3) {
      return { valid: false, error: 'Please write a short message for someone special.' };
    }
    return { valid: true, data: { name, memory, message } };
  }

  function open(prefill = null) {
    if (!modal) return;
    if (prefill) {
      if (nameInput) nameInput.value = prefill.name || '';
      if (memoryInput) memoryInput.value = prefill.memory || '';
      if (messageInput) messageInput.value = prefill.message || '';
    }
    updatePreview();
    showError('');
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    if (onOpenChange) onOpenChange(true);
  }

  function close() {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (onOpenChange) onOpenChange(false);
  }

  nameInput?.addEventListener('input', () => { showError(''); updatePreview(); });
  memoryInput?.addEventListener('input', () => { showError(''); updatePreview(); });
  messageInput?.addEventListener('input', () => { showError(''); updatePreview(); });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (onSoundTap) onSoundTap();
    const res = getValidated();
    if (!res.valid) {
      showError(res.error);
      return;
    }
    showError('');
    updatePreview();
    if (previewCard) {
      previewCard.classList.remove('card-shimmer');
      void previewCard.offsetWidth;
      previewCard.classList.add('card-shimmer');
    }
    if (onCelebrate) onCelebrate();
    if (onToast) onToast('Your Little Christmas Moment card is ready to download or share.');
  });

  downloadBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    const res = getValidated();
    const data = res.valid
      ? res.data
      : {
          name: sanitize(nameInput?.value || '', LIMITS.name) || 'You',
          memory:
            sanitize(memoryInput?.value || '', LIMITS.memory) ||
            'Gathering by the warm glow of the Christmas tree as winter snow falls quietly outside.',
          message:
            sanitize(messageInput?.value || '', LIMITS.message) ||
            'May this season bring us many more unforgettable moments together.'
        };
    const ok = exportMemoryCardPng(data);
    if (onToast) onToast(ok ? 'Memory card image downloaded.' : 'Could not download card.');
  });

  copyBtn?.addEventListener('click', async () => {
    if (onSoundTap) onSoundTap();
    const res = getValidated();
    if (!res.valid) {
      showError(res.error);
      return;
    }
    const ok = await copyTextToClipboard(buildMemoryShareUrl(res.data));
    if (onToast) onToast(ok ? 'Shareable Christmas Moment link copied.' : 'Unable to copy link.');
  });

  waBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    const res = getValidated();
    if (!res.valid) {
      showError(res.error);
      return;
    }
    openWhatsAppShare({
      text: `✨ ${res.data.name} shared "A Little Christmas Moment" with you inside Christmas 2K26:`,
      url: buildMemoryShareUrl(res.data)
    });
  });

  nativeBtn?.addEventListener('click', async () => {
    if (onSoundTap) onSoundTap();
    const res = getValidated();
    if (!res.valid) {
      showError(res.error);
      return;
    }
    const url = buildMemoryShareUrl(res.data);
    const shared = await triggerNativeShare({
      title: `A Little Christmas Moment by ${res.data.name}`,
      text: res.data.memory,
      url
    });
    if (shared.unsupported) {
      await copyTextToClipboard(url);
      if (onToast) onToast('Memory card link copied to clipboard.');
    }
  });

  closeBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    close();
  });

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  return {
    open,
    close,
    isOpen: () => Boolean(modal?.classList.contains('is-open'))
  };
}
