/**
 * Adaptive performance profiles, FPS stabilizer, and visibility management.
 * Tuned for luxury visual fidelity on desktop and crisp smooth performance on mobile.
 */

const QUALITY_PRESETS = {
  ultra: {
    name: 'ultra',
    maxDpr: 2,
    boughCount: 760,
    ornamentCount: 340,
    crystalCount: 120,
    fairyLightCount: 2800,
    ribbonSparkles: 1600,
    explosionParticles: 16000,
    forestCount: 520,
    villageHouses: 22,
    starCount: 6000,
    snowCounts: [480, 1200, 1700, 1600],
    ambientMotes: 380,
    burstParticles: 340,
    terrainSegments: 140,
    bloomEnabled: true,
    bloomResolutionScale: 0.75,
    bloomStrength: 0.28,
    bloomRadius: 0.32,
    bloomThreshold: 0.82,
    auroraLayers: 4
  },
  high: {
    name: 'high',
    maxDpr: 1.75,
    boughCount: 620,
    ornamentCount: 280,
    crystalCount: 96,
    fairyLightCount: 2200,
    ribbonSparkles: 1200,
    explosionParticles: 12500,
    forestCount: 400,
    villageHouses: 18,
    starCount: 4600,
    snowCounts: [360, 950, 1300, 1200],
    ambientMotes: 300,
    burstParticles: 280,
    terrainSegments: 112,
    bloomEnabled: true,
    bloomResolutionScale: 0.65,
    bloomStrength: 0.26,
    bloomRadius: 0.3,
    bloomThreshold: 0.84,
    auroraLayers: 3
  },
  medium: {
    name: 'medium',
    maxDpr: 1.5,
    boughCount: 440,
    ornamentCount: 190,
    crystalCount: 68,
    fairyLightCount: 1500,
    ribbonSparkles: 850,
    explosionParticles: 8200,
    forestCount: 260,
    villageHouses: 14,
    starCount: 3200,
    snowCounts: [220, 620, 880, 820],
    ambientMotes: 200,
    burstParticles: 210,
    terrainSegments: 88,
    bloomEnabled: true,
    bloomResolutionScale: 0.5,
    bloomStrength: 0.24,
    bloomRadius: 0.28,
    bloomThreshold: 0.85,
    auroraLayers: 3
  },
  low: {
    name: 'low',
    maxDpr: 1.25,
    boughCount: 310,
    ornamentCount: 130,
    crystalCount: 44,
    fairyLightCount: 950,
    ribbonSparkles: 550,
    explosionParticles: 5200,
    forestCount: 170,
    villageHouses: 10,
    starCount: 2200,
    snowCounts: [140, 380, 560, 520],
    ambientMotes: 140,
    burstParticles: 150,
    terrainSegments: 64,
    bloomEnabled: false,
    bloomResolutionScale: 0.4,
    bloomStrength: 0.25,
    bloomRadius: 0.3,
    bloomThreshold: 0.78,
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
 * if sustained frame times exceed 40ms (~25 FPS).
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

    if (avg > 0.042) {
      this.downgradeCount += 1;
      this.cooldown = 4.5;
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
