import './style.css';
import { getDeviceProfile, watchReducedMotion } from './utils/deviceDetection.js';
import { getQualitySettings } from './utils/performance.js';
import { createChristmasUniverse } from './scene/createScene.js';
import { ExperienceController } from './experience/ExperienceController.js';

/**
 * CHRISTMAS 2K26 — PREMIUM CINEMATIC EXPERIENCE
 * Clean modular entry point:
 *   - Detects device capability & WebGL support (with graceful fallback)
 *   - Instantiates the 3D Three.js Christmas Universe
 *   - Boots ExperienceController (Sender Creation Studio <-> Receiver 8-Scene Cinema Film)
 */
function bootstrap() {
  const profile = getDeviceProfile();
  const fallbackEl = document.getElementById('webgl-fallback');
  const canvasContainer = document.getElementById('canvas-container');

  if (!profile.webgl?.supported || !canvasContainer) {
    if (fallbackEl) fallbackEl.hidden = false;
    return;
  }

  const quality = getQualitySettings(profile);

  const universe = createChristmasUniverse({
    container: canvasContainer,
    quality,
    onContextLost: (lost) => {
      if (lost && fallbackEl) {
        fallbackEl.hidden = false;
      } else if (!lost && fallbackEl) {
        fallbackEl.hidden = true;
      }
    }
  });

  const controller = new ExperienceController({ universe });

  // Respect live OS reduced-motion preference changes
  const stopWatchingMotion = watchReducedMotion((reduced) => {
    universe.setReducedMotion(reduced);
  });

  // Prevent leaks when navigating away
  window.addEventListener('beforeunload', () => {
    stopWatchingMotion();
    controller.dispose();
    universe.dispose();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
