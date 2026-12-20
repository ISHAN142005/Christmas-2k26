import gsap from 'gsap';
import { TimelineManager } from '../experience/TimelineManager.js';

/**
 * SCENE 8 — THE FINAL CHRISTMAS GOODBYE (~10 seconds, then rests serenely at finale)
 * Camera slowly pulls away across the frozen lake while snow continues falling around the distant tree.
 * Progressively reveals:
 *   "MAY YOUR WORLD ALWAYS SHINE WITH MAGIC."
 *   "MERRY CHRISTMAS, [RECEIVER NAME]!"
 *   "WITH LOVE, [SENDER NAME]"
 * Gently fades out the musical score and presents ONLY two options:
 *   1. WATCH AGAIN
 *   2. SHARE THIS EXPERIENCE
 * Musical Cue: 'finale' (Emotional Orchestral Finale -> gentle fade out)
 */
export class FinaleScene {
  constructor({ universe, audioManager, transitionManager, personalisationManager, onFinaleReady }) {
    this.id = 'finale';
    this.roman = 'VIII';
    this.title = 'The Final Goodbye';
    this.audioTrack = 'finale';
    this.universe = universe;
    this.audioManager = audioManager;
    this.transitionManager = transitionManager;
    this.personalisationManager = personalisationManager;
    this.onFinaleReady = onFinaleReady;
    this.timelines = new TimelineManager();

    this.stageEl = document.getElementById('finale-stage');
    this.line1El = document.getElementById('finale-line-1');
    this.line2El = document.getElementById('finale-line-2');
    this.line3El = document.getElementById('finale-line-3');
    this.actionsEl = document.getElementById('finale-actions');
  }

  enter() {
    this.universe.exitWorkshopStage();
    this.universe.santa.stopCinemaFlight();
    this.universe.presents.setCinemaGiftState({ visible: false });
    this.universe.skyWriting.clear();
    this.universe.setCinemaMode(true);

    this.universe.setStageLighting({
      starsReveal: 1.0,
      skyReveal: 1.0,
      worldReveal: 1.0,
      snowReveal: 1.0,
      treeReveal: 1.0,
      lightsReveal: 1.0,
      starReveal: 1.0,
      auroraReveal: 0.82,
      treeGlow: 0.96,
      motesReveal: 0.85,
      explosion: 0.0,
      exposure: 0.96,
      keyLight: 0.92,
      moonLight: 0.96,
      auroraRim: 0.56
    });

    const data = this.personalisationManager.getData();
    const receiverUpper = (data.receiver || 'Friend').toUpperCase();
    const senderUpper = (data.sender || 'Christmas 2K26').toUpperCase();

    if (this.line1El) {
      this.line1El.textContent = 'MAY YOUR WORLD ALWAYS SHINE WITH MAGIC.';
    }
    if (this.line2El) {
      this.line2El.textContent = `MERRY CHRISTMAS, ${receiverUpper}!`;
    }
    if (this.line3El) {
      this.line3El.textContent = `WITH LOVE, ${senderUpper}`;
    }

    const els = [this.line1El, this.line2El, this.line3El, this.actionsEl].filter(Boolean);
    gsap.set(els, { opacity: 0, y: 20 });
    this.stageEl?.classList.add('is-visible');
  }

  play(onComplete) {
    this.timelines.clearAll();

    // Slow, emotional pullback across the snowy valley & frozen lake leaving the tree gleaming in the distance
    const cam = { px: 0.0, py: 8.0, pz: 27.0, tx: 0.0, ty: 8.6, tz: 0.0, fov: 43 };
    const apply = () => {
      this.universe.setCameraDirect(
        { x: cam.px, y: cam.py, z: cam.pz },
        { x: cam.tx, y: cam.ty, z: cam.tz },
        cam.fov
      );
    };
    apply();

    const tl = this.timelines.createTimeline({
      onUpdate: apply,
      onComplete: () => {
        if (this.onFinaleReady) this.onFinaleReady();
        if (onComplete) onComplete();
      }
    });

    tl.to(
      cam,
      {
        px: -2.2,
        py: 10.4,
        pz: 44.5,
        tx: 0.0,
        ty: 8.4,
        tz: 0.0,
        fov: 46,
        duration: 11.5,
        ease: 'power1.inOut'
      },
      0
    );

    if (this.line1El) {
      tl.to(this.line1El, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out' }, 1.1);
    }
    if (this.line2El) {
      tl.to(this.line2El, { opacity: 1, y: 0, duration: 1.5, ease: 'power3.out' }, 3.1);
    }
    if (this.line3El) {
      tl.to(this.line3El, { opacity: 1, y: 0, duration: 1.35, ease: 'power2.out' }, 5.1);
    }

    // Gently fade the orchestral score into peaceful winter silence
    tl.call(
      () => {
        this.audioManager.fadeOutFinale(4.8);
      },
      [],
      6.4
    );

    // Present ONLY the two finale choices: WATCH AGAIN & SHARE THIS EXPERIENCE
    if (this.actionsEl) {
      tl.to(this.actionsEl, { opacity: 1, y: 0, duration: 1.1, ease: 'power2.out' }, 7.0);
    }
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
