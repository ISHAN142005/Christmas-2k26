import { copyToClipboard, shareViaWhatsApp, shareNativeOrCopy } from './sharing.js';
import { exportGreetingCardPng } from './cardExporter.js';

/**
 * PersonalisationForm — THE SENDER EXPERIENCE
 * Luxury editorial greeting studio allowing the sender to craft a personalised
 * 8-scene cinematic Christmas movie for someone special and generate a unique shareable URL.
 */
export class PersonalisationForm {
  constructor({ personalisationManager, onPreviewSurprise, onWatchDemo, showToast }) {
    this.personalisationManager = personalisationManager;
    this.onPreviewSurprise = onPreviewSurprise;
    this.onWatchDemo = onWatchDemo;
    this.showToast = showToast;

    this.screenEl = document.getElementById('sender-studio-screen');
    this.formCardEl = document.getElementById('sender-form-view');
    this.resultCardEl = document.getElementById('sender-result-view');
    this.formEl = document.getElementById('sender-surprise-form');

    this.receiverInput = document.getElementById('sender-receiver-name');
    this.senderInput = document.getElementById('sender-your-name');
    this.messageInput = document.getElementById('sender-main-message');
    this.specialInput = document.getElementById('sender-special-message');
    this.wishesInput = document.getElementById('sender-wishes');
    this.detailsInput = document.getElementById('sender-details');

    this.shareUrlInput = document.getElementById('generated-share-url');
    this.resultSummaryEl = document.getElementById('generated-result-summary');

    this.generatedUrl = '';
    this.generatedData = null;

    this._bindEvents();
  }

  _bindEvents() {
    if (!this.formEl) return;

    // One-tap poetic wish inspirations
    document.querySelectorAll('[data-wish-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        if (this.wishesInput) {
          this.wishesInput.value = chip.dataset.wishChip || '';
          this.wishesInput.focus();
        }
      });
    });

    // Submit form -> CREATE MY CHRISTMAS SURPRISE
    this.formEl.addEventListener('submit', (event) => {
      event.preventDefault();
      const receiver = (this.receiverInput?.value || '').trim();
      const sender = (this.senderInput?.value || '').trim();
      const message = (this.messageInput?.value || '').trim();
      const specialMessage = (this.specialInput?.value || '').trim();
      const wishes = (this.wishesInput?.value || '').trim();
      const details = (this.detailsInput?.value || '').trim();

      if (!receiver) {
        this.showToast?.("Please enter the receiver's name.");
        this.receiverInput?.focus();
        return;
      }
      if (!sender) {
        this.showToast?.('Please enter your name.');
        this.senderInput?.focus();
        return;
      }
      if (!message) {
        this.showToast?.('Please write a personalised Christmas message.');
        this.messageInput?.focus();
        return;
      }

      const data = this.personalisationManager.setData({
        receiver,
        sender,
        message,
        specialMessage,
        wishes,
        details
      });
      const url = this.personalisationManager.buildShareUrl(data);
      this.generatedData = data;
      this.generatedUrl = url;

      if (this.shareUrlInput) this.shareUrlInput.value = url;
      if (this.resultSummaryEl) {
        this.resultSummaryEl.textContent = `A personalised 8-scene Christmas film prepared for ${data.receiver}, from ${data.sender}.`;
      }

      this.formCardEl && (this.formCardEl.hidden = true);
      this.resultCardEl && (this.resultCardEl.hidden = false);
      this.showToast?.('Your personalised Christmas surprise link is ready.');
    });

    // Copy generated link
    document.getElementById('btn-copy-surprise-url')?.addEventListener('click', async () => {
      if (!this.generatedUrl) return;
      const ok = await copyToClipboard(this.generatedUrl);
      this.showToast?.(ok ? 'Surprise link copied to clipboard.' : 'Select and copy the link above.');
    });

    // Native share or clipboard fallback
    document.getElementById('btn-native-share-surprise')?.addEventListener('click', async () => {
      if (!this.generatedUrl || !this.generatedData) return;
      const res = await shareNativeOrCopy({
        title: `A Christmas 2K26 Surprise for ${this.generatedData.receiver}`,
        text: `${this.generatedData.sender} created a magical Christmas movie experience for ${this.generatedData.receiver}:`,
        url: this.generatedUrl
      });
      if (res === 'copied') this.showToast?.('Surprise link copied to clipboard.');
      else if (res === 'shared') this.showToast?.('Shared your Christmas surprise.');
    });

    // WhatsApp share
    document.getElementById('btn-whatsapp-surprise')?.addEventListener('click', () => {
      if (!this.generatedUrl || !this.generatedData) return;
      shareViaWhatsApp({
        text: `A little Christmas magic is waiting for you, ${this.generatedData.receiver} — created by ${this.generatedData.sender}:`,
        url: this.generatedUrl
      });
    });

    // Download keepsake greeting PNG
    document.getElementById('btn-download-surprise-card')?.addEventListener('click', () => {
      if (!this.generatedData) return;
      exportGreetingCardPng({
        sender: this.generatedData.sender,
        receiver: this.generatedData.receiver,
        message: this.generatedData.message
      });
      this.showToast?.('Downloading your luxury keepsake Christmas card.');
    });

    // Preview the exact receiver cinema experience
    document.getElementById('btn-preview-surprise')?.addEventListener('click', () => {
      if (this.generatedData && this.onPreviewSurprise) {
        this.onPreviewSurprise(this.generatedData, this.generatedUrl);
      }
    });

    // Return to edit form
    document.getElementById('btn-edit-surprise')?.addEventListener('click', () => {
      this.resultCardEl && (this.resultCardEl.hidden = true);
      this.formCardEl && (this.formCardEl.hidden = false);
    });

    // Optional watch preview film link for root visitors
    document.getElementById('btn-watch-demo-film')?.addEventListener('click', () => {
      if (this.onWatchDemo) this.onWatchDemo();
    });
  }

  show() {
    if (this.screenEl) {
      this.screenEl.hidden = false;
      this.screenEl.classList.add('is-visible');
    }
  }

  hide() {
    if (this.screenEl) {
      this.screenEl.classList.remove('is-visible');
      this.screenEl.hidden = true;
    }
  }
}
