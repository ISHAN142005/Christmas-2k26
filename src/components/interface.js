import {
  copyTextToClipboard,
  openWhatsAppShare,
  triggerNativeShare,
  canUseNativeShare,
  getBaseShareUrl,
  DEFAULT_SHARE_TITLE,
  DEFAULT_SHARE_TEXT
} from './sharing.js';

/**
 * Orchestrates the 5-Scene Cinematic Intro UI, Poetic Wish Banners,
 * Christmas Message Overlay, Share Popover, Toast Notifications,
 * and Desktop Custom Cursor + Golden Sparkle Trail.
 */

const INTRO_CHAPTER_LINES = {
  unknown: 'In the stillness of a winter midnight…',
  journey: 'Beyond the snowbound peaks, a quiet valley awakens…',
  reveal: 'Where a single golden light waits across the frozen lake…',
  'grand-reveal': 'Behold the magic of Christmas 2K26.'
};

const TREE_CLICK_WISHES = [
  'May your Christmas 2K26 glow brighter than every star above the winter peaks.',
  'A moment of alpine wonder, wrapped in emerald and gold — Merry Christmas 2K26.',
  'Somewhere in this winter universe, a little extra magic just lit up for you.',
  'Wishing you golden warmth, quiet joy, and unforgettable nights this season.',
  'Let the light of the evergreen guide every dream into the coming year.'
];

