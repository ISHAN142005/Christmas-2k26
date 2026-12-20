import * as THREE from 'three';
import { TimelineManager } from '../experience/TimelineManager.js';

/**
 * SCENE 2 — THE GRAND CHRISTMAS TREE REVEAL (~13 seconds)
 * Smooth approach -> bottom-to-top fairy-light illumination -> 140° sweeping orbit
 * -> intense Crown Star ignition -> cinematic golden particle explosion & graceful reassembly!
 * Musical Cue: 'tree' (Orchestral Tree Reveal)
 */
export class ChristmasTreeScene {
  constructor({ universe, audioManager, transitionManager }) {
    this.id = 'tree';
    this.roman = 'II';
    this.title = 'The Grand Christmas Tree';
    this.audioTrack = 'tree';
    this.universe = universe;
    this.audioManager = audioManager;
    this.transitionManager = transitionManager;
    this.timelines = new TimelineManager();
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
      lightsReveal: 0.16,
      starReveal: 0.08,
      auroraReveal: 0.92,
      treeGlow: 0.42,
      motesReveal: 0.55,
      explosion: 0.0,
      exposure: 0.94,
      keyLight: 0.65,
      moonLight: 0.96,
      auroraRim: 0.62
    });
  }

  play(onComplete) {
    this.timelines.clearAll();

    // Orbit polar proxy for silky sweeping cinema arc around the sculpted 3D tree
    const orbit = {
      angle: 0.18,
      radius: 29.0,
      height: 6.2,
      lookY: 7.4,
      fov: 44
    };
    const env = {
      lightsReveal: 0.16,
      starReveal: 0.08,
      treeGlow: 0.42,
      motesReveal: 0.55,
      explosion: 0.0,
      keyLight: 0.65,
      exposure: 0.94
    };

    const apply = () => {
      this.universe.setStageLighting(env);
      this.universe.setCameraDirect(
        {
          x: Math.sin(orbit.angle) * orbit.radius,
          y: orbit.height,
          z: Math.cos(orbit.angle) * orbit.radius
        },
        { x: 0, y: orbit.lookY, z: 0 },
        orbit.fov
      );
    };
    apply();

    const tl = this.timelines.createTimeline({
      onUpdate: apply,
      onComplete: () => {
        if (onComplete) onComplete();
      }
    });

    // 1. Gradual bottom-to-top tree illumination while approaching smoothly (0s -> 4.2s)
    tl.to(
      orbit,
      {
        angle: 0.72,
        radius: 22.8,
        height: 7.4,
        lookY: 8.1,
        fov: 41,
        duration: 4.5,
        ease: 'power2.inOut'
      },
      0
    );
    tl.to(
      env,
      {
        lightsReveal: 1.0,
        treeGlow: 1.0,
        motesReveal: 1.0,
        keyLight: 1.06,
        exposure: 1.02,
        duration: 3.8,
        ease: 'power2.inOut'
      },
      0.2
    );

    tl.call(
      () => {
        this.universe.tree.triggerPulse(1.0);
        this.transitionManager.showCaption({
          kicker: 'SCENE II · THE GRAND TREE',
          title: 'A Thousand Golden Lights Awaken',
          subtitle: 'Sculpted emerald boughs woven with starlight and falling snow.',
          position: 'bottom'
        });
      },
      [],
      1.2
    );

    // 2. Majestic orbit & upward tilt to Crown Star climax (4.5s -> 7.6s)
    tl.to(
      orbit,
      {
        angle: -0.46,
        radius: 24.5,
        height: 10.6,
        lookY: 9.8,
        fov: 42,
        duration: 3.6,
        ease: 'sine.inOut'
      },
      4.5
    );
    tl.to(
      env,
      {
        starReveal: 1.0,
        exposure: 1.12,
        keyLight: 1.18,
        duration: 2.2,
        ease: 'power3.out'
      },
      4.4
    );

    // 3. Crown Star supernova + Cinematic Golden Particle Explosion! (7.2s -> 12.8s)
    tl.call(
      () => {
        this.universe.tree.triggerStarSupernova();
        this.universe.aurora.triggerSurge(0.95);
        this.universe.particles.triggerBurst(new THREE.Vector3(0, 15.8, 0), 'supernova');
        this.universe.shootingStars.trigger(true);
        this.audioManager.playMagicalSparkle();
        this.transitionManager.hideCaption();
      },
      [],
      7.1
    );

    // Expand golden particles outward into cosmic halo
    tl.to(
      env,
      {
        explosion: 0.88,
        exposure: 1.08,
        duration: 2.2,
        ease: 'power2.inOut'
      },
      7.4
    );
    tl.to(
      orbit,
      {
        angle: -0.05,
        radius: 27.0,
        height: 8.2,
        lookY: 8.2,
        fov: 44,
        duration: 5.2,
        ease: 'sine.inOut'
      },
      8.0
    );

    // Gracefully reassemble back into the gleaming emerald Christmas tree
    tl.to(
      env,
      {
        explosion: 0.0,
        exposure: 1.0,
        keyLight: 1.0,
        duration: 2.6,
        ease: 'power3.inOut'
      },
      10.2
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
    this.universe.setStageLighting({ explosion: 0.0, exposure: 1.0 });
    this.transitionManager.hideCaption();
  }

  dispose() {
    this.timelines.dispose();
  }
}
