/**
 * PRIORITY 6: "THE NIGHT BEFORE CHRISTMAS" — Original 6-Chapter Cinematic Story Mode
 *
 * Choreographs the live 3D Christmas universe across 6 poetic chapters with
 * cinema letterbox framing, narration subtitles, auto-play / manual chapter stepping,
 * and optional audio toggle.
 */

const STORY_CHAPTERS = [
  {
    number: 'CHAPTER I',
    title: 'A quiet winter night.',
    narration:
      'Snow drifted softly across the alpine valley as moonlight brushed the frosted peaks and every lake grew still as glass.',
    action: 'chapter1',
    durationMs: 6500
  },
  {
    number: 'CHAPTER II',
    title: 'The North Pole begins to glow.',
    narration:
      'Far beyond the northern pines, hearth-fire flickered inside a timber workshop where brass gears spun and ribbons gleamed.',
    action: 'chapter2',
    durationMs: 7000
  },
  {
    number: 'CHAPTER III',
    title: 'Santa prepares his sleigh.',
    narration:
      'Wrapped keepsakes of crimson, emerald, and gold were stacked high as sleigh lanterns warmed the midnight snow.',
    action: 'chapter3',
    durationMs: 6500
  },
  {
    number: 'CHAPTER IV',
    title: 'The magical journey begins.',
    narration:
      'With a chime of distant bells, reindeer lifted into the aurora sky, painting ribbons of golden stardust across the night.',
    action: 'chapter4',
    durationMs: 8500
  },
  {
    number: 'CHAPTER V',
    title: 'The world receives Christmas wishes.',
    narration:
      'A glowing present floated gently toward the snow below while starlight spelled an ancient promise across the heavens.',
    action: 'chapter5',
    durationMs: 7500
  },
  {
    number: 'CHAPTER VI',
    title: 'A little magic reaches everyone.',
    narration:
      'Fireworks bloomed in emerald and gold above the evergreen heart of the valley — reminding every soul that wonder still lives.',
    action: 'chapter6',
    durationMs: 8000
  }
];

export function initStoryMode({ onChapterAction, onExit, onToggleSound, onSoundTap }) {
  const overlay = document.getElementById('story-overlay');
  const chapterBadge = document.getElementById('story-chapter-num');
  const titleEl = document.getElementById('story-chapter-title');
  const textEl = document.getElementById('story-chapter-text');
  const progressBar = document.getElementById('story-progress-fill');

  const prevBtn = document.getElementById('story-prev-btn');
  const nextBtn = document.getElementById('story-next-btn');
  const playPauseBtn = document.getElementById('story-play-btn');
  const soundBtn = document.getElementById('story-sound-btn');
  const exitBtn = document.getElementById('story-exit-btn');

  let active = false;
  let playing = true;
  let currentIdx = 0;
  let autoTimer = null;

  function renderChapter(idx) {
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }

    currentIdx = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, idx));
    const ch = STORY_CHAPTERS[currentIdx];

    if (chapterBadge) chapterBadge.textContent = `${ch.number} OF VI`;
    if (titleEl) titleEl.textContent = ch.title;
    if (textEl) textEl.textContent = ch.narration;
    if (progressBar) {
      progressBar.style.width = `${((currentIdx + 1) / STORY_CHAPTERS.length) * 100}%`;
    }
    if (prevBtn) prevBtn.disabled = currentIdx === 0;
    if (nextBtn) {
      nextBtn.textContent = currentIdx === STORY_CHAPTERS.length - 1 ? 'Finish' : 'Next →';
    }

    if (onChapterAction) onChapterAction(ch.action, currentIdx);

    if (active && playing && currentIdx < STORY_CHAPTERS.length - 1) {
      autoTimer = window.setTimeout(() => {
        if (active && playing) renderChapter(currentIdx + 1);
      }, ch.durationMs);
    }
  }

  function start() {
    if (!overlay) return;
    active = true;
    playing = true;
    if (playPauseBtn) playPauseBtn.textContent = 'Pause';
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    renderChapter(0);
  }

  function stop() {
    if (!active) return;
    active = false;
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
    overlay?.classList.remove('is-open');
    overlay?.setAttribute('aria-hidden', 'true');
    if (onExit) onExit();
  }

  prevBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    if (currentIdx > 0) renderChapter(currentIdx - 1);
  });

  nextBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    if (currentIdx < STORY_CHAPTERS.length - 1) {
      renderChapter(currentIdx + 1);
    } else {
      stop();
    }
  });

  playPauseBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    playing = !playing;
    if (playPauseBtn) playPauseBtn.textContent = playing ? 'Pause' : 'Resume';
    if (playing && currentIdx < STORY_CHAPTERS.length - 1) {
      autoTimer = window.setTimeout(() => {
        if (active && playing) renderChapter(currentIdx + 1);
      }, 4500);
    } else if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  });

  soundBtn?.addEventListener('click', () => {
    if (onToggleSound) onToggleSound();
  });

  exitBtn?.addEventListener('click', () => {
    if (onSoundTap) onSoundTap();
    stop();
  });

  return {
    start,
    stop,
    isActive: () => active,
    setSoundLabel(enabled) {
      if (soundBtn) soundBtn.textContent = enabled ? 'Sound On' : 'Sound Off';
    }
  };
}
