import { copyToClipboard, shareViaWhatsApp, shareNativeOrCopy } from './sharing.js';
import { exportGreetingCardPng } from './cardExporter.js';
import { PERSONALISATION_LIMITS } from '../experience/PersonalisationManager.js';
import {
  SUGGESTION_CATALOG,
  pickNonRepeatingSuggestion,
  pickHarmoniousCompleteSurprise
} from './messageSuggestions.js';

/**
 * PersonalisationForm — THE SMART SENDER EXPERIENCE
 *
 * Enhances the Sender Creation Studio with:
 *  - 3 independent 10-option suggestion collections (30 curated messages total)
 *  - Per-field "✨ Surprise Me" (non-repeating randomiser + micro-animation)
 *  - Per-field "Explore 10 Suggestions" (compact card modal with tone badges & SELECT)
 *  - Per-field "✍️ Write My Own" (custom free-writing with live char counters & line-break support)
 *  - "🎄 Create a Complete Surprise" (coherent harmonious Randomise All)
 *  - "Reset" (clear message fields and start fresh)
 *  - Real-time Live Christmas Card Preview (always synced, zero placeholder overwrite)
 *  - Final Confirmation Preview before sealing the permanent personalised URL
 */
export class PersonalisationForm {
  constructor({ personalisationManager, onPreviewSurprise, onWatchDemo, showToast }) {
    this.personalisationManager = personalisationManager;
    this.onPreviewSurprise = onPreviewSurprise;
    this.onWatchDemo = onWatchDemo;
    this.showToast = showToast;

    this.screenEl = document.getElementById('sender-studio-screen');
    this.formViewEl = document.getElementById('sender-form-view');
    this.confirmViewEl = document.getElementById('sender-confirm-view');
    this.resultViewEl = document.getElementById('sender-result-view');
    this.formEl = document.getElementById('sender-surprise-form');

    // Inputs
    this.receiverInput = document.getElementById('sender-receiver-name');
    this.senderInput = document.getElementById('sender-your-name');
    this.messageInput = document.getElementById('sender-main-message');
    this.specialInput = document.getElementById('sender-special-message');
    this.wishesInput = document.getElementById('sender-wishes');
    this.detailsInput = document.getElementById('sender-details');

    this.fieldInputs = {
      message: this.messageInput,
      specialMessage: this.specialInput,
      wishes: this.wishesInput
    };

    // Counters & tone badges
    this.counters = {
      message: document.getElementById('counter-message'),
      specialMessage: document.getElementById('counter-specialMessage'),
      wishes: document.getElementById('counter-wishes'),
      details: document.getElementById('counter-details')
    };
    this.badges = {
      message: document.getElementById('badge-message'),
      specialMessage: document.getElementById('badge-specialMessage'),
      wishes: document.getElementById('badge-wishes')
    };

    // Live Preview Card DOM
    this.previewHeadline = document.getElementById('preview-headline');
    this.previewSalutation = document.getElementById('preview-salutation');
    this.previewBody = document.getElementById('preview-body');
    this.previewSpecial = document.getElementById('preview-special');
    this.previewWishes = document.getElementById('preview-wishes');
    this.previewSender = document.getElementById('preview-sender');
    this.previewDetails = document.getElementById('preview-details');

    // Final Confirmation View DOM
    this.confirmHeadline = document.getElementById('confirm-headline');
    this.confirmSalutation = document.getElementById('confirm-salutation');
    this.confirmBody = document.getElementById('confirm-body');
    this.confirmSpecial = document.getElementById('confirm-special');
    this.confirmWishes = document.getElementById('confirm-wishes');
    this.confirmSender = document.getElementById('confirm-sender');
    this.confirmDetails = document.getElementById('confirm-details');

    // Suggestion Browser Modal DOM
    this.modalBackdrop = document.getElementById('suggestion-browser-modal');
    this.modalTitle = document.getElementById('suggestion-modal-title');
    this.modalSubtitle = document.getElementById('suggestion-modal-subtitle');
    this.modalGrid = document.getElementById('suggestion-cards-grid');
    this.activeModalField = null;

    // Result View DOM
    this.shareUrlInput = document.getElementById('generated-share-url');
    this.resultSummaryEl = document.getElementById('generated-result-summary');

    // Independent per-field last-selected IDs (guarantees non-repeating random picks!)
    this.lastPickedIds = {
      message: null,
      specialMessage: null,
      wishes: null
    };

    this.pendingDraft = null;
    this.generatedUrl = '';
    this.generatedData = null;

    this._bindEvents();
    this._updateAllCounters();
    this._updateLivePreview();
  }

