import { TimelineManager } from '../experience/TimelineManager.js';

/**
 * SCENE 1 — THE MAGICAL INTRODUCTION (~7.5 seconds)
 * Dark winter atmosphere -> snowy peaks through fog -> distant village lights & aurora
 * -> smooth forward glide into the enchanted valley.
 * Musical Cue: 'intro' (Winter Midnight Ambience)
 */
export class IntroScene {
  constructor({ universe, audioManager, transitionManager, personalisationManager }) {
    this.id = 'intro';
    this.roman = 'I';
    this.title = 'The Magical Introduction';
    this.audioTrack = 'intro';
    this.universe = universe;
    this.audioManager = audioManager;
    this.transitionManager = transitionManager;
    this.personalisationManager = personalisationManager;
    this.timelines = new TimelineManager();
  }

  enter() {
    this.universe.setBackgroundAmbientMode(false);
    this.universe.exitWorkshopStage();
    this.universe.santa.stopCinemaFlight();
    this.universe.presents.setCinemaGiftState({ visible: false });
    this.universe.skyWriting.clear();
    this.universe.setCinemaMode(true);

    // Start in atmospheric twilight winter stillness
    this.universe.setStageLighting({
      starsReveal: 0.12,
      skyReveal: 0.08,
      worldReveal: 0.1,
      snowReveal: 0.25,
      treeReveal: 1.0,
      lightsReveal: 0.05,
      starReveal: 0.02,
      auroraReveal: 0.0,
      treeGlow: 0.08,
      motesReveal: 0.0,
      explosion: 0.0,
      exposure: 0.56,
      keyLight: 0.24,
      moonLight: 0.36,
      auroraRim: 0.25
    });
  }

  play(onComplete) {
    this.timelines.clearAll();
    const cam = { px: -7.5, py: 5.4, pz: 54.0, tx: 0.0, ty: 10.5, tz: -12.0, fov: 49 };
    const env = {
      starsReveal: 0.12,
      skyReveal: 0.08,
      worldReveal: 0.1,
      snowReveal: 0.25,
      lightsReveal: 0.05,
      starReveal: 0.02,
      auroraReveal: 0.0,
      treeGlow: 0.08,
      motesReveal: 0.0,
      exposure: 0.56,
      keyLight: 0.24,
      moonLight: 0.36,
      auroraRim: 0.25
    };

    const apply = () => {
      this.universe.setStageLighting(env);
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

    // Stars & distant snow peaks emerge through alpine fog
    tl.to(
      env,
      {
        starsReveal: 1.0,
        skyReveal: 0.85,
        worldReveal: 0.85,
        snowReveal: 1.0,
        moonLight: 1.05,
        exposure: 0.88,
        duration: 3.4,
        ease: 'power2.out'
      },
      0
    );

    // Camera smoothly glides forward through falling snowflakes toward the glowing valley
    tl.to(
      cam,
      {
        px: 3.2,
        py: 6.4,
        pz: 32.5,
        tx: 0.0,
        ty: 8.6,
        tz: 0.0,
        fov: 45,
        duration: 7.2,
        ease: 'sine.inOut'
      },
      0
    );

    // Aurora begins sweeping across the midnight sky & distant Christmas lights awaken
    tl.to(
      env,
      {
        auroraReveal: 0.92,
        worldReveal: 1.0,
        treeGlow: 0.42,
        lightsReveal: 0.22,
        motesReveal: 0.45,
        keyLight: 0.58,
        auroraRim: 0.65,
        exposure: 0.96,
        duration: 3.8,
        ease: 'power2.inOut'
      },
      2.6
    );

    tl.call(
      () => {
        this.universe.aurora.triggerSurge(0.55);
        this.universe.environment.triggerVillageGlow();
        this.universe.shootingStars.trigger(true);
        const data = this.personalisationManager.getData();
        this.transitionManager.showCaption({
          kicker: 'SCENE I · WINTER MIDNIGHT',
          title: data.isPersonalised
            ? `A Christmas Story Crafted for ${data.receiver}`
            : 'Step Into a World of Winter Wonder',
          subtitle: 'Beyond the quiet peaks, the lights of Christmas awaken.',
          position: 'bottom'
        });
      },
      [],
      1.6
    );

    tl.call(() => this.transitionManager.hideCaption(), [], 6.4);
  }

  pause() {
    this.timelines.pauseAll();
  }

  resume() {
    this.timelines.resumeAll();
  }

  exit() {
    this.timelines.clearAll();
    this.transitionManager.hideCaption();
  }

  dispose() {
    this.timelines.dispose();
  }
}
