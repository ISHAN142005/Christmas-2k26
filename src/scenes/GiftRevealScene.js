import * as THREE from 'three';
import { TimelineManager } from '../experience/TimelineManager.js';

/**
 * SCENE 3 — THE MAGICAL GIFT REVEAL (~10 seconds)
 * Camera pulls back from the tree -> floating crimson & gold luxury present approaches & rotates
 * -> dramatic pause -> opens AUTOMATICALLY with golden volumetric light & rising particles
 * -> displays "EVERY CHRISTMAS HAS A LITTLE MAGIC..."
 * Musical Cue: 'gift' (Magical Celesta Chimes)
 */
export class GiftRevealScene {
  constructor({ universe, audioManager, transitionManager }) {
    this.id = 'gift';
    this.roman = 'III';
    this.title = 'The Magical Gift Reveal';
    this.audioTrack = 'gift';
    this.universe = universe;
    this.audioManager = audioManager;
    this.transitionManager = transitionManager;
    this.timelines = new TimelineManager();
  }

  enter() {
    this.universe.exitWorkshopStage();
    this.universe.santa.stopCinemaFlight();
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
      auroraReveal: 0.9,
      treeGlow: 0.95,
      motesReveal: 0.95,
      explosion: 0.0,
      exposure: 0.98,
      keyLight: 1.02,
      moonLight: 0.95,
      auroraRim: 0.56
    });
  }

  play(onComplete) {
    this.timelines.clearAll();

    const cam = { px: 0.0, py: 8.8, pz: 29.0, tx: 0.0, ty: 7.6, tz: 9.0, fov: 44 };
    const gift = {
      scale: 0.05,
      x: 0.0,
      y: 7.2,
      z: 9.6,
      rotY: -0.9,
      bowLift: 0.0,
      lidAngle: 0.0,
      glowOpacity: 0.0,
      lightIntensity: 2.2
    };

    const apply = () => {
      this.universe.presents.setCinemaGiftState({
        visible: true,
        ...gift
      });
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

    // 1. Gift materializes gracefully and floats forward toward the camera while turning (0s -> 3.6s)
    tl.to(
      gift,
      {
        scale: 1.48,
        y: 6.1,
        z: 13.4,
        rotY: 0.42,
        lightIntensity: 4.5,
        duration: 3.5,
        ease: 'power2.out'
      },
      0
    );
    tl.to(
      cam,
      {
        px: 1.3,
        py: 8.2,
        pz: 25.4,
        tx: 0.0,
        ty: 7.5,
        tz: 13.2,
        fov: 42,
        duration: 3.8,
        ease: 'sine.inOut'
      },
      0
    );

    // 2. Dramatic suspense pause with gentle float & rotation (3.5s -> 4.6s)
    tl.to(
      gift,
      {
        y: 6.35,
        rotY: 0.62,
        duration: 1.1,
        ease: 'sine.inOut'
      },
      3.5
    );

    // 3. AUTOMATIC GIFT OPENING: bow lifts -> lid swings open -> golden light & particle eruption! (4.6s -> 6.8s)
    tl.call(
      () => {
        this.audioManager.playGiftRevealChime();
      },
      [],
      4.55
    );
    tl.to(
      gift,
      {
        bowLift: 0.62,
        duration: 0.65,
        ease: 'back.out(1.6)'
      },
      4.6
    );
    tl.to(
      gift,
      {
        lidAngle: -1.96,
        glowOpacity: 0.88,
        lightIntensity: 18.0,
        duration: 1.05,
        ease: 'power3.out'
      },
      5.05
    );

    tl.call(
      () => {
        this.universe.particles.triggerBurst(new THREE.Vector3(0, 7.2, 13.4), 'supernova');
        this.universe.particles.triggerBurst(new THREE.Vector3(0, 8.6, 13.4), 'lanterns');
        this.universe.aurora.triggerSurge(0.8);
        this.transitionManager.showCaption({
          kicker: 'SCENE III · THE GIFT',
          title: 'EVERY CHRISTMAS HAS A LITTLE MAGIC...',
          subtitle: 'Wrapped in golden starlight and meant especially for you.',
          position: 'bottom'
        });
      },
      [],
      5.45
    );

    // 4. Slow poetic pull-up as golden beam & sparkles ascend into the night sky (5.5s -> 9.8s)
    tl.to(
      cam,
      {
        px: -1.4,
        py: 9.0,
        pz: 27.2,
        tx: 0.0,
        ty: 8.3,
        tz: 13.0,
        fov: 44,
        duration: 4.3,
        ease: 'sine.inOut'
      },
      5.4
    );
    tl.to(
      gift,
      {
        rotY: 1.05,
        glowOpacity: 0.55,
        duration: 4.0,
        ease: 'sine.inOut'
      },
      6.0
    );

    tl.call(() => this.transitionManager.hideCaption(), [], 9.2);
  }

  pause() {
    this.timelines.pauseAll();
  }

  resume() {
    this.timelines.resumeAll();
  }

  exit() {
    this.timelines.clearAll();
    this.universe.presents.setCinemaGiftState({ visible: false });
    this.transitionManager.hideCaption();
  }

  dispose() {
    this.timelines.dispose();
  }
}
