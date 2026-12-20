import * as THREE from 'three';
import { TimelineManager } from '../experience/TimelineManager.js';

/**
 * SCENE 4 — SANTA'S GRAND ARRIVAL (~15.5 seconds)
 * Environment deepens slightly -> distant Christmas bells ring -> Santa & 5 reindeer (with glowing Rudolph)
 * soar along a curved alpine trajectory tracked through 5 cinematic camera angles:
 *  1. Wide aerial establishing shot
 *  2. Dynamic side-following wingman shot
 *  3. Intimate close-up of Rudolph's glowing red nose
 *  4. Warm close-up of Santa waving cheerfully at the viewer
 *  5. Grand wide mountain exit into the northern lights
 * Musical Cue: 'santa' (Festive Sleigh Ride & Sleigh Bells)
 */
export class SantaArrivalScene {
  constructor({ universe, audioManager, transitionManager }) {
    this.id = 'santa';
    this.roman = 'IV';
    this.title = "Santa's Grand Arrival";
    this.audioTrack = 'santa';
    this.universe = universe;
    this.audioManager = audioManager;
    this.transitionManager = transitionManager;
    this.timelines = new TimelineManager();
  }

  enter() {
    this.universe.exitWorkshopStage();
    this.universe.presents.setCinemaGiftState({ visible: false });
    this.universe.skyWriting.clear();
    this.universe.setCinemaMode(true);

    // Slightly deeper dramatic twilight sky so Santa's golden lanterns & Rudolph's nose gleam!
    this.universe.setStageLighting({
      starsReveal: 1.0,
      skyReveal: 0.92,
      worldReveal: 0.92,
      snowReveal: 1.0,
      treeReveal: 1.0,
      lightsReveal: 0.85,
      starReveal: 0.95,
      auroraReveal: 0.95,
      treeGlow: 0.78,
      motesReveal: 0.85,
      explosion: 0.0,
      exposure: 0.88,
      keyLight: 0.72,
      moonLight: 1.12,
      auroraRim: 0.74
    });

    this.universe.santa.startCinemaFlight();
  }

  play(onComplete) {
    this.timelines.clearAll();

    // Multi-angle blended camera state!
    // angleWeights smoothly morph between the 5 cinematic perspectives with zero jarring cuts.
    const state = {
      flightProgress: 0.05,
      waveEmphasis: 0.0,
      angleA: 'wideAerial',
      angleB: 'wideAerial',
      blend: 0.0
    };

    const posA = new THREE.Vector3();
    const lookA = new THREE.Vector3();
    const posB = new THREE.Vector3();
    const lookB = new THREE.Vector3();
    const finalPos = new THREE.Vector3();
    const finalLook = new THREE.Vector3();

    const apply = () => {
      this.universe.santa.setCinemaFlightProgress(state.flightProgress);
      this.universe.santa.setWaveEmphasis(state.waveEmphasis);

      const fovA = this.universe.santa.getCinemaCameraPose(state.angleA, posA, lookA);
      const fovB = this.universe.santa.getCinemaCameraPose(state.angleB, posB, lookB);
      const b = THREE.MathUtils.smoothstep(state.blend, 0, 1);

      finalPos.lerpVectors(posA, posB, b);
      finalLook.lerpVectors(lookA, lookB, b);
      const fov = THREE.MathUtils.lerp(fovA, fovB, b);

      this.universe.setCameraDirect(finalPos, finalLook, fov);
    };
    apply();

    const tl = this.timelines.createTimeline({
      onUpdate: apply,
      onComplete: () => {
        if (onComplete) onComplete();
      }
    });

    // Distant bells ring as Santa appears over the snow-covered alpine ridge
    tl.call(
      () => {
        this.audioManager.playChristmasBells();
        this.universe.aurora.triggerSurge(0.85);
        this.transitionManager.showCaption({
          kicker: 'SCENE IV · ACROSS THE NORTHERN SKY',
          title: "Santa's Sleigh Arrives Over the Valley",
          subtitle: 'Guided by Rudolph and a ribbon of golden stardust.',
          position: 'bottom'
        });
      },
      [],
      0.35
    );

    // Continuous sweeping flight path across the entire 15.2s sequence
    tl.to(
      state,
      {
        flightProgress: 0.96,
        duration: 15.2,
        ease: 'sine.inOut'
      },
      0
    );

    // Angle 1 -> 2: Wide aerial establishing view morphs into thrilling side-following wingman shot
    tl.call(
      () => {
        state.angleA = 'wideAerial';
        state.angleB = 'sideFollow';
        state.blend = 0;
      },
      [],
      2.8
    );
    tl.to(state, { blend: 1, duration: 1.6, ease: 'power2.inOut' }, 2.85);

    // Angle 2 -> 3: Intimate close-up of Rudolph leading the reindeer team
    tl.call(
      () => {
        state.angleA = 'sideFollow';
        state.angleB = 'rudolphCloseup';
        state.blend = 0;
        this.transitionManager.hideCaption();
      },
      [],
      6.0
    );
    tl.to(state, { blend: 1, duration: 1.4, ease: 'power2.inOut' }, 6.05);

    // Angle 3 -> 4: Warm close-up of Santa waving cheerfully at the viewer!
    tl.call(
      () => {
        state.angleA = 'rudolphCloseup';
        state.angleB = 'santaWave';
        state.blend = 0;
        this.audioManager.playChristmasBells();
      },
      [],
      8.8
    );
    tl.to(state, { blend: 1, duration: 1.35, ease: 'power2.inOut' }, 8.85);
    tl.to(state, { waveEmphasis: 1.0, duration: 0.9, ease: 'power2.out' }, 9.2);

    // Angle 4 -> 5: Grand wide mountain exit as Santa soars into the northern lights
    tl.call(
      () => {
        state.angleA = 'santaWave';
        state.angleB = 'mountainExit';
        state.blend = 0;
        this.universe.shootingStars.trigger(true);
      },
      [],
      12.2
    );
    tl.to(state, { blend: 1, duration: 1.6, ease: 'power2.inOut' }, 12.25);
    tl.to(state, { waveEmphasis: 0.2, duration: 1.2 }, 13.0);
  }

  pause() {
    this.timelines.pauseAll();
  }

  resume() {
    this.timelines.resumeAll();
  }

  exit() {
    this.timelines.clearAll();
    this.universe.santa.stopCinemaFlight();
    this.transitionManager.hideCaption();
  }

  dispose() {
    this.timelines.dispose();
  }
}
