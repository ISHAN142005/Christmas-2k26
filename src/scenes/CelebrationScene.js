import * as THREE from 'three';
import { TimelineManager } from '../experience/TimelineManager.js';

/**
 * SCENE 7 — THE CHRISTMAS CELEBRATION (~11.5 seconds)
 * Returns outdoors for a grand alpine sky celebration:
 * synchronized multi-wave fireworks, golden particle explosions, aurora surge,
 * shooting star shower, golden sky-writing, and "MAKE THIS CHRISTMAS UNFORGETTABLE."
 * Musical Cue: 'celebration' (Grand Christmas Overture)
 */
export class CelebrationScene {
  constructor({ universe, audioManager, transitionManager, personalisationManager }) {
    this.id = 'celebration';
    this.roman = 'VII';
    this.title = 'The Christmas Celebration';
    this.audioTrack = 'celebration';
    this.universe = universe;
    this.audioManager = audioManager;
    this.transitionManager = transitionManager;
    this.personalisationManager = personalisationManager;
    this.timelines = new TimelineManager();
  }

  enter() {
    this.universe.exitWorkshopStage();
    this.universe.santa.stopCinemaFlight();
    this.universe.presents.setCinemaGiftState({ visible: false });
    this.universe.setCinemaMode(true);

    this.universe.setStageLighting({
      starsReveal: 1.0,
      skyReveal: 1.0,
      worldReveal: 1.0,
      snowReveal: 1.0,
      treeReveal: 1.0,
      lightsReveal: 1.0,
      starReveal: 1.0,
      auroraReveal: 1.0,
      treeGlow: 1.0,
      motesReveal: 1.0,
      explosion: 0.0,
      exposure: 1.02,
      keyLight: 1.02,
      moonLight: 0.98,
      auroraRim: 0.82
    });
  }

  play(onComplete) {
    this.timelines.clearAll();

    // Grand panoramic framing capturing the glowing emerald tree, frozen lake, aurora, sky-writing & fireworks!
    const cam = { px: -6.5, py: 7.4, pz: 34.5, tx: 0.0, ty: 14.5, tz: -6.0, fov: 49 };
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
        if (onComplete) onComplete();
      }
    });

    // Sweeping panoramic hero pan across the illuminated alpine sky
    tl.to(
      cam,
      {
        px: 6.5,
        py: 9.2,
        pz: 32.0,
        tx: 0.0,
        ty: 15.2,
        tz: -8.0,
        fov: 48,
        duration: 11.2,
        ease: 'sine.inOut'
      },
      0
    );

    // Wave 1: Fireworks + Aurora Surge + Golden Sky-Writing!
    tl.call(
      () => {
        this.universe.fireworks.triggerShow();
        this.universe.aurora.triggerSurge(1.0);
        this.universe.shootingStars.triggerShower(5);
        this.universe.skyWriting.showMessage('MERRY CHRISTMAS', { holdSeconds: 5.2 });
        this.audioManager.playFireworkBurst();
      },
      [],
      0.4
    );

    // Editorial celebration statement
    tl.call(
      () => {
        this.universe.particles.triggerBurst(new THREE.Vector3(0, 15.6, 0), 'supernova');
        this.audioManager.playFireworkBurst();
        this.transitionManager.showCaption({
          kicker: 'SCENE VII · CELEBRATION',
          title: 'MAKE THIS CHRISTMAS UNFORGETTABLE.',
          subtitle: 'May the midnight sky overflow with starlight and joy.',
          position: 'bottom'
        });
      },
      [],
      2.2
    );

    // Wave 2: Grand synchronized aerial finale barrage
    tl.call(
      () => {
        this.universe.fireworks.triggerShow();
        this.universe.tree.triggerPulse(1.2);
        this.universe.shootingStars.trigger(true);
        this.audioManager.playFireworkBurst();
      },
      [],
      5.2
    );

    tl.call(
      () => {
        this.universe.particles.triggerBurst(new THREE.Vector3(-8, 14, -4), 'lanterns');
        this.universe.particles.triggerBurst(new THREE.Vector3(8, 14, -4), 'lanterns');
        this.audioManager.playMagicalSparkle();
      },
      [],
      7.8
    );

    tl.call(() => this.transitionManager.hideCaption(), [], 10.2);
  }

  pause() {
    this.timelines.pauseAll();
  }

  resume() {
    this.timelines.resumeAll();
  }

  exit() {
    this.timelines.clearAll();
    this.universe.skyWriting.clear();
    this.transitionManager.hideCaption();
  }

  dispose() {
    this.timelines.dispose();
  }
}
