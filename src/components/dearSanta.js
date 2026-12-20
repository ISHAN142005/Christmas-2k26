import {
  copyTextToClipboard,
  openWhatsAppShare,
  triggerNativeShare,
  canUseNativeShare,
  getBaseShareUrl
} from './sharing.js';
import { exportDearSantaLetterPng } from './cardExporter.js';

/**
 * PRIORITY 3: "DEAR SANTA..." MAGICAL ANIMATED ENVELOPE & LETTER STUDIO
 *
 * Interactive cream-and-gold envelope with crimson wax seal, realistic animated
 * unfolding & refolding sequence, curated suggested wishes, glowing golden wax seal,
 * high-res PNG download, and URL-encoded sharing (?letter=...).
 */

const LIMITS = {
  name: 40,
  wish: 120,
  message: 280,
  location: 48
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

export function decodeLetterFromUrl(search = window.location.search) {
  try {
    const raw = new URLSearchParams(search).get('letter');
    if (!raw || raw.length > 1400) return null;
    const p = JSON.parse(decodeBase64Url(raw));
    if (!p || typeof p !== 'object') return null;
    const name = sanitize(p.n, LIMITS.name);
    const wish = sanitize(p.w, LIMITS.wish);
    const message = sanitize(p.m, LIMITS.message);
    const location = sanitize(p.l || '', LIMITS.location);
    if (name || wish || message) {
      return {
        name: name || 'A Winter Dreamer',
        wish: wish || 'A joyful and peaceful Christmas season',
        message: message || 'May winter starlight guide every wish home.',
        location
      };
    }
  } catch {
    // Ignore malformed query cleanly
  }
  return null;
}

export function buildLetterShareUrl(data) {
  const url = new URL(getBaseShareUrl());
  const payload = {
    n: sanitize(data.name, LIMITS.name),
    w: sanitize(data.wish, LIMITS.wish),
    m: sanitize(data.message, LIMITS.message),
    l: sanitize(data.location || '', LIMITS.location)
  };
  url.searchParams.set('letter', encodeBase64Url(JSON.stringify(payload)));
  return url.toString();
}

export function initDearSantaFeature({
  onToast,
  onSealCelebration,
  onSoundTap,
  onWaxSealSound,
  onOpenChange
}) {
  const modal = document.getElementById('santa-letter-modal');
  const closeBtn = document.getElementById('santa-letter-close');
  const stageEl = document.getElementById('santa-letter-stage');
  const envelopeCard = document.getElementById('santa-envelope-btn');
  const form = document.getElementById('santa-letter-form');

  const nameInput = document.getElementById('letter-name');
  const wishInput = document.getElementById('letter-wish');
  const messageInput = document.getElementById('letter-message');
  const locationInput = document.getElementById('letter-location');
  const errorBox = document.getElementById('letter-error');

  const sealedRecipient = document.getElementById('letter-sealed-summary');
  const downloadBtn = document.getElementById('letter-download-btn');
  const copyBtn = document.getElementById('letter-copy-btn');
  const waBtn = document.getElementById('letter-wa-btn');
  const nativeBtn = document.getElementById('letter-native-btn');
  const writeAnotherBtn = document.getElementById('letter-reset-btn');
  const wishChips = Array.from(document.querySelectorAll('.wish-chip'));

  let currentLetter = null;
  let currentUrl = null;
  let phaseTimer = null;

  if (nativeBtn && !canUseNativeShare()) {
    nativeBtn.hidden = true;
  }

  function setStage(stage) {
    if (stageEl) stageEl.dataset.stage = stage;
  }

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.hidden = !msg;
  }

  function open(prefillShared = null) {
    if (!modal) return;
    if (phaseTimer) clearTimeout(phaseTimer);
    showError('');

    if (prefillShared) {
      currentLetter = prefillShared;
      if (nameInput) nameInput.value = prefillShared.name || '';
      if (wishInput) wishInput.value = prefillShared.wish || '';
      if (messageInput) messageInput.value = prefillShared.message || '';
      if (locationInput) locationInput.value = prefillShared.location || '';
    }

    // Start closed on the cream & gold wax-sealed envelope, then unfold smoothly if shared
    setStage('envelope');
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    if (onOpenChange) onOpenChange(true);

    if (prefillShared) {
      phaseTimer = window.setTimeout(() => unfoldEnvelope(), 650);
    }
  }

  function unfoldEnvelope() {
    if (onSoundTap) onSoundTap();
    setStage('opening');
    phaseTimer = window.setTimeout(() => {
      setStage('writing');
      nameInput?.focus();
    }, 620);
  }

  function close() {
    if (!modal) return;
    if (phaseTimer) clearTimeout(phaseTimer);
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (onOpenChange) onOpenChange(false);
  }

  envelopeCard?.addEventListener('click', () => {
    if (stageEl?.dataset.stage === 'envelope') {
      unfoldEnvelope();
    }
  });

  wishChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      if (onSoundTap) onSoundTap();
      if (wishInput) {
        wishInput.value = chip.dataset.wish || chip.textContent.trim();
        showError('');
        wishInput.focus();
      }
    });
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = sanitize(nameInput?.value || '', LIMITS.name);
    const wish = sanitize(wishInput?.value || '', LIMITS.wish);
    const message = sanitize(messageInput?.value || '', LIMITS.message);
    const location = sanitize(locationInput?.value || '', LIMITS.location);

    if (!name) {
      showError('Please sign your letter with your name.');
      return;
    }
    if (!wish) {
      showError('Please share your Christmas wish (or choose one of the suggestions above).');
      return;
    }
    if (!message || message.length < 3) {
      showError('Please write a short note to Santa.');
      return;
    }

    showError('');
    currentLetter = { name, wish, message, location };
    currentUrl = buildLetterShareUrl(currentLetter);

    if (sealedRecipient) {
      sealedRecipient.textContent = location
        ? `Signed by ${name} from ${location} · "${wish}"`
        : `Signed by ${name} · "${wish}"`;
    }

    // Multi-stage folding -> tuck into envelope -> glowing wax seal stamp!
    setStage('folding');
    if (onSoundTap) onSoundTap();

    phaseTimer = window.setTimeout(() => {
      setStage('sealed');
      if (onWaxSealSound) onWaxSealSound();
      if (onSealCelebration) onSealCelebration();
      if (onToast) onToast('Your letter is sealed with gold wax and ready to keep or share.');
    }, 950);
  });

  downloadBtn?.addEventListener('click', () => {
    if (!currentLetter) return;
    if (onSoundTap) onSoundTap();
    const ok = exportDearSantaLetterPng(currentLetter);
    if (onToast) onToast(ok ? 'Dear Santa keepsake letter downloaded.' : 'Could not export image.');
  });

  copyBtn?.addEventListener('click', async () => {
    if (!currentUrl) return;
    if (onSoundTap) onSoundTap();
    const ok = await copyTextToClipboard(currentUrl);
    if (onToast) onToast(ok ? 'Shareable Dear Santa letter link copied.' : 'Unable to copy link.');
  });

  waBtn?.addEventListener('click', () => {
    if (!currentUrl || !currentLetter) return;
    if (onSoundTap) onSoundTap();
    openWhatsAppShare({
      text: `✉️ ${currentLetter.name} sealed a magical "Dear Santa" letter inside Christmas 2K26! Unseal and read it here:`,
      url: currentUrl
    });
  });

  nativeBtn?.addEventListener('click', async () => {
    if (!currentUrl || !currentLetter) return;
    if (onSoundTap) onSoundTap();
    const res = await triggerNativeShare({
      title: `Dear Santa Letter by ${currentLetter.name} — Christmas 2K26`,
      text: `Unseal ${currentLetter.name}'s magical Christmas 2K26 letter to Santa.`,
      url: currentUrl
    });
    if (res.unsupported) {
      await copyTextToClipboard(currentUrl);
      if (onToast) onToast('Letter link copied to clipboard.');
    }
  });

  writeAnotherBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    setStage('writing');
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
