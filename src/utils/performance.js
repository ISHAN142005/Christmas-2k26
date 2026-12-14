/**
 * Adaptive performance profiles, FPS stabilizer, and visibility management.
 */

const QUALITY_PRESETS = {
  ultra: {
    name: 'ultra',
    maxDpr: 2,
    treeParticles: 20000,
    ribbonParticles: 3400,
    sparkleStars: 750,
    ornamentCount: 210,
    starCount: 5500,
    snowCounts: [900, 1400, 1800],
    ambientMotes: 420,
    burstParticles: 320,
    bloomEnabled: true,
    bloomResolutionScale: 0.75,
    bloomStrength: 0.42,
    bloomRadius: 0.42,
    bloomThreshold: 0.62,
    auroraLayers: 3
  },
  high: {
    name: 'high',
    maxDpr: 1.75,
    treeParticles: 15500,
    ribbonParticles: 2600,
    sparkleStars: 580,
    ornamentCount: 170,
    starCount: 4400,
    snowCounts: [700, 1100, 1400],
    ambientMotes: 320,
    burstParticles: 260,
    bloomEnabled: true,
    bloomResolutionScale: 0.65,
    bloomStrength: 0.4,
    bloomRadius: 0.4,
    bloomThreshold: 0.62,
    auroraLayers: 3
  },
  medium: {
    name: 'medium',
    maxDpr: 1.5,
    treeParticles: 10500,
    ribbonParticles: 1800,
    sparkleStars: 400,
    ornamentCount: 120,
    starCount: 3000,
    snowCounts: [450, 750, 950],
    ambientMotes: 210,
    burstParticles: 200,
    bloomEnabled: true,
    bloomResolutionScale: 0.5,
    bloomStrength: 0.36,
    bloomRadius: 0.38,
    bloomThreshold: 0.64,
    auroraLayers: 2
  },
  low: {
    name: 'low',
    maxDpr: 1.25,
    treeParticles: 6500,
    ribbonParticles: 1200,
    sparkleStars: 260,
    ornamentCount: 80,
    starCount: 2000,
    snowCounts: [280, 480, 620],
    ambientMotes: 140,
    burstParticles: 140,
    bloomEnabled: false,
    bloomResolutionScale: 0.4,
    bloomStrength: 0.5,
    bloomRadius: 0.45,
    bloomThreshold: 0.3,
    auroraLayers: 2
  }
};

export function getQualitySettings(device) {
  const base = QUALITY_PRESETS[device.tier] || QUALITY_PRESETS.high;
  return {
    ...base,
    pixelRatio: Math.min(device.dpr, base.maxDpr),
    reducedMotion: device.prefersReducedMotion
  };
}

/**
 * Lightweight frame-time monitor that gently scales pixel ratio down
 * if sustained frame times exceed 36ms (~28 FPS).
 */
export class PerformanceMonitor {
  constructor({ onDowngrade }) {
    this.onDowngrade = onDowngrade;
    this.samples = [];
    this.maxSamples = 90;
    this.downgradeCount = 0;
    this.maxDowngrades = 2;
    this.cooldown = 0;
  }

  record(deltaSeconds) {
    if (this.downgradeCount >= this.maxDowngrades) return;
    if (deltaSeconds <= 0 || deltaSeconds > 0.25) return;

    if (this.cooldown > 0) {
      this.cooldown -= deltaSeconds;
      return;
    }

    this.samples.push(deltaSeconds);
    if (this.samples.length < this.maxSamples) return;

    const avg = this.samples.reduce((sum, v) => sum + v, 0) / this.samples.length;
    this.samples.length = 0;

    if (avg > 0.038) {
      this.downgradeCount += 1;
      this.cooldown = 4.0;
      if (this.onDowngrade) {
        this.onDowngrade(this.downgradeCount);
      }
    }
  }
}

/**
 * Subscribes to tab visibility to pause/resume rendering cleanly.
 */
export function createVisibilityController(onVisibilityChange) {
  const handler = () => {
    onVisibilityChange(!document.hidden);
  };
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
}