  _bindEvents() {
    if (!this.formEl) return;

    // Live input listeners across all 6 fields (instant preview + char counter sync)
    const allLiveInputs = [
      this.receiverInput,
      this.senderInput,
      this.messageInput,
      this.specialInput,
      this.wishesInput,
      this.detailsInput
    ];

    allLiveInputs.forEach((input) => {
      if (!input) return;
      input.addEventListener('input', () => {
        // If user manually edits a smart message field, switch its tone badge to custom if text no longer matches a preset
        for (const key of ['message', 'specialMessage', 'wishes']) {
          if (this.fieldInputs[key] === input) {
            const match = SUGGESTION_CATALOG[key].items.find(
              (item) => item.text.trim() === input.value.trim()
            );
            this._setToneBadge(key, match ? match.tone : '');
            if (!match) this.lastPickedIds[key] = null;
          }
        }
        this._updateAllCounters();
        this._updateLivePreview();
      });
    });

    // Per-field smart action buttons ("✨ Surprise Me", "Explore 10 Suggestions", "✍️ Write My Own")
    document.querySelectorAll('.smart-action-btn[data-field]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const field = btn.dataset.field;
        const action = btn.dataset.action;
        if (!field || !SUGGESTION_CATALOG[field]) return;

        if (action === 'surprise') {
          this.surpriseField(field);
        } else if (action === 'explore') {
          this.openSuggestionBrowser(field);
        } else if (action === 'custom') {
          this.focusCustomWriting(field);
        }
      });
    });

    // Randomise All: "🎄 Create a Complete Surprise"
    document.getElementById('btn-complete-surprise')?.addEventListener('click', () => {
      this.createCompleteSurprise();
    });

    // Reset all 3 message fields cleanly
    document.getElementById('btn-reset-messages')?.addEventListener('click', () => {
      this.resetMessages();
    });

    // Suggestion Browser Modal events
    document.getElementById('btn-close-suggestion-modal')?.addEventListener('click', () => {
      this.closeSuggestionBrowser();
    });
    this.modalBackdrop?.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) this.closeSuggestionBrowser();
    });
    document.getElementById('btn-modal-random-pick')?.addEventListener('click', () => {
      if (!this.activeModalField) return;
      const field = this.activeModalField;
      this.closeSuggestionBrowser();
      this.surpriseField(field);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modalBackdrop && !this.modalBackdrop.hidden) {
        this.closeSuggestionBrowser();
      }
    });

    // Step 1 Submit -> Validate & Show Final Confirmation Preview ("Preview Before Sharing")
    this.formEl.addEventListener('submit', (event) => {
      event.preventDefault();
      const draft = this._collectDraft();

      if (!draft.receiver) {
        this.showToast?.("Please enter the receiver's name.");
        this.receiverInput?.focus();
        return;
      }
      if (!draft.sender) {
        this.showToast?.('Please enter your name.');
        this.senderInput?.focus();
        return;
      }
      if (!draft.message) {
        this.showToast?.('Please write or choose a personalised Christmas message.');
        this.messageInput?.focus();
        return;
      }

      this.pendingDraft = draft;
      this._renderConfirmationPreview(draft);
      this._showStageView('confirm');
    });

    // Step 2 Confirm -> Permanently seal & generate shareable URL
    document.getElementById('btn-confirm-generate')?.addEventListener('click', () => {
      if (!this.pendingDraft) return;
      const data = this.personalisationManager.setData(this.pendingDraft);
      const url = this.personalisationManager.buildShareUrl(data);
      this.generatedData = data;
      this.generatedUrl = url;

      if (this.shareUrlInput) this.shareUrlInput.value = url;
      if (this.resultSummaryEl) {
        this.resultSummaryEl.textContent = `A personalised 8-scene Christmas film prepared for ${data.receiver}, from ${data.sender}.`;
      }

      this._showStageView('result');
      this.showToast?.('Your personalised Christmas surprise link is ready.');
    });

    // Back from Confirmation Preview to Edit
    document.getElementById('btn-back-to-edit')?.addEventListener('click', () => {
      this._showStageView('form');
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

    // Return from Result view to Edit form
    document.getElementById('btn-edit-surprise')?.addEventListener('click', () => {
      this._showStageView('form');
    });

    // Optional watch preview film link for root visitors
    document.getElementById('btn-watch-demo-film')?.addEventListener('click', () => {
      if (this.onWatchDemo) this.onWatchDemo();
    });
  }

  _collectDraft() {
    return {
      receiver: (this.receiverInput?.value || '').trim(),
      sender: (this.senderInput?.value || '').trim(),
      message: (this.messageInput?.value || '').trim(),
      specialMessage: (this.specialInput?.value || '').trim(),
      wishes: (this.wishesInput?.value || '').trim(),
      details: (this.detailsInput?.value || '').trim()
    };
  }

  _showStageView(view) {
    if (this.formViewEl) this.formViewEl.hidden = view !== 'form';
    if (this.confirmViewEl) this.confirmViewEl.hidden = view !== 'confirm';
    if (this.resultViewEl) this.resultViewEl.hidden = view !== 'result';
    this.screenEl?.querySelector('.sender-studio-scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // =========================================================================
  // SMART MESSAGE ACTIONS
  // =========================================================================
  surpriseField(fieldKey) {
    const catalog = SUGGESTION_CATALOG[fieldKey];
    const input = this.fieldInputs[fieldKey];
    if (!catalog || !input) return;

    const picked = pickNonRepeatingSuggestion(
      catalog.items,
      input.value,
      this.lastPickedIds[fieldKey]
    );
    this._applySuggestionToField(fieldKey, picked);
    this.showToast?.(`✨ ${catalog.title}: "${picked.tone}" selected.`);
  }

  createCompleteSurprise() {
    const trio = pickHarmoniousCompleteSurprise(
      {
        message: this.messageInput?.value || '',
        specialMessage: this.specialInput?.value || '',
        wishes: this.wishesInput?.value || ''
      },
      this.lastPickedIds
    );

    ['message', 'specialMessage', 'wishes'].forEach((key, index) => {
      window.setTimeout(() => {
        this._applySuggestionToField(key, trio[key]);
      }, index * 110);
    });

    this.showToast?.('🎄 Complete harmonious Christmas surprise generated!');
  }

  resetMessages() {
    ['message', 'specialMessage', 'wishes'].forEach((key) => {
      const input = this.fieldInputs[key];
      if (input) input.value = '';
      this.lastPickedIds[key] = null;
      this._setToneBadge(key, '');
    });
    this._updateAllCounters();
    this._updateLivePreview();
    this.showToast?.('Message fields cleared. Ready for a fresh start.');
  }

  focusCustomWriting(fieldKey) {
    const input = this.fieldInputs[fieldKey];
    if (!input) return;
    this._setToneBadge(fieldKey, '');
    input.focus();
    const len = input.value.length;
    try {
      input.setSelectionRange(len, len);
    } catch {
      // Ignore on unsupported input types
    }
    this._triggerFieldMicroAnimation(fieldKey, 'custom');
  }

  _applySuggestionToField(fieldKey, suggestion) {
    const input = this.fieldInputs[fieldKey];
    if (!input || !suggestion) return;
    input.value = suggestion.text;
    this.lastPickedIds[fieldKey] = suggestion.id;
    this._setToneBadge(fieldKey, suggestion.tone);
    this._updateAllCounters();
    this._updateLivePreview();
    this._triggerFieldMicroAnimation(fieldKey, 'sparkle');
  }

  _setToneBadge(fieldKey, toneText) {
    const badge = this.badges[fieldKey];
    if (!badge) return;
    if (toneText) {
      badge.textContent = toneText;
      badge.hidden = false;
    } else {
      badge.textContent = '';
      badge.hidden = true;
    }
  }

  _triggerFieldMicroAnimation(fieldKey, kind = 'sparkle') {
    const input = this.fieldInputs[fieldKey];
    if (!input) return;
    const cls = kind === 'custom' ? 'is-custom-focus' : 'is-magic-pulse';
    input.classList.remove('is-magic-pulse', 'is-custom-focus');
    // Force reflow so rapid clicks re-trigger smoothly
    void input.offsetWidth;
    input.classList.add(cls);
    window.setTimeout(() => input.classList.remove(cls), 760);

    // Subtle shimmer on live preview paper too
    const paper = document.querySelector('#live-christmas-preview .live-preview-paper');
    if (paper && kind === 'sparkle') {
      paper.classList.remove('is-preview-updated');
      void paper.offsetWidth;
      paper.classList.add('is-preview-updated');
      window.setTimeout(() => paper.classList.remove('is-preview-updated'), 620);
    }
  }

  // =========================================================================
  // COMPACT 10-SUGGESTION BROWSER MODAL
  // =========================================================================
  openSuggestionBrowser(fieldKey) {
    const catalog = SUGGESTION_CATALOG[fieldKey];
    if (!catalog || !this.modalBackdrop || !this.modalGrid) return;

    this.activeModalField = fieldKey;
    if (this.modalTitle) this.modalTitle.textContent = catalog.title;
    if (this.modalSubtitle) this.modalSubtitle.textContent = catalog.subtitle;

    const currentText = (this.fieldInputs[fieldKey]?.value || '').trim();
    this.modalGrid.innerHTML = '';

    catalog.items.forEach((item, index) => {
      const isSelected = currentText === item.text.trim();
      const card = document.createElement('article');
      card.className = `suggestion-card${isSelected ? ' is-selected' : ''}`;

      const topRow = document.createElement('div');
      topRow.className = 'suggestion-card-top';

      const badge = document.createElement('span');
      badge.className = 'suggestion-tone-pill';
      badge.textContent = `${String(index + 1).padStart(2, '0')} · ${item.tone}`;

      const selectBtn = document.createElement('button');
      selectBtn.type = 'button';
      selectBtn.className = 'btn-select-suggestion';
      selectBtn.textContent = isSelected ? 'SELECTED ✓' : 'SELECT';
      selectBtn.addEventListener('click', () => {
        this._applySuggestionToField(fieldKey, item);
        this.closeSuggestionBrowser();
        this.showToast?.(`Selected "${item.tone}" for ${catalog.title}.`);
      });

      topRow.append(badge, selectBtn);

      const copy = document.createElement('p');
      copy.className = 'suggestion-card-text';
      copy.textContent = item.text;

      card.append(topRow, copy);
      this.modalGrid.appendChild(card);
    });

    this.modalBackdrop.hidden = false;
    this.modalBackdrop.classList.add('is-visible');
  }

  closeSuggestionBrowser() {
    if (!this.modalBackdrop) return;
    this.modalBackdrop.classList.remove('is-visible');
    this.modalBackdrop.hidden = true;
    this.activeModalField = null;
  }

  // =========================================================================
  // LIVE CHARACTER COUNTERS & LIVE CHRISTMAS CARD PREVIEW
  // =========================================================================
  _updateAllCounters() {
    const pairs = [
      ['message', this.messageInput, PERSONALISATION_LIMITS.message],
      ['specialMessage', this.specialInput, PERSONALISATION_LIMITS.specialMessage],
      ['wishes', this.wishesInput, PERSONALISATION_LIMITS.wishes],
      ['details', this.detailsInput, PERSONALISATION_LIMITS.details]
    ];

    pairs.forEach(([key, input, max]) => {
      const el = this.counters[key];
      if (!el || !input) return;
      const len = input.value.length;
      el.textContent = `${len} / ${max}`;
      el.classList.toggle('is-near-limit', len >= Math.floor(max * 0.9));
    });
  }

  _updateLivePreview() {
    const receiver = (this.receiverInput?.value || '').trim();
    const sender = (this.senderInput?.value || '').trim();
    const message = this.messageInput?.value || '';
    const specialMessage = this.specialInput?.value || '';
    const wishes = this.wishesInput?.value || '';
    const details = (this.detailsInput?.value || '').trim();

    if (this.previewHeadline) {
      this.previewHeadline.textContent = receiver
        ? `MERRY CHRISTMAS, ${receiver.toUpperCase()}!`
        : 'MERRY CHRISTMAS!';
    }
    if (this.previewSalutation) {
      this.previewSalutation.textContent = receiver ? `Dear ${receiver},` : 'Dear Friend,';
    }
    if (this.previewBody) {
      if (message.trim()) {
        this.previewBody.textContent = message;
        this.previewBody.classList.remove('is-empty');
      } else {
        this.previewBody.textContent =
          'Your personalised Christmas message will appear here as you compose it.';
        this.previewBody.classList.add('is-empty');
      }
    }
    if (this.previewSpecial) {
      this.previewSpecial.textContent = specialMessage;
      this.previewSpecial.hidden = !specialMessage.trim();
    }
    if (this.previewWishes) {
      this.previewWishes.textContent = wishes.trim() ? `✦ ${wishes}` : '';
      this.previewWishes.hidden = !wishes.trim();
    }
    if (this.previewSender) {
      this.previewSender.textContent = sender || 'Your Name';
    }
    if (this.previewDetails) {
      this.previewDetails.textContent = details;
      this.previewDetails.hidden = !details;
    }
  }

  _renderConfirmationPreview(draft) {
    if (this.confirmHeadline) {
      this.confirmHeadline.textContent = `MERRY CHRISTMAS, ${draft.receiver.toUpperCase()}!`;
    }
    if (this.confirmSalutation) {
      this.confirmSalutation.textContent = `Dear ${draft.receiver},`;
    }
    if (this.confirmBody) {
      this.confirmBody.textContent = draft.message;
    }
    if (this.confirmSpecial) {
      this.confirmSpecial.textContent = draft.specialMessage;
      this.confirmSpecial.hidden = !draft.specialMessage;
    }
    if (this.confirmWishes) {
      this.confirmWishes.textContent = draft.wishes ? `✦ ${draft.wishes}` : '';
      this.confirmWishes.hidden = !draft.wishes;
    }
    if (this.confirmSender) {
      this.confirmSender.textContent = draft.sender;
    }
    if (this.confirmDetails) {
      this.confirmDetails.textContent = draft.details;
      this.confirmDetails.hidden = !draft.details;
    }
  }

  show() {
    if (this.screenEl) {
      this.screenEl.hidden = false;
      this.screenEl.classList.add('is-visible');
    }
  }

  hide() {
    this.closeSuggestionBrowser();
    if (this.screenEl) {
      this.screenEl.classList.remove('is-visible');
      this.screenEl.hidden = true;
    }
  }
}
