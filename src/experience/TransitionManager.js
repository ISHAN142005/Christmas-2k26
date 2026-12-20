import gsap from 'gsap';

/**
 * TransitionManager
 * Orchestrates silk-smooth cinema cross-dissolves between scenes and
 * coordinates clean animated editorial title/caption overlays without jarring jumps.
 */
export class TransitionManager {
  constructor() {
    this.curtainEl = document.getElementById('cinema-transition-curtain');
    this.captionLayer = document.getElementById('cinema-caption-layer');
    this.captionKicker = document.getElementById('cinema-caption-kicker');
    this.captionMain = document.getElementById('cinema-caption-main');
    this.captionSub = document.getElementById('cinema-caption-sub');
    this.curtainTween = null;
  }

  /**
   * Executes a graceful dip-to-midnight cross-dissolve around a scene switch callback.
   */
  crossDissolve(onMidpoint, { fadeOut = 0.52, fadeIn = 0.72 } = {}) {
    if (this.curtainTween) {
      this.curtainTween.kill();
      this.curtainTween = null;
    }
    if (!this.curtainEl) {
      if (onMidpoint) onMidpoint();
      return;
    }

    const tl = gsap.timeline();
    tl.to(this.curtainEl, {
      opacity: 0.92,
      duration: fadeOut,
      ease: 'power2.inOut',
      onComplete: () => {
        if (onMidpoint) onMidpoint();
      }
    });
    tl.to(this.curtainEl, {
      opacity: 0,
      duration: fadeIn,
      ease: 'power2.out',
      onComplete: () => {
        this.curtainTween = null;
      }
    });
    this.curtainTween = tl;
  }

  clearCurtainImmediate() {
    if (this.curtainTween) {
      this.curtainTween.kill();
      this.curtainTween = null;
    }
    if (this.curtainEl) {
      gsap.set(this.curtainEl, { opacity: 0 });
    }
  }

  showCaption({ kicker = '', title = '', subtitle = '', position = 'bottom' } = {}) {
    if (!this.captionLayer) return;
    this.captionLayer.dataset.pos = position;
    if (this.captionKicker) {
      this.captionKicker.textContent = kicker;
      this.captionKicker.hidden = !kicker;
    }
    if (this.captionMain) {
      this.captionMain.textContent = title;
      this.captionMain.hidden = !title;
    }
    if (this.captionSub) {
      this.captionSub.textContent = subtitle;
      this.captionSub.hidden = !subtitle;
    }
    this.captionLayer.classList.add('is-visible');
  }

  hideCaption() {
    this.captionLayer?.classList.remove('is-visible');
  }

  dispose() {
    this.clearCurtainImmediate();
    this.hideCaption();
  }
}
