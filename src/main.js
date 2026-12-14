import './style.css';
import { getDeviceProfile, watchReducedMotion } from './utils/deviceDetection.js';
import { getQualitySettings } from './utils/performance.js';
import { ChristmasSoundscape } from './utils/audio.js';
import { createChristmasUniverse } from './scene/createScene.js';
import { initInterface } from './components/interface.js';
import { initControls } from './components/controls.js';
import { initGreetingFeature, decodeGreetingFromUrl } from './components/greeting.js';

/**
 * CHRISTMAS 2K26 — THE CHRISTMAS UNIVERSE
 * Application bootstrap & orchestration.
 */
function bootstrap() {
  const device = getDeviceProfile();
  const quality = getQualitySettings(device);
  const soundscape = new ChristmasSoundscape();

  const canvasContainer = document.getElementById('canvas-container');
  const fallbackEl = document.getElementById('webgl-fallback');
  const fallbackReason = document.getElementById('webgl-fallback-reason');

  let universe = null;
  let controlsApi = null;
  let greetingApi = null;
  let soundEnabled = false;

  // Check if visitor arrived via a personalized shared greeting link (?g=...)
  const incomingGreeting = decodeGreetingFromUrl(window.location.search);

  const ui = initInterface({
    device,
    onEnterUniverse: () => {
      if (universe) {
        universe.enterUniverse(false);
        universe.triggerTreeCelebration();
      }
      if (soundEnabled) {
        soundscape.playOpeningFlourish();
      }
      if (incomingGreeting && greetingApi) {
        window.setTimeout(() => {
          greetingApi.openReceivedGreeting(incomingGreeting);
        }, 650);
      }
    },
    onSkipIntro: () => {
      if (universe) {
        universe.enterUniverse(true);
      }
      if (incomingGreeting && greetingApi) {
        greetingApi.openReceivedGreeting(incomingGreeting);
      }
    },
    onSoundTap: () => {
      if (soundEnabled) soundscape.playUiTap();
    }
  });

  greetingApi = initGreetingFeature({
    onToast: (msg) => ui.showToast(msg),
    onCelebrate: () => {
      if (universe) {
        universe.triggerTreeCelebration();
        universe.triggerShootingStar();
      }
      if (soundEnabled) soundscape.playTreeBurst();
    },
    onSoundTap: () => {
      if (soundEnabled) soundscape.playUiTap();
    },
    onOpenChange: (open) => {
      if (open) ui.closeSharePopover();
    }
  });

  controlsApi = initControls({
    onToggleSound: async () => {
      soundEnabled = await soundscape.toggle();
      controlsApi.setSoundState(soundEnabled);
      ui.showToast(soundEnabled ? 'Winter soundscape enabled.' : 'Sound muted.');
    },
    onToggleExplore: () => {
      if (!universe) {
        ui.showToast('3D Explore mode requires WebGL.');
        return;
      }
      if (soundEnabled) soundscape.playUiTap();
      const next = !universe.isExploreMode();
      universe.setExploreMode(next);
      controlsApi.setExploreState(next);
      ui.hideInteractionHint();
      ui.showToast(
        next ? 'Explore Mode: Drag to orbit & scroll to zoom.' : 'Returned to cinematic view.'
      );
    },
    onParticleMagic: () => {
      if (!universe) {
        ui.showToast('Particle magic requires WebGL.');
        return;
      }
      ui.hideInteractionHint();
      if (soundEnabled) soundscape.playParticleMagic(true);
      controlsApi.setParticleMagicState(true);
      universe.triggerParticleMagic((phase) => {
        if (phase === 'reassembling' && soundEnabled) {
          soundscape.playParticleMagic(false);
        }
        if (phase === 'assembled') {
          controlsApi.setParticleMagicState(false);
        }
      });
    },
    onShootingStar: () => {
      if (!universe) {
        ui.showToast('Make a wish beneath the winter stars.');
        return;
      }
      ui.hideInteractionHint();
      universe.triggerShootingStar();
      if (soundEnabled) soundscape.playShootingStar();
    },
    onOpenMessage: () => {
      if (soundEnabled) soundscape.playUiTap();
      ui.hideInteractionHint();
      ui.openChristmasMessage();
    },
    onOpenGreeting: () => {
      if (soundEnabled) soundscape.playUiTap();
      ui.hideInteractionHint();
      greetingApi.openComposer();
    },
    onToggleShare: () => {
      if (soundEnabled) soundscape.playUiTap();
      const open = ui.toggleSharePopover();
      controlsApi.setShareState(open);
    }
  });

  // Sync share button active state when closed via outside click
  document.addEventListener('click', () => {
    controlsApi.setShareState(ui.isShareOpen());
  });

  // Initialize Three.js WebGL Universe or graceful fallback
  if (device.webgl.supported && canvasContainer) {
    try {
      universe = createChristmasUniverse({
        container: canvasContainer,
        quality,
        onTreeClick: () => {
          ui.showTreeClickWish();
          if (soundEnabled) soundscape.playTreeBurst();
        },
        onTreeHoverChange: (hovering) => {
          ui.setTreeCursorHover(hovering);
        },
        onIntroMilestone: (stage) => {
          ui.revealIntroStage(stage);
        },
        onContextLost: (lost) => {
          if (fallbackEl) {
            fallbackEl.hidden = !lost;
            if (lost && fallbackReason) {
              fallbackReason.textContent =
                'WebGL graphics context was temporarily interrupted. Restoring the Christmas Universe automatically...';
            }
          }
        }
      });

      // Kick off the cinematic opening particle assembly sequence immediately
      universe.playOpeningSequence();
    } catch (err) {
      console.error('WebGL initialization failed, activating fallback:', err);
      if (fallbackEl) fallbackEl.hidden = false;
    }
  } else {
    if (fallbackEl) fallbackEl.hidden = false;
  }

  // Pause audio gently when tab is hidden
  const handleVisibility = () => {
    soundscape.setPaused(document.hidden);
  };
  document.addEventListener('visibilitychange', handleVisibility);

  // React to live OS reduced-motion preference changes
  const stopReducedMotionWatch = watchReducedMotion((prefersReduced) => {
    if (universe) universe.setReducedMotion(prefersReduced);
  });

  // Keyboard accessibility: Escape closes active modals/popovers
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      if (ui.isMessageOpen()) ui.closeChristmasMessage();
      if (greetingApi.isOpen()) {
        greetingApi.closeComposer();
        greetingApi.closeReceivedGreeting();
      }
      if (ui.isShareOpen()) {
        ui.closeSharePopover();
        controlsApi.setShareState(false);
      }
    }
  };
  window.addEventListener('keydown', handleKeyDown);

  // Clean disposal of WebGL resources, audio, and event listeners
  window.addEventListener('beforeunload', () => {
    stopReducedMotionWatch();
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('keydown', handleKeyDown);
    if (universe) universe.dispose();
    soundscape.dispose();
    ui.dispose();
  });
}

bootstrap();
