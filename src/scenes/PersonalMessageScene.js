import gsap from 'gsap';
import { TimelineManager } from '../experience/TimelineManager.js';

/**
 * SCENE 5 — THE PERSONAL CHRISTMAS MESSAGE (~15–18 seconds, unhurried emotional pacing)
 * Illuminated emerald Christmas tree & softly falling snow in the background.
 * Progressively reveals:
 *   "MERRY CHRISTMAS, [RECEIVER NAME]!"
 *   "Dear [Receiver Name],"
 *   Sender's personalised message, special personal message, optional wishes,
 *   and signature "With love, [Sender Name]" + optional details.
 * Musical Cue: 'message' (Soft Emotional Piano & Strings)
 */
export class PersonalMessageScene {
  constructor({ universe, audioManager, transitionManager, personalisationManager }) {
    this.id = 'message';
    this.roman = 'V';
    this.title = 'A Personal Christmas Message';
    this.audioTrack = 'message';
    this.universe = universe;
    this.audioManager = audioManager;
    this.transitionManager = transitionManager;
    this.personalisationManager = personalisationManager;
    this.timelines = new TimelineManager();

    this.stageEl = document.getElementById('personal-message-stage');
    this.headlineEl = document.getElementById('pm-headline');
    this.salutationEl = document.getElementById('pm-salutation');
    this.bodyEl = document.getElementById('pm-body');
    this.specialEl = document.getElementById('pm-special');
    this.wishesEl = document.getElementById('pm-wishes');
    this.signatureEl = document.getElementById('pm-signature');
    this.detailsEl = document.getElementById('pm-details');
  }

  enter() {
    this.universe.exitWorkshopStage();
    this.universe.santa.stopCinemaFlight();
    this.universe.presents.setCinemaGiftState({ visible: false });
    this.universe.skyWriting.clear();
    this.universe.setCinemaMode(true);

    // Warm, intimate backlit illumination so the letter glows gently over the snowy tree
    this.universe.setStageLighting({
      starsReveal: 1.0,
      skyReveal: 1.0,
      worldReveal: 0.96,
      snowReveal: 1.0,
      treeReveal: 1.0,
      lightsReveal: 1.0,
      starReveal: 1.0,
      auroraReveal: 0.78,
      treeGlow: 1.0,
      motesReveal: 0.9,
      explosion: 0.0,
      exposure: 0.92,
      keyLight: 0.88,
      moonLight: 0.85,
      auroraRim: 0.48
    });

    const data = this.personalisationManager.getData();
    const receiverUpper = (data.receiver || 'Friend').toUpperCase();

    if (this.headlineEl) {
      this.headlineEl.textContent = `MERRY CHRISTMAS, ${receiverUpper}!`;
    }
    if (this.salutationEl) {
      this.salutationEl.textContent = `Dear ${data.receiver || 'Friend'},`;
    }
    if (this.bodyEl) {
      this.bodyEl.textContent = data.message || '';
    }
    if (this.specialEl) {
      this.specialEl.textContent = data.specialMessage || '';
      this.specialEl.hidden = !data.specialMessage;
    }
    if (this.wishesEl) {
      this.wishesEl.textContent = data.wishes ? `✦ ${data.wishes}` : '';
      this.wishesEl.hidden = !data.wishes;
    }
    if (this.signatureEl) {
      this.signatureEl.innerHTML = `<span class="pm-sig-label">With love,</span><span class="pm-sig-name"></span>`;
      const nameSpan = this.signatureEl.querySelector('.pm-sig-name');
      if (nameSpan) nameSpan.textContent = data.sender || 'Christmas 2K26';
    }
    if (this.detailsEl) {
      this.detailsEl.textContent = data.details || '';
      this.detailsEl.hidden = !data.details;
    }

    // Prepare hidden state for progressive editorial reveal
    const revealEls = this._getActiveElements();
    gsap.set(revealEls, { opacity: 0, y: 18 });
    this.stageEl?.classList.add('is-visible');
  }

