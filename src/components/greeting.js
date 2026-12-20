import {
  copyTextToClipboard,
  openWhatsAppShare,
  triggerNativeShare,
  canUseNativeShare,
  getBaseShareUrl
} from './sharing.js';
import { exportGreetingCardPng } from './cardExporter.js';

/**
 * Personalized Christmas Greeting — "CREATE YOUR CHRISTMAS MAGIC"
 * Safe UTF-8 Base64URL encoding/decoding, strict input validation,
 * zero unsafe HTML injection (all user strings rendered strictly via textContent).
 */

const LIMITS = {
  sender: 40,
  recipient: 40,
  message: 280
};

function sanitizeInput(value, maxLen) {
  if (typeof value !== 'string') return '';
  // Normalize whitespace, strip control characters, and enforce length cap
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

export function encodeGreetingPayload({ sender, recipient, message }) {
  const clean = {
    s: sanitizeInput(sender, LIMITS.sender),
    r: sanitizeInput(recipient, LIMITS.recipient),
    m: sanitizeInput(message, LIMITS.message)
  };
  return encodeBase64Url(JSON.stringify(clean));
}

export function decodeGreetingFromUrl(search = window.location.search) {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('g');
    if (raw && raw.length <= 1200) {
      const parsed = JSON.parse(decodeBase64Url(raw));
      if (parsed && typeof parsed === 'object') {
        const sender = sanitizeInput(parsed.s, LIMITS.sender);
        const recipient = sanitizeInput(parsed.r, LIMITS.recipient);
        const message = sanitizeInput(parsed.m, LIMITS.message);
        if (sender || recipient || message) {
          return {
            sender: sender || 'Someone Special',
            recipient: recipient || 'Dear Friend',
            message:
              message ||
              'Wishing you a luminous Christmas filled with wonder, warmth, and starlight.'
          };
        }
      }
    }

    // Also support human-readable query params (?from=&to=&msg=) as a graceful fallback
    const from = sanitizeInput(params.get('from') || '', LIMITS.sender);
    const to = sanitizeInput(params.get('to') || '', LIMITS.recipient);
    const msg = sanitizeInput(params.get('msg') || '', LIMITS.message);
    if (from || to || msg) {
      return {
        sender: from || 'Someone Special',
        recipient: to || 'Dear Friend',
        message:
          msg ||
          'Wishing you a luminous Christmas filled with wonder, warmth, and starlight.'
      };
    }
  } catch {
    // Ignore malformed query strings safely
  }
  return null;
}

export function buildGreetingShareUrl(greeting) {
  const url = new URL(getBaseShareUrl());
  url.searchParams.set('g', encodeGreetingPayload(greeting));
  return url.toString();
}

