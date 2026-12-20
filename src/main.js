import './style.css';
import { getDeviceProfile, watchReducedMotion } from './utils/deviceDetection.js';
import { getQualitySettings } from './utils/performance.js';
import { ChristmasSoundscape } from './utils/audio.js';
import { createChristmasUniverse } from './scene/createScene.js';
import { initInterface } from './components/interface.js';
import { initControls } from './components/controls.js';
import { initGreetingFeature, decodeGreetingFromUrl } from './components/greeting.js';
import { initDearSantaFeature, decodeLetterFromUrl } from './components/dearSanta.js';
import { initMemoryCardFeature, decodeMemoryFromUrl } from './components/memoryCard.js';
import { initChristmasCountdown } from './components/countdown.js';
import { initStoryMode } from './components/storyMode.js';

/**
 * CHRISTMAS 2K26 — ULTIMATE PRO MAX: THE MAGICAL CHRISTMAS UNIVERSE
 * Clean, modular application orchestrator.
 */
function bootstrap() {
  const device = getDeviceProfile();
  const quality = getQualitySettings(device);
  const soundscape = new ChristmasSoundscape();
  const countdown = initChristmasCountdown();

  const canvasContainer = document.getElementById('canvas-container');
  const fallbackEl = document.getElementById('webgl-fallback');
  const fallbackReason = document.getElementById('webgl-fallback-reason');

  // Lightweight modals (Sky Writing, Giant Celebration, Workshop Wish List)
  const skyModal = document.getElementById('skywriting-modal');
  const skyClose = document.getElementById('skywriting-close');
  const skyForm = document.getElementById('skywriting-form');
  const skyInput = document.getElementById('skywriting-input');
  const skyPresets = Array.from(document.querySelectorAll('.sky-preset-btn'));

  const giantCelebrationModal = document.getElementById('giant-celebration-modal');
  const giantCelebrationClose = document.getElementById('giant-celebration-close');

  const wishlistModal = document.getElementById('wishlist-modal');
  const wishlistClose = document.getElementById('wishlist-close');
  const wishlistAddBtn = document.getElementById('wishlist-add-btn');

  let universe = null;
  let controlsApi = null;
  let greetingApi = null;
  let dearSantaApi = null;
  let memoryApi = null;
  let storyApi = null;
  let soundEnabled = false;

  // Easter Egg Discovery Tracker (6 unique hidden wonders across the universe!)
  const discoveredWonders = new Set();
  const TOTAL_WONDERS = 6;

  function recordWonder(id, label) {
    if (!discoveredWonders.has(id)) {
      discoveredWonders.add(id);
      controlsApi?.setWondersProgress(discoveredWonders.size, TOTAL_WONDERS);
      ui.showToast(`Wonder Discovered (${discoveredWonders.size}/${TOTAL_WONDERS}): ${label}`);
    }
  }

  // Detect personalized incoming share links (?g=, ?letter=, ?memory=)
  const incomingGreeting = decodeGreetingFromUrl(window.location.search);
  const incomingLetter = decodeLetterFromUrl(window.location.search);
  const incomingMemory = decodeMemoryFromUrl(window.location.search);

  function openIncomingSharedExperience() {
    if (incomingGreeting && greetingApi) {
      greetingApi.openReceivedGreeting(incomingGreeting);
    } else if (incomingLetter && dearSantaApi) {
      dearSantaApi.open(incomingLetter);
    } else if (incomingMemory && memoryApi) {
      memoryApi.open(incomingMemory);
    }
  }

  function closeLightModals() {
    skyModal?.classList.remove('is-open');
    skyModal?.setAttribute('aria-hidden', 'true');
    giantCelebrationModal?.classList.remove('is-open');
    giantCelebrationModal?.setAttribute('aria-hidden', 'true');
    wishlistModal?.classList.remove('is-open');
    wishlistModal?.setAttribute('aria-hidden', 'true');
  }

  function openSkyWritingModal() {
    closeLightModals();
    skyModal?.classList.add('is-open');
    skyModal?.setAttribute('aria-hidden', 'false');
    window.setTimeout(() => skyInput?.focus(), 100);
  }

  function openWishListModal() {
    closeLightModals();
    wishlistModal?.classList.add('is-open');
    wishlistModal?.setAttribute('aria-hidden', 'false');
  }

  function returnToUniverseView() {
    if (!universe) return;
    if (universe.getSceneMode() === 'workshop') {
      universe.exitNorthPoleWorkshop();
      soundscape.setWorkshopAmbience(false);
    } else if (universe.getSceneMode() === 'flight') {
      universe.exitReindeerFlight();
      soundscape.stopSleighBells();
    }
    universe.hideGiantGiftAttraction();
    controlsApi.setActiveNav('universe');
    controlsApi.setContextMode('universe');
    controlsApi.setActiveShot('hero');
  }

  // Workshop station surprise narratives
  const GIFT_STATION_SURPRISES = [
    'A velvet box of brass sleigh bells tuned for Christmas Eve!',
    'Hand-painted wooden nutcrackers dusted in North Pole frost.',
    'A glowing starlight compass that always points toward home.'
  ];
  let giftStationIdx = 0;

  function handleWorkshopStation(station) {
    if (soundEnabled) {
      if (station === 'clock') soundscape.playVillageBell();
      else if (station === 'giftStation') soundscape.playGiftOpen();
      else soundscape.playTreeBurst();
    }

    if (station === 'giftStation') {
      const msg = GIFT_STATION_SURPRISES[giftStationIdx % GIFT_STATION_SURPRISES.length];
      giftStationIdx += 1;
      ui.showWishMessage(`Gift Station: ${msg}`, 4600);
    } else if (station === 'toyBench') {
      ui.showWishMessage(
        'Toy Workshop: The miniature steam train & golden clockwork gears spin to life!',
        4600
      );
    } else if (station === 'clock') {
      ui.showWishMessage(`Christmas Clock: ${countdown.getFormattedSummary()}`, 5000);
    } else if (station === 'wishList') {
      openWishListModal();
    } else if (station === 'santaChair') {
      ui.showWishMessage(
        'Santa’s Chair: "Ho Ho Ho! Sit by the fire — the finest gift of all is the joy you share."',
        5200
      );
    }
  }

  const ui = initInterface({
    device,
    onEnterUniverse: () => {
      countdown.show();
      if (universe) {
        universe.enterUniverse(false);
        universe.triggerTreeCelebration();
      }
      if (soundEnabled) soundscape.playOpeningFlourish();
      window.setTimeout(openIncomingSharedExperience, 650);
    },
    onSkipIntro: () => {
      countdown.show();
      if (universe) universe.enterUniverse(true);
      openIncomingSharedExperience();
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

  dearSantaApi = initDearSantaFeature({
    onToast: (msg) => ui.showToast(msg),
    onSealCelebration: () => {
      if (universe) {
        universe.triggerTreeCelebration();
        universe.triggerShootingStar();
      }
    },
    onSoundTap: () => {
      if (soundEnabled) soundscape.playUiTap();
    },
    onWaxSealSound: () => {
      if (soundEnabled) soundscape.playWaxSeal();
    },
    onOpenChange: (open) => {
      if (open) ui.closeSharePopover();
    }
  });

  memoryApi = initMemoryCardFeature({
    onToast: (msg) => ui.showToast(msg),
    onCelebrate: () => {
      if (universe) universe.triggerTreeCelebration();
      if (soundEnabled) soundscape.playTreeBurst();
    },
    onSoundTap: () => {
      if (soundEnabled) soundscape.playUiTap();
    },
    onOpenChange: (open) => {
      if (open) ui.closeSharePopover();
    }
  });

  storyApi = initStoryMode({
    onChapterAction: (action) => {
      if (!universe) return;
      if (action === 'chapter1') {
        returnToUniverseView();
        universe.setCameraShot('valley');
      } else if (action === 'chapter2') {
        universe.enterNorthPoleWorkshop();
        soundscape.setWorkshopAmbience(true);
        controlsApi.setContextMode('workshop');
      } else if (action === 'chapter3') {
        returnToUniverseView();
        universe.showGiantGiftAttraction();
      } else if (action === 'chapter4') {
        returnToUniverseView();
        universe.triggerSantaArrival({ dropPresent: false });
        if (soundEnabled) soundscape.startSleighBells(8500);
      } else if (action === 'chapter5') {
        universe.dropPresentNow();
        universe.showSkyMessage('MAKE A WISH');
        if (soundEnabled) soundscape.playStarSupernova();
      } else if (action === 'chapter6') {
        universe.setCameraShot('hero');
        universe.triggerFireworksShow();
        universe.triggerTreeCelebration();
      }
    },
    onExit: () => {
      returnToUniverseView();
    },
    onToggleSound: async () => {
      soundEnabled = await soundscape.toggle();
      controlsApi.setSoundState(soundEnabled);
      storyApi.setSoundLabel(soundEnabled);
    },
    onSoundTap: () => {
      if (soundEnabled) soundscape.playUiTap();
    }
  });

  controlsApi = initControls({
    onSelectUniverse: () => {
      if (soundEnabled) soundscape.playUiTap();
      returnToUniverseView();
    },
    onTriggerSantaArrival: () => {
      if (!universe) return;
      returnToUniverseView();
      controlsApi.setActiveNav('santa');
      universe.triggerSantaArrival({ dropPresent: true });
      if (soundEnabled) soundscape.startSleighBells(11500);
      ui.hideInteractionHint();
      ui.showWishMessage('Listen — sleigh bells echo across the mountains! Santa has arrived.', 5000);
    },
    onEnterNorthPole: () => {
      if (!universe) return;
      if (soundEnabled) {
        soundscape.playOpeningFlourish();
        soundscape.setWorkshopAmbience(true);
      }
      universe.enterNorthPoleWorkshop();
      controlsApi.setActiveNav('northpole');
      controlsApi.setContextMode('workshop');
      controlsApi.showOpenPresentCta(false);
      ui.hideInteractionHint();
      ui.showWishMessage(
        'Welcome to Santa’s North Pole Workshop — click any station to discover its magic.',
        5000
      );
    },
    onOpenDearSanta: () => {
      if (soundEnabled) soundscape.playUiTap();
      ui.hideInteractionHint();
      dearSantaApi.open();
    },
    onTakeFlight: () => {
      if (!universe) return;
      if (soundEnabled) soundscape.startSleighBells(24000);
      universe.enterReindeerFlight();
      controlsApi.setActiveNav('flight');
      controlsApi.setContextMode('flight');
      controlsApi.showOpenPresentCta(false);
      ui.hideInteractionHint();
      ui.showWishMessage('Take Flight with Santa — soaring over the alpine winter universe!', 4600);
    },
    onOpenGreeting: () => {
      if (soundEnabled) soundscape.playUiTap();
      ui.hideInteractionHint();
      greetingApi.openComposer();
    },
    onSelectShot: (shotName) => {
      if (!universe) return;
      if (soundEnabled) soundscape.playUiTap();
      universe.setCameraShot(shotName);
      controlsApi.setExploreState(false);
      controlsApi.setActiveShot(shotName);
      ui.hideInteractionHint();
    },
    onWorkshopStation: (station) => {
      universe?.workshop.triggerStationFeedback(station);
      handleWorkshopStation(station);
    },
    onExitWorkshop: () => {
      if (soundEnabled) soundscape.playUiTap();
      returnToUniverseView();
    },
    onExitFlight: () => {
      if (soundEnabled) soundscape.playUiTap();
      returnToUniverseView();
    },
    onOpenGiantGift: () => {
      if (soundEnabled) soundscape.playGiftOpen();
      universe?.openGiantGiftNow();
    },
    onExitGiantGift: () => {
      if (soundEnabled) soundscape.playUiTap();
      returnToUniverseView();
    },
    onOpenPresentCta: () => {
      if (soundEnabled) soundscape.playGiftOpen();
      controlsApi.showOpenPresentCta(false);
      universe?.openLandedPresent();
    },
    onMagicFireworks: () => {
      if (!universe) return;
      returnToUniverseView();
      universe.triggerFireworksShow();
      ui.showWishMessage('Light Up the Sky — a grand Christmas fireworks symphony!', 4600);
    },
    onMagicSkyWriting: () => {
      if (soundEnabled) soundscape.playUiTap();
      openSkyWritingModal();
    },
    onMagicExplosion: () => {
      if (!universe) return;
      returnToUniverseView();
      if (soundEnabled) soundscape.playParticleMagic(true);
      universe.triggerParticleMagic((phase) => {
        if (phase === 'expanding') {
          ui.showWishMessage('The Christmas Explosion — starlight takes flight into the cosmos.', 3800);
        }
        if (phase === 'reassembling' && soundEnabled) soundscape.playParticleMagic(false);
      });
    },
    onMagicGiantGift: () => {
      if (!universe) return;
      if (soundEnabled) soundscape.playOpeningFlourish();
      universe.showGiantGiftAttraction();
      controlsApi.setContextMode('giantGift');
      ui.showWishMessage('The Giant Christmas Gift awaits — click it to unwrap the grand surprise!', 4800);
    },
    onMagicStory: () => {
      if (soundEnabled) soundscape.playOpeningFlourish();
      storyApi.setSoundLabel(soundEnabled);
      storyApi.start();
    },
    onMagicMemory: () => {
      if (soundEnabled) soundscape.playUiTap();
      memoryApi.open();
    },
    onMagicShootingStar: () => {
      if (!universe) return;
      universe.triggerShootingStar();
      if (soundEnabled) soundscape.playShootingStar();
    },
    onMagicMessage: () => {
      if (soundEnabled) soundscape.playUiTap();
      ui.openChristmasMessage();
    },
    onToggleExplore: () => {
      if (!universe) return;
      returnToUniverseView();
      const next = !universe.isExploreMode();
      universe.setExploreMode(next);
      controlsApi.setExploreState(next);
      ui.showToast(
        next ? 'Explore Mode: Drag to orbit & scroll to zoom.' : 'Returned to cinematic camera.'
      );
    },
    onToggleSound: async () => {
      soundEnabled = await soundscape.toggle();
      controlsApi.setSoundState(soundEnabled);
      storyApi.setSoundLabel(soundEnabled);
      ui.showToast(soundEnabled ? 'Winter soundscape & SFX enabled.' : 'Sound muted.');
    },
    onVolumeChange: (val) => {
      soundscape.setVolume(val);
    },
    onToggleShare: () => {
      if (soundEnabled) soundscape.playUiTap();
      const open = ui.toggleSharePopover();
      controlsApi.setShareState(open);
    },
    onWondersClick: () => {
      if (soundEnabled) soundscape.playUiTap();
      ui.showWishMessage(
        `Hidden Wonders (${discoveredWonders.size}/${TOTAL_WONDERS}): Try clicking the Crown Star, Enchanted Ruby Ornament, Crystal Snow Globe, Hidden Forest Gift, Distant Village, and Santa's Sleigh!`,
        6200
      );
    }
  });

  // Sky Writing Modal interactions
  skyPresets.forEach((btn) => {
    btn.addEventListener('click', () => {
      const phrase = btn.dataset.sky;
      if (!phrase) return;
      closeLightModals();
      if (soundEnabled) soundscape.playStarSupernova();
      returnToUniverseView();
      universe?.showSkyMessage(phrase);
      ui.showWishMessage(`Starlight forms "${phrase}" across the midnight sky.`, 4600);
    });
  });

  skyForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (skyInput?.value || '').trim();
    if (!val) return;
    closeLightModals();
    if (soundEnabled) soundscape.playStarSupernova();
    returnToUniverseView();
    universe?.showSkyMessage(val);
    ui.showWishMessage(`Starlight forms "${val.toUpperCase()}" across the midnight sky.`, 4600);
  });

  skyClose?.addEventListener('click', closeLightModals);
  skyModal?.addEventListener('click', (e) => {
    if (e.target === skyModal) closeLightModals();
  });

  giantCelebrationClose?.addEventListener('click', () => {
    closeLightModals();
    returnToUniverseView();
  });

  wishlistClose?.addEventListener('click', closeLightModals);
  wishlistModal?.addEventListener('click', (e) => {
    if (e.target === wishlistModal) closeLightModals();
  });
  wishlistAddBtn?.addEventListener('click', () => {
    closeLightModals();
    dearSantaApi.open();
  });

  document.addEventListener('click', () => {
    controlsApi.setShareState(ui.isShareOpen());
  });

  // Initialize Three.js Magical Christmas Universe
  if (device.webgl.supported && canvasContainer) {
    try {
      universe = createChristmasUniverse({
        container: canvasContainer,
        quality,
        onTreeClick: () => {
          ui.showTreeClickWish();
          if (soundEnabled) soundscape.playTreeBurst();
        },
        onStarClick: ({ isHiddenMiracle }) => {
          recordWonder('crown-star', 'The Golden Crown Star');
          if (soundEnabled) soundscape.playStarSupernova();
          if (isHiddenMiracle) {
            ui.showWishMessage(
              'You awakened The Midnight Miracle — a shower of wishes & golden lanterns across the valley.',
              6000
            );
          } else {
            ui.showWishMessage(
              'The Crown Star answers — aurora light surges across the midnight sky.',
              4600
            );
          }
        },
        onVillageClick: () => {
          recordWonder('alpine-village', 'Distant Christmas Village Lanterns');
          if (soundEnabled) soundscape.playVillageBell();
          ui.showWishMessage(
            'A distant shooting star streaks overhead as warm lanterns rise from the alpine village.',
            4800
          );
        },
        onSantaClick: () => {
          recordWonder('santa-sleigh', 'Santa Claus & His Flying Sleigh');
          if (soundEnabled) soundscape.playStarSupernova();
          ui.showWishMessage(
            'Santa waves from his sleigh: "Merry Christmas 2K26! Keep believing in the magic!"',
            5400
          );
        },
        onSantaAutoArrival: () => {
          if (soundEnabled) soundscape.startSleighBells(10000);
          ui.showWishMessage('Look to the sky — Santa’s sleigh is soaring overhead!', 4800);
        },
        onPresentLanded: (variant) => {
          if (soundEnabled) soundscape.playTreeBurst();
          controlsApi.showOpenPresentCta(true);
          ui.showWishMessage(
            `${variant.title} landed in the snow! Click the glowing present to unwrap it.`,
            5600
          );
        },
        onPresentOpened: (variant) => {
          controlsApi.showOpenPresentCta(false);
          if (soundEnabled) soundscape.playGiftOpen();
          ui.showWishMessage(`${variant.title}: ${variant.message}`, 6200);
        },
        onGiantGiftReveal: () => {
          if (soundEnabled) soundscape.playStarSupernova();
          giantCelebrationModal?.classList.add('is-open');
          giantCelebrationModal?.setAttribute('aria-hidden', 'false');
        },
        onEnvelopeClick: () => {
          if (soundEnabled) soundscape.playUiTap();
          dearSantaApi.open();
        },
        onSnowGlobeClick: () => {
          recordWonder('snow-globe', 'The Enchanted Crystal Snow Globe');
          if (soundEnabled) soundscape.playOpeningFlourish();
          ui.showWishMessage(
            'Inside the crystal snow globe, a miniature winter evergreen shimmers under eternal snow.',
            5400
          );
        },
        onSpecialOrnamentClick: () => {
          recordWonder('ruby-ornament', 'The Enchanted Crimson-Gold Ornament');
          if (soundEnabled) soundscape.playStarSupernova();
          ui.showWishMessage(
            'The enchanted ruby ornament chimes — sending a golden wave of starlight up every bough!',
            5200
          );
        },
        onHiddenGiftClick: () => {
          recordWonder('hidden-gift', 'The Forest-Edge Keepsake Gift');
          if (soundEnabled) soundscape.playGiftOpen();
          ui.showWishMessage(
            'You discovered a hidden emerald keepsake nestled by the pines — golden lanterns rise for your wish!',
            5400
          );
        },
        onWorkshopStationClick: handleWorkshopStation,
        onFireworkBurstSound: () => {
          if (soundEnabled) soundscape.playFireworkBurst();
        },
        onHoverChange: (hoverType) => {
          ui.setSceneHover(hoverType);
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

      window.__CHRISTMAS_UNIVERSE__ = universe;
      universe.playOpeningSequence();
    } catch (err) {
      console.error('WebGL initialization failed, activating fallback:', err);
      if (fallbackEl) fallbackEl.hidden = false;
    }
  } else {
    if (fallbackEl) fallbackEl.hidden = false;
  }

  const handleVisibility = () => {
    soundscape.setPaused(document.hidden);
  };
  document.addEventListener('visibilitychange', handleVisibility);

  const stopReducedMotionWatch = watchReducedMotion((prefersReduced) => {
    if (universe) universe.setReducedMotion(prefersReduced);
  });

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeLightModals();
      controlsApi.closeMagicPopover();
      if (ui.isMessageOpen()) ui.closeChristmasMessage();
      if (greetingApi.isOpen()) {
        greetingApi.closeComposer();
        greetingApi.closeReceivedGreeting();
      }
      if (dearSantaApi.isOpen()) dearSantaApi.close();
      if (memoryApi.isOpen()) memoryApi.close();
      if (storyApi.isActive()) storyApi.stop();
      if (ui.isShareOpen()) {
        ui.closeSharePopover();
        controlsApi.setShareState(false);
      }
    }
  };
  window.addEventListener('keydown', handleKeyDown);

  window.addEventListener('beforeunload', () => {
    stopReducedMotionWatch();
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('keydown', handleKeyDown);
    countdown.dispose();
    if (universe) universe.dispose();
    soundscape.dispose();
    ui.dispose();
  });
}

bootstrap();