  _getActiveElements() {
    return [
      this.headlineEl,
      this.salutationEl,
      this.bodyEl,
      this.specialEl,
      this.wishesEl,
      this.signatureEl,
      this.detailsEl
    ].filter((el) => el && !el.hidden);
  }

  play(onComplete) {
    this.timelines.clearAll();

    const data = this.personalisationManager.getData();
    const totalChars =
      (data.message?.length || 0) +
      (data.specialMessage?.length || 0) +
      (data.wishes?.length || 0);
    // Give receivers unhurried, comfortable reading time proportional to message length
    const readHold = Math.min(8.5, Math.max(4.6, totalChars * 0.022));

    const cam = { px: -4.2, py: 7.4, pz: 28.5, tx: 0.0, ty: 8.2, tz: 0.0, fov: 44 };
    const applyCam = () => {
      this.universe.setCameraDirect(
        { x: cam.px, y: cam.py, z: cam.pz },
        { x: cam.tx, y: cam.ty, z: cam.tz },
        cam.fov
      );
    };
    applyCam();

    const tl = this.timelines.createTimeline({
      onComplete: () => {
        if (onComplete) onComplete();
      }
    });

    // Slow serene breathing drift across the illuminated tree & frozen lake
    const totalDuration = 7.4 + readHold + 1.4;
    tl.to(
      cam,
      {
        px: 4.4,
        py: 8.6,
        pz: 26.2,
        tx: 0.0,
        ty: 8.5,
        tz: 0.0,
        fov: 42,
        duration: totalDuration,
        ease: 'sine.inOut',
        onUpdate: applyCam
      },
      0
    );

    // Progressive, graceful text reveals with thoughtful pauses
    let cursor = 0.7;
    if (this.headlineEl) {
      tl.to(this.headlineEl, { opacity: 1, y: 0, duration: 1.25, ease: 'power3.out' }, cursor);
      cursor += 1.35;
    }
    if (this.salutationEl) {
      tl.to(this.salutationEl, { opacity: 1, y: 0, duration: 1.0, ease: 'power2.out' }, cursor);
      cursor += 1.05;
    }
    if (this.bodyEl) {
      tl.to(this.bodyEl, { opacity: 1, y: 0, duration: 1.25, ease: 'power2.out' }, cursor);
      cursor += 1.55;
    }
    if (this.specialEl && !this.specialEl.hidden) {
      tl.to(this.specialEl, { opacity: 1, y: 0, duration: 1.2, ease: 'power2.out' }, cursor);
      cursor += 1.35;
    }
    if (this.wishesEl && !this.wishesEl.hidden) {
      tl.to(this.wishesEl, { opacity: 1, y: 0, duration: 1.05, ease: 'power2.out' }, cursor);
      cursor += 1.0;
    }
    if (this.signatureEl) {
      tl.to(this.signatureEl, { opacity: 1, y: 0, duration: 1.15, ease: 'power2.out' }, cursor);
      cursor += 0.7;
    }
    if (this.detailsEl && !this.detailsEl.hidden) {
      tl.to(this.detailsEl, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' }, cursor);
      cursor += 0.5;
    }

    // Hold patiently so receiver absorbs every word, then dissolve gently before North Pole Workshop
    const fadeOutAt = cursor + readHold;
    tl.to(
      this._getActiveElements(),
      {
        opacity: 0,
        y: -12,
        duration: 1.15,
        stagger: 0.05,
        ease: 'power2.in'
      },
      fadeOutAt
    );
  }

  pause() {
    this.timelines.pauseAll();
  }

  resume() {
    this.timelines.resumeAll();
  }

  exit() {
    this.timelines.clearAll();
    this.stageEl?.classList.remove('is-visible');
  }

  dispose() {
    this.timelines.dispose();
  }
}
