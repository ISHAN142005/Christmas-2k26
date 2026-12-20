import {
  createIcons,
  Volume2,
  VolumeX,
  Compass,
  Sparkles,
  Star,
  Mail,
  Gift,
  Share2,
  X,
  Copy,
  MessageCircle,
  Send,
  ChevronRight,
  Check,
  Home,
  Wind,
  Wand2,
  Flame,
  Type,
  Package,
  BookOpen,
  Heart,
  ScrollText,
  Orbit,
  Download
} from 'lucide';

/**
 * 7-Pillar Luxury Navigation, Christmas Magic Popover, Camera & Context Bars,
 * Audio Volume Control & Lucide Icon Hydration.
 */
export function initControls({
  onSelectUniverse,
  onTriggerSantaArrival,
  onEnterNorthPole,
  onOpenDearSanta,
  onTakeFlight,
  onOpenGreeting,
  onSelectShot,
  onWorkshopStation,
  onExitWorkshop,
  onExitFlight,
  onOpenGiantGift,
  onExitGiantGift,
  onOpenPresentCta,
  onMagicFireworks,
  onMagicSkyWriting,
  onMagicExplosion,
  onMagicGiantGift,
  onMagicStory,
  onMagicMemory,
  onMagicShootingStar,
  onMagicMessage,
  onToggleExplore,
  onToggleSound,
  onVolumeChange,
  onToggleShare,
  onWondersClick
}) {
  createIcons({
    icons: {
      Volume2,
      VolumeX,
      Compass,
      Sparkles,
      Star,
      Mail,
      Gift,
      Share2,
      X,
      Copy,
      MessageCircle,
      Send,
      ChevronRight,
      Check,
      Home,
      Wind,
      Wand2,
      Flame,
      Type,
      Package,
      BookOpen,
      Heart,
      ScrollText,
      Orbit,
      Download
    }
  });

  const navUniverse = document.getElementById('nav-universe');
  const navSanta = document.getElementById('nav-santa');
  const navNorthPole = document.getElementById('nav-northpole');
  const navDearSanta = document.getElementById('nav-dearsanta');
  const navFlight = document.getElementById('nav-flight');
  const navMagic = document.getElementById('nav-magic');
  const navGreeting = document.getElementById('nav-greeting');
  const magicPopover = document.getElementById('magic-popover');

  const btnSound = document.getElementById('ctrl-sound');
  const volumeSlider = document.getElementById('volume-slider');
  const soundIconOn = document.getElementById('sound-icon-on');
  const soundIconOff = document.getElementById('sound-icon-off');
  const soundLabel = document.getElementById('sound-label');
  const btnShare = document.getElementById('ctrl-share');
  const wondersBadge = document.getElementById('wonders-badge');
  const wondersCount = document.getElementById('wonders-count');
  const exploreBadge = document.getElementById('explore-badge');

  const cameraBar = document.getElementById('camera-bar');
  const workshopBar = document.getElementById('workshop-bar');
  const flightBar = document.getElementById('flight-bar');
  const giantGiftBar = document.getElementById('giant-gift-bar');
  const openPresentCta = document.getElementById('open-present-cta');

  const camPills = Array.from(document.querySelectorAll('#camera-bar .cam-pill'));
  const stationPills = Array.from(document.querySelectorAll('#workshop-bar [data-station]'));

  function closeMagicPopover() {
    magicPopover?.classList.remove('is-open');
    magicPopover?.setAttribute('aria-hidden', 'true');
    navMagic?.setAttribute('aria-expanded', 'false');
    navMagic?.classList.remove('is-open-menu');
  }

  function toggleMagicPopover() {
    const willOpen = !magicPopover?.classList.contains('is-open');
    if (willOpen) {
      magicPopover?.classList.add('is-open');
      magicPopover?.setAttribute('aria-hidden', 'false');
      navMagic?.setAttribute('aria-expanded', 'true');
      navMagic?.classList.add('is-open-menu');
    } else {
      closeMagicPopover();
    }
    return willOpen;
  }

  navUniverse?.addEventListener('click', () => {
    closeMagicPopover();
    if (onSelectUniverse) onSelectUniverse();
  });
  navSanta?.addEventListener('click', () => {
    closeMagicPopover();
    if (onTriggerSantaArrival) onTriggerSantaArrival();
  });
  navNorthPole?.addEventListener('click', () => {
    closeMagicPopover();
    if (onEnterNorthPole) onEnterNorthPole();
  });
  navDearSanta?.addEventListener('click', () => {
    closeMagicPopover();
    if (onOpenDearSanta) onOpenDearSanta();
  });
  navFlight?.addEventListener('click', () => {
    closeMagicPopover();
    if (onTakeFlight) onTakeFlight();
  });
  navMagic?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMagicPopover();
  });
  navGreeting?.addEventListener('click', () => {
    closeMagicPopover();
    if (onOpenGreeting) onOpenGreeting();
  });

  // Magic Popover Items
  const bindMagic = (id, fn) => {
    document.getElementById(id)?.addEventListener('click', () => {
      closeMagicPopover();
      if (fn) fn();
    });
  };
  bindMagic('magic-fireworks', onMagicFireworks);
  bindMagic('magic-skywriting', onMagicSkyWriting);
  bindMagic('magic-explosion', onMagicExplosion);
  bindMagic('magic-giantgift', onMagicGiantGift);
  bindMagic('magic-story', onMagicStory);
  bindMagic('magic-memory', onMagicMemory);
  bindMagic('magic-star', onMagicShootingStar);
  bindMagic('magic-message', onMagicMessage);
  bindMagic('magic-explore', onToggleExplore);

  // Close Magic Popover on outside click
  document.addEventListener('click', (e) => {
    if (!magicPopover?.classList.contains('is-open')) return;
    if (!magicPopover.contains(e.target) && !navMagic?.contains(e.target)) {
      closeMagicPopover();
    }
  });

  // Contextual bar bindings
  camPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      if (pill.dataset.shot && onSelectShot) onSelectShot(pill.dataset.shot);
    });
  });

  stationPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      if (pill.dataset.station && onWorkshopStation) onWorkshopStation(pill.dataset.station);
    });
  });

  document.getElementById('workshop-exit-btn')?.addEventListener('click', () => onExitWorkshop && onExitWorkshop());
  document.getElementById('flight-exit-btn')?.addEventListener('click', () => onExitFlight && onExitFlight());
  document.getElementById('giant-gift-open-btn')?.addEventListener('click', () => onOpenGiantGift && onOpenGiantGift());
  document.getElementById('giant-gift-exit-btn')?.addEventListener('click', () => onExitGiantGift && onExitGiantGift());
  openPresentCta?.addEventListener('click', () => onOpenPresentCta && onOpenPresentCta());

  btnSound?.addEventListener('click', () => onToggleSound && onToggleSound());
  volumeSlider?.addEventListener('input', (e) => onVolumeChange && onVolumeChange(Number(e.target.value)));
  btnShare?.addEventListener('click', () => onToggleShare && onToggleShare());
  wondersBadge?.addEventListener('click', () => onWondersClick && onWondersClick());

  const primaryNavButtons = {
    universe: navUniverse,
    santa: navSanta,
    northpole: navNorthPole,
    flight: navFlight
  };

  return {
    closeMagicPopover,
    setActiveNav(key) {
      Object.entries(primaryNavButtons).forEach(([k, btn]) => {
        btn?.classList.toggle('is-active', k === key);
      });
    },
    setContextMode(mode) {
      // mode: 'universe' | 'workshop' | 'flight' | 'giantGift'
      if (cameraBar) cameraBar.hidden = mode !== 'universe';
      if (workshopBar) workshopBar.hidden = mode !== 'workshop';
      if (flightBar) flightBar.hidden = mode !== 'flight';
      if (giantGiftBar) giantGiftBar.hidden = mode !== 'giantGift';
    },
    showOpenPresentCta(visible) {
      if (openPresentCta) openPresentCta.hidden = !visible;
    },
    setSoundState(enabled) {
      if (btnSound) {
        btnSound.classList.toggle('is-active', enabled);
        btnSound.setAttribute('aria-pressed', String(enabled));
      }
      if (soundIconOn) soundIconOn.hidden = !enabled;
      if (soundIconOff) soundIconOff.hidden = enabled;
      if (soundLabel) soundLabel.textContent = enabled ? 'On' : 'Sound';
      if (volumeSlider) volumeSlider.hidden = !enabled;
    },
    setExploreState(enabled) {
      if (exploreBadge) exploreBadge.classList.toggle('is-visible', enabled);
      if (enabled) camPills.forEach((p) => p.classList.remove('is-active'));
    },
    setActiveShot(shotName) {
      camPills.forEach((p) => {
        p.classList.toggle('is-active', p.dataset.shot === shotName);
      });
    },
    setShareState(open) {
      if (btnShare) {
        btnShare.classList.toggle('is-active', open);
        btnShare.setAttribute('aria-expanded', String(open));
      }
    },
    setWondersProgress(found, total = 6) {
      if (wondersCount) wondersCount.textContent = `${found} / ${total} Wonders`;
      if (wondersBadge) wondersBadge.classList.toggle('has-found', found > 0);
    }
  };
}
