import { TimelineManager } from '../experience/TimelineManager.js';

/**
 * SCENE 6 — THE NORTH POLE WORKSHOP (~12.5 seconds)
 * Automatic cinematic tour inside Santa's cozy timber workshop — ZERO feature buttons.
 * Smoothly dollies from the warm stone fireplace & Santa's velvet armchair,
 * past frost-rimmed snowy windows & live ticking grandfather clock,
 * closely across the animated miniature steam train & spinning brass toy gears,
 * and finishes framing the indoor Christmas tree & gift-wrapping station.
 * Musical Cue: 'workshop' (North Pole Workshop & Hearth + crackling fire & clock ticks)
 */
export class NorthPoleScene {
  constructor({ universe, audioManager, transitionManager }) {
    this.id = 'workshop';
    this.roman = 'VI';
    this.title = 'The North Pole Workshop';
    this.audioTrack = 'workshop';
    this.universe = universe;
    this.audioManager = audioManager;
    this.transitionManager = transitionManager;
    this.timelines = new TimelineManager();
  }

  enter() {
    this.universe.enterWorkshopStage();
    this.universe.renderer.toneMappingExposure = 1.02;
  }

  play(onComplete) {
    this.timelines.clearAll();

    // Start wide at cabin threshold looking toward the crackling stone hearth & glowing snowy windows
    const cam = { px: -2.4, py: 3.4, pz: 8.4, tx: -0.6, ty: 2.1, tz: -4.2, fov: 46 };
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

    tl.call(
      () => {
        this.transitionManager.showCaption({
          kicker: 'SCENE VI · INSIDE THE NORTH POLE',
          title: "Santa's Enchanted Workshop",
          subtitle: 'Where crackling hearthlight, brass clockwork, and holiday wishes come to life.',
          position: 'bottom'
        });
      },
      [],
      0.9
    );

    // 1. Warm glide across the hearth, Santa's velvet armchair & gift-wrapping station (0s -> 4.2s)
    tl.to(
      cam,
      {
        px: -3.2,
        py: 2.75,
        pz: 3.6,
        tx: -1.4,
        ty: 1.75,
        tz: -3.8,
        fov: 43,
        duration: 4.1,
        ease: 'sine.inOut'
      },
      0
    );
    tl.call(() => this.universe.workshop.triggerStationFeedback('santaChair'), [], 1.8);

    // 2. Sweeping dolly toward the ticking grandfather clock, wish lectern & snowy windows (4.1s -> 8.2s)
    tl.to(
      cam,
      {
        px: 1.4,
        py: 2.85,
        pz: 3.8,
        tx: 3.2,
        ty: 2.05,
        tz: -2.6,
        fov: 42,
        duration: 4.0,
        ease: 'sine.inOut'
      },
      4.1
    );
    tl.call(
      () => {
        this.universe.workshop.triggerStationFeedback('toyBench');
        this.audioManager.playMagicalSparkle();
        this.transitionManager.hideCaption();
      },
      [],
      6.4
    );

    // 3. Intimate pass over the animated miniature steam train, spinning brass gears & workshop tree (8.1s -> 12.4s)
    tl.to(
      cam,
      {
        px: 2.2,
        py: 3.15,
        pz: 5.4,
        tx: 4.8,
        ty: 2.3,
        tz: -2.6,
        fov: 45,
        duration: 4.3,
        ease: 'power2.inOut'
      },
      8.1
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
    this.universe.exitWorkshopStage();
    this.transitionManager.hideCaption();
  }

  dispose() {
    this.timelines.dispose();
  }
}
