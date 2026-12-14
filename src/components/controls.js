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
  Check
} from 'lucide';

/**
 * Floating Minimal Control Dock & Lucide Icon Hydration
 */
export function initControls({
  onToggleSound,
  onToggleExplore,
  onParticleMagic,
  onShootingStar,
  onOpenMessage,
  onOpenGreeting,
  onToggleShare
}) {
  // Hydrate all Lucide icons declaratively placed in index.html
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
      Check
    }
  });

  const btnSound = document.getElementById('ctrl-sound');
  const btnExplore = document.getElementById('ctrl-explore');
  const btnMagic = document.getElementById('ctrl-magic');
  const btnStar = document.getElementById('ctrl-star');
  const btnMessage = document.getElementById('ctrl-message');
  const btnGreeting = document.getElementById('ctrl-greeting');
  const btnShare = document.getElementById('ctrl-share');

  const soundIconOn = document.getElementById('sound-icon-on');
  const soundIconOff = document.getElementById('sound-icon-off');
  const soundLabel = document.getElementById('sound-label');
  const exploreBadge = document.getElementById('explore-badge');

  btnSound?.addEventListener('click', () => onToggleSound && onToggleSound());
  btnExplore?.addEventListener('click', () => onToggleExplore && onToggleExplore());
  btnMagic?.addEventListener('click', () => onParticleMagic && onParticleMagic());
  btnStar?.addEventListener('click', () => onShootingStar && onShootingStar());
  btnMessage?.addEventListener('click', () => onOpenMessage && onOpenMessage());
  btnGreeting?.addEventListener('click', () => onOpenGreeting && onOpenGreeting());
  btnShare?.addEventListener('click', () => onToggleShare && onToggleShare());

  return {
    setSoundState(enabled) {
      if (btnSound) {
        btnSound.classList.toggle('is-active', enabled);
        btnSound.setAttribute('aria-pressed', String(enabled));
      }
      if (soundIconOn) soundIconOn.hidden = !enabled;
      if (soundIconOff) soundIconOff.hidden = enabled;
      if (soundLabel) soundLabel.textContent = enabled ? 'Sound On' : 'Sound';
    },
    setExploreState(enabled) {
      if (btnExplore) {
        btnExplore.classList.toggle('is-active', enabled);
        btnExplore.setAttribute('aria-pressed', String(enabled));
      }
      if (exploreBadge) {
        exploreBadge.classList.toggle('is-visible', enabled);
      }
    },
    setParticleMagicState(active) {
      if (btnMagic) {
        btnMagic.classList.toggle('is-active', active);
        btnMagic.setAttribute('aria-pressed', String(active));
      }
    },
    setShareState(open) {
      if (btnShare) {
        btnShare.classList.toggle('is-active', open);
        btnShare.setAttribute('aria-expanded', String(open));
      }
    }
  };
}