export function initGreetingFeature({
  onToast,
  onCelebrate,
  onSoundTap,
  onOpenChange
}) {
  const modal = document.getElementById('greeting-modal');
  const form = document.getElementById('greeting-form');
  const senderInput = document.getElementById('greeting-sender');
  const recipientInput = document.getElementById('greeting-recipient');
  const messageInput = document.getElementById('greeting-message');
  const charCounter = document.getElementById('greeting-char-count');
  const errorBox = document.getElementById('greeting-error');

  const previewRecipient = document.getElementById('card-preview-recipient');
  const previewMessage = document.getElementById('card-preview-message');
  const previewSender = document.getElementById('card-preview-sender');
  const previewCard = document.getElementById('greeting-card-preview');

  const downloadBtn = document.getElementById('greeting-download-btn');
  const copyBtn = document.getElementById('greeting-copy-link');
  const whatsappBtn = document.getElementById('greeting-share-wa');
  const nativeBtn = document.getElementById('greeting-share-native');
  const closeBtn = document.getElementById('greeting-close');
  const shareActions = document.getElementById('greeting-share-actions');

  // Received card modal (when opened via a shared greeting URL)
  const receivedModal = document.getElementById('received-greeting-modal');
  const receivedRecipient = document.getElementById('received-recipient');
  const receivedMessage = document.getElementById('received-message');
  const receivedSender = document.getElementById('received-sender');
  const receivedEnterBtn = document.getElementById('received-enter-btn');
  const receivedCreateBtn = document.getElementById('received-create-btn');

  let currentGeneratedUrl = null;
  let currentGreeting = null;

  if (nativeBtn && !canUseNativeShare()) {
    nativeBtn.hidden = true;
  }

  function updateLivePreview() {
    const sender = sanitizeInput(senderInput.value, LIMITS.sender);
    const recipient = sanitizeInput(recipientInput.value, LIMITS.recipient);
    const message = sanitizeInput(messageInput.value, LIMITS.message);

    if (charCounter) {
      charCounter.textContent = `${messageInput.value.length} / ${LIMITS.message}`;
    }

    previewRecipient.textContent = recipient ? `Dearest ${recipient},` : 'Dearest Friend,';
    previewMessage.textContent =
      message ||
      'May your Christmas 2K26 glow with starlight, timeless warmth, and unforgettable moments of joy.';
    previewSender.textContent = sender ? `With love, ${sender}` : 'With love, Your Name';
  }

  function validateForm() {
    const sender = sanitizeInput(senderInput.value, LIMITS.sender);
    const recipient = sanitizeInput(recipientInput.value, LIMITS.recipient);
    const message = sanitizeInput(messageInput.value, LIMITS.message);

    if (!sender) {
      return { valid: false, error: 'Please enter your name.' };
    }
    if (!recipient) {
      return { valid: false, error: "Please enter the recipient's name." };
    }
    if (!message || message.length < 3) {
      return { valid: false, error: 'Please write a short Christmas message (at least 3 characters).' };
    }
    return {
      valid: true,
      data: { sender, recipient, message }
    };
  }

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.hidden = !msg;
  }

  function openComposer() {
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    updateLivePreview();
    showError('');
    if (onOpenChange) onOpenChange(true);
    window.setTimeout(() => {
      if (senderInput) senderInput.focus();
    }, 120);
  }

  function closeComposer() {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (onOpenChange) onOpenChange(false);
  }

  function openReceivedGreeting(greeting) {
    if (!receivedModal || !greeting) return;
    receivedRecipient.textContent = `For ${greeting.recipient}`;
    receivedMessage.textContent = greeting.message;
    receivedSender.textContent = `— ${greeting.sender}`;
    receivedModal.classList.add('is-open');
    receivedModal.setAttribute('aria-hidden', 'false');
    if (onOpenChange) onOpenChange(true);
  }

  function closeReceivedGreeting() {
    if (!receivedModal) return;
    receivedModal.classList.remove('is-open');
    receivedModal.setAttribute('aria-hidden', 'true');
    if (onOpenChange) onOpenChange(false);
  }

  senderInput?.addEventListener('input', () => {
    showError('');
    updateLivePreview();
  });
  recipientInput?.addEventListener('input', () => {
    showError('');
    updateLivePreview();
  });
  messageInput?.addEventListener('input', () => {
    showError('');
    updateLivePreview();
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (onSoundTap) onSoundTap();

    const result = validateForm();
    if (!result.valid) {
      showError(result.error);
      return;
    }

    showError('');
    currentGreeting = result.data;
    currentGeneratedUrl = buildGreetingShareUrl(currentGreeting);
    updateLivePreview();

    if (previewCard) {
      previewCard.classList.remove('card-shimmer');
      void previewCard.offsetWidth; // trigger reflow for animation replay
      previewCard.classList.add('card-shimmer');
    }
    if (shareActions) {
      shareActions.classList.add('is-ready');
    }
    if (onCelebrate) onCelebrate();
    if (onToast) onToast('Your personalized Christmas card is ready to share.');
  });

  function ensureGenerated() {
    const result = validateForm();
    if (!result.valid) {
      showError(result.error);
      return null;
    }
    showError('');
    currentGreeting = result.data;
    currentGeneratedUrl = buildGreetingShareUrl(currentGreeting);
    return { greeting: currentGreeting, url: currentGeneratedUrl };
  }

  downloadBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    const sender = sanitizeInput(senderInput.value, LIMITS.sender) || 'Your Name';
    const recipient = sanitizeInput(recipientInput.value, LIMITS.recipient) || 'Friend';
    const message =
      sanitizeInput(messageInput.value, LIMITS.message) ||
      'May your Christmas 2K26 glow with starlight, timeless warmth, and unforgettable moments of joy.';
    const ok = exportGreetingCardPng({ sender, recipient, message });
    if (onToast) {
      onToast(ok ? 'Luxury greeting card PNG downloaded.' : 'Could not export card image.');
    }
  });

  copyBtn?.addEventListener('click', async () => {
    if (onSoundTap) onSoundTap();
    const ready = ensureGenerated();
    if (!ready) return;
    const ok = await copyTextToClipboard(ready.url);
    if (onToast) {
      onToast(ok ? 'Shareable greeting link copied to clipboard.' : 'Could not copy link automatically.');
    }
  });

  whatsappBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    const ready = ensureGenerated();
    if (!ready) return;
    openWhatsAppShare({
      text: `✨ ${ready.greeting.sender} sent you a magical Christmas 2K26 wish for ${ready.greeting.recipient}! Open your personalized card inside the Christmas Universe:`,
      url: ready.url
    });
  });

  nativeBtn?.addEventListener('click', async () => {
    if (onSoundTap) onSoundTap();
    const ready = ensureGenerated();
    if (!ready) return;
    const res = await triggerNativeShare({
      title: `Christmas 2K26 Wish for ${ready.greeting.recipient}`,
      text: `${ready.greeting.sender} created a magical Christmas 2K26 greeting for ${ready.greeting.recipient}.`,
      url: ready.url
    });
    if (res.unsupported) {
      const ok = await copyTextToClipboard(ready.url);
      if (onToast) onToast(ok ? 'Link copied to clipboard.' : 'Use Copy Link or WhatsApp to share.');
    }
  });

  closeBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    closeComposer();
  });

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeComposer();
  });

  receivedEnterBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    closeReceivedGreeting();
    if (onCelebrate) onCelebrate();
  });

  receivedCreateBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    closeReceivedGreeting();
    openComposer();
  });

  receivedModal?.addEventListener('click', (e) => {
    if (e.target === receivedModal) closeReceivedGreeting();
  });

  return {
    openComposer,
    closeComposer,
    openReceivedGreeting,
    closeReceivedGreeting,
    isOpen: () =>
      Boolean(
        modal?.classList.contains('is-open') || receivedModal?.classList.contains('is-open')
      )
  };
}