export function initInterface({
  device,
  onEnterUniverse,
  onSkipIntro,
  onSoundTap
}) {
  const introOverlay = document.getElementById('intro-overlay');
  const introChapterText = document.getElementById('intro-chapter-text');
  const enterBtn = document.getElementById('intro-enter-btn');
  const skipBtn = document.getElementById('intro-skip-btn');
  const topHeader = document.getElementById('top-header');
  const controlDock = document.getElementById('control-dock');
  const cameraBar = document.getElementById('camera-bar');
  const interactionHint = document.getElementById('interaction-hint');

  const messageModal = document.getElementById('message-modal');
  const messageCloseBtn = document.getElementById('message-close');

  const treeWishBanner = document.getElementById('tree-wish-banner');
  const treeWishText = document.getElementById('tree-wish-text');

  const sharePopover = document.getElementById('share-popover');
  const shareCopyBtn = document.getElementById('share-copy-btn');
  const shareWaBtn = document.getElementById('share-wa-btn');
  const shareNativeBtn = document.getElementById('share-native-btn');

  const toastEl = document.getElementById('toast-notification');
  const toastText = document.getElementById('toast-text');

  let wishIndex = 0;
  let wishTimeout = null;
  let toastTimeout = null;
  let hintHidden = false;
  let introDismissed = false;

  if (shareNativeBtn && !canUseNativeShare()) {
    shareNativeBtn.hidden = true;
  }

  function showToast(text, durationMs = 3400) {
    if (!toastEl || !toastText) return;
    toastText.textContent = text;
    toastEl.classList.add('is-visible');
    if (toastTimeout) window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, durationMs);
  }

  function hideInteractionHint() {
    if (hintHidden) return;
    hintHidden = true;
    interactionHint?.classList.remove('is-visible');
  }

  function showWishMessage(customText, durationMs = 4600) {
    hideInteractionHint();
    if (!treeWishBanner || !treeWishText) return;
    treeWishText.textContent = customText;
    treeWishBanner.classList.add('is-visible');
    if (wishTimeout) window.clearTimeout(wishTimeout);
    wishTimeout = window.setTimeout(() => {
      treeWishBanner.classList.remove('is-visible');
    }, durationMs);
  }

  function showTreeClickWish() {
    const msg = TREE_CLICK_WISHES[wishIndex % TREE_CLICK_WISHES.length];
    wishIndex += 1;
    showWishMessage(msg, 4400);
  }

  function revealIntroStage(stage) {
    if (!introOverlay || introDismissed) return;
    introOverlay.dataset.stage = stage;

    if (introChapterText) {
      const line = INTRO_CHAPTER_LINES[stage];
      if (line) {
        introChapterText.classList.remove('is-shown');
        window.setTimeout(() => {
          if (introDismissed) return;
          introChapterText.textContent = line;
          introChapterText.classList.add('is-shown');
        }, 180);
      } else {
        introChapterText.classList.remove('is-shown');
      }
    }
  }

  function dismissIntro(wasSkipped = false) {
    if (introDismissed) return;
    introDismissed = true;
    introOverlay?.classList.add('is-hidden');
    introOverlay?.setAttribute('aria-hidden', 'true');

    topHeader?.classList.add('is-visible');
    controlDock?.classList.add('is-visible');
    cameraBar?.classList.add('is-visible');

    window.setTimeout(() => {
      if (!hintHidden) {
        interactionHint?.classList.add('is-visible');
      }
    }, wasSkipped ? 750 : 1800);

    window.setTimeout(() => {
      hideInteractionHint();
    }, 11000);
  }

  enterBtn?.addEventListener('click', () => {
    dismissIntro(false);
    if (onEnterUniverse) onEnterUniverse();
  });

  skipBtn?.addEventListener('click', () => {
    dismissIntro(true);
    if (onSkipIntro) onSkipIntro();
  });

  // Christmas Message Modal
  function openChristmasMessage() {
    closeSharePopover();
    messageModal?.classList.add('is-open');
    messageModal?.setAttribute('aria-hidden', 'false');
  }

  function closeChristmasMessage() {
    messageModal?.classList.remove('is-open');
    messageModal?.setAttribute('aria-hidden', 'true');
  }

  messageCloseBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    closeChristmasMessage();
  });

  messageModal?.addEventListener('click', (e) => {
    if (e.target === messageModal) closeChristmasMessage();
  });

  // Share Popover
  function isShareOpen() {
    return Boolean(sharePopover?.classList.contains('is-open'));
  }

  function openSharePopover() {
    sharePopover?.classList.add('is-open');
    sharePopover?.setAttribute('aria-hidden', 'false');
  }

  function closeSharePopover() {
    sharePopover?.classList.remove('is-open');
    sharePopover?.setAttribute('aria-hidden', 'true');
  }

  function toggleSharePopover() {
    if (isShareOpen()) {
      closeSharePopover();
      return false;
    }
    openSharePopover();
    return true;
  }

  shareCopyBtn?.addEventListener('click', async () => {
    if (onSoundTap) onSoundTap();
    const ok = await copyTextToClipboard(getBaseShareUrl());
    showToast(ok ? 'Universe link copied to clipboard.' : 'Unable to copy link.');
    closeSharePopover();
  });

  shareWaBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    openWhatsAppShare({
      text: `✨ ${DEFAULT_SHARE_TEXT}`,
      url: getBaseShareUrl()
    });
    closeSharePopover();
  });

  shareNativeBtn?.addEventListener('click', async () => {
    if (onSoundTap) onSoundTap();
    const res = await triggerNativeShare({
      title: DEFAULT_SHARE_TITLE,
      text: DEFAULT_SHARE_TEXT,
      url: getBaseShareUrl()
    });
    if (res.unsupported) {
      const ok = await copyTextToClipboard(getBaseShareUrl());
      showToast(ok ? 'Universe link copied to clipboard.' : 'Share via WhatsApp or Copy Link.');
    }
    closeSharePopover();
  });

  document.addEventListener('click', (e) => {
    if (!isShareOpen()) return;
    const shareBtn = document.getElementById('ctrl-share');
    if (
      sharePopover &&
      !sharePopover.contains(e.target) &&
      shareBtn &&
      !shareBtn.contains(e.target)
    ) {
      closeSharePopover();
    }
  });

  // =========================================================================
  // LUXURY DESKTOP CUSTOM CURSOR + GOLDEN SPARKLE TRAIL
  // =========================================================================
  let cursorCleanup = null;
  let setSceneHover = () => {};

  if (device.isDesktop && !device.isTouch && !device.prefersReducedMotion) {
    const cursorRing = document.getElementById('custom-cursor-ring');
    const cursorDot = document.getElementById('custom-cursor-dot');
    const trailCanvas = document.getElementById('cursor-trail-canvas');

    if (cursorRing && cursorDot && trailCanvas) {
      document.body.classList.add('has-custom-cursor');

      const ctx = trailCanvas.getContext('2d');
      let cw = (trailCanvas.width = window.innerWidth);
      let ch = (trailCanvas.height = window.innerHeight);

      let mouseX = -100;
      let mouseY = -100;
      let ringX = -100;
      let ringY = -100;
      let visible = false;
      let rafId = null;

      const trailParticles = [];
      let lastSpawnX = -100;
      let lastSpawnY = -100;

      const onResize = () => {
        cw = trailCanvas.width = window.innerWidth;
        ch = trailCanvas.height = window.innerHeight;
      };
      window.addEventListener('resize', onResize);

      const onMove = (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        if (!visible) {
          visible = true;
          ringX = mouseX;
          ringY = mouseY;
          cursorRing.classList.add('is-visible');
          cursorDot.classList.add('is-visible');
        }

        const dist = Math.hypot(mouseX - lastSpawnX, mouseY - lastSpawnY);
        if (dist > 14 && trailParticles.length < 34) {
          lastSpawnX = mouseX;
          lastSpawnY = mouseY;
          trailParticles.push({
            x: mouseX + (Math.random() - 0.5) * 4,
            y: mouseY + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 0.45,
            vy: 0.2 + Math.random() * 0.5,
            life: 1.0,
            size: 1.0 + Math.random() * 1.7,
            gold: Math.random() > 0.25
          });
        }

        const interactive = e.target?.closest?.('button, a, input, textarea, [role="button"]');
        cursorRing.classList.toggle('is-hover-ui', Boolean(interactive));
      };

      const onLeave = () => {
        visible = false;
        cursorRing.classList.remove('is-visible');
        cursorDot.classList.remove('is-visible');
      };

      const onDown = () => cursorRing.classList.add('is-pressed');
      const onUp = () => cursorRing.classList.remove('is-pressed');

      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave, { passive: true });
      window.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });

      setSceneHover = (hoverType) => {
        cursorRing.classList.toggle('is-hover-tree', hoverType === 'tree' || hoverType === 'village');
        cursorRing.classList.toggle('is-hover-star', hoverType === 'star');
      };

      const renderCursor = () => {
        rafId = window.requestAnimationFrame(renderCursor);
        if (document.hidden) return;

        ringX += (mouseX - ringX) * 0.16;
        ringY += (mouseY - ringY) * 0.16;

        cursorDot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
        cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;

        if (trailParticles.length > 0) {
          ctx.clearRect(0, 0, cw, ch);
          for (let i = trailParticles.length - 1; i >= 0; i--) {
            const p = trailParticles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.032;
            if (p.life <= 0) {
              trailParticles.splice(i, 1);
              continue;
            }
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            ctx.fillStyle = p.gold
              ? `rgba(242, 201, 120, ${p.life * 0.65})`
              : `rgba(154, 216, 255, ${p.life * 0.55})`;
            ctx.fill();
          }
        } else {
          ctx.clearRect(0, 0, cw, ch);
        }
      };

      renderCursor();

      cursorCleanup = () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerleave', onLeave);
        window.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
      };
    }
  }

  return {
    showToast,
    showWishMessage,
    showTreeClickWish,
    hideInteractionHint,
    revealIntroStage,
    dismissIntro,
    openChristmasMessage,
    closeChristmasMessage,
    isMessageOpen: () => Boolean(messageModal?.classList.contains('is-open')),
    toggleSharePopover,
    closeSharePopover,
    isShareOpen,
    setSceneHover,
    dispose() {
      if (wishTimeout) clearTimeout(wishTimeout);
      if (toastTimeout) clearTimeout(toastTimeout);
      if (cursorCleanup) cursorCleanup();
    }
  };
}
