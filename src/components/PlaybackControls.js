/**
 * PlaybackControls — Minimal, Unobtrusive Cinema HUD Controls
 * Shows ONLY:
 *  - PREVIOUS
 *  - PAUSE / RESUME
 *  - NEXT
 *  - RESTART
 *  - MUTE / UNMUTE + discreet volume slider
 */
export class PlaybackControls {
  constructor({ onPrevious, onTogglePause, onNext, onRestart, onToggleMute, onVolumeChange }) {
    this.rootEl = document.getElementById('playback-controls');
    this.btnPrev = document.getElementById('ctrl-prev');
    this.btnPause = document.getElementById('ctrl-pause');
    this.btnNext = document.getElementById('ctrl-next');
    this.btnRestart = document.getElementById('ctrl-restart');
    this.btnMute = document.getElementById('ctrl-mute');
    this.volumeRange = document.getElementById('ctrl-volume');

    this.callbacks = {
      onPrevious,
      onTogglePause,
      onNext,
      onRestart,
      onToggleMute,
      onVolumeChange
    };

    this.idleTimer = null;
    this.visible = false;

    this._bindEvents();
  }

  _bindEvents() {
    this.btnPrev?.addEventListener('click', () => this.callbacks.onPrevious?.());
    this.btnPause?.addEventListener('click', () => this.callbacks.onTogglePause?.());
    this.btnNext?.addEventListener('click', () => this.callbacks.onNext?.());
    this.btnRestart?.addEventListener('click', () => this.callbacks.onRestart?.());
    this.btnMute?.addEventListener('click', () => this.callbacks.onToggleMute?.());
    this.volumeRange?.addEventListener('input', (e) => {
      this.callbacks.onVolumeChange?.(Number(e.target.value));
    });

    const wakeHud = () => {
      if (!this.visible || !this.rootEl) return;
      this.rootEl.classList.remove('is-dimmed');
      if (this.idleTimer) window.clearTimeout(this.idleTimer);
      this.idleTimer = window.setTimeout(() => {
        if (this.visible && this.rootEl) this.rootEl.classList.add('is-dimmed');
      }, 4200);
    };

    window.addEventListener('pointermove', wakeHud, { passive: true });
    window.addEventListener('touchstart', wakeHud, { passive: true });
    this._wakeHud = wakeHud;

    // Clean keyboard cinema shortcuts when actively watching
    this._onKeyDown = (e) => {
      if (!this.visible) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.callbacks.onTogglePause?.();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        this.callbacks.onNext?.();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        this.callbacks.onPrevious?.();
      } else if (e.key === 'm' || e.key === 'M') {
        this.callbacks.onToggleMute?.();
      }
    };
    window.addEventListener('keydown', this._onKeyDown);
  }

  show() {
    this.visible = true;
    this.rootEl?.classList.add('is-visible');
    this._wakeHud?.();
  }

  hide() {
    this.visible = false;
    this.rootEl?.classList.remove('is-visible', 'is-dimmed');
    if (this.idleTimer) window.clearTimeout(this.idleTimer);
  }

  updatePlaybackState({ isPaused, sceneIndex, totalScenes }) {
    if (this.btnPause) {
      this.btnPause.setAttribute('aria-pressed', String(Boolean(isPaused)));
      this.btnPause.setAttribute('aria-label', isPaused ? 'Resume experience' : 'Pause experience');
      const label = this.btnPause.querySelector('.ctrl-label');
      const iconPause = this.btnPause.querySelector('.icon-pause');
      const iconPlay = this.btnPause.querySelector('.icon-play');
      if (label) label.textContent = isPaused ? 'Resume' : 'Pause';
      if (iconPause) iconPause.style.display = isPaused ? 'none' : 'block';
      if (iconPlay) iconPlay.style.display = isPaused ? 'block' : 'none';
    }
    if (this.btnPrev) {
      this.btnPrev.disabled = sceneIndex <= 0;
    }
    if (this.btnNext) {
      this.btnNext.disabled = sceneIndex >= totalScenes - 1;
    }
  }

  updateAudioState({ muted, volume }) {
    if (this.btnMute) {
      this.btnMute.setAttribute('aria-pressed', String(Boolean(muted)));
      this.btnMute.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
      const label = this.btnMute.querySelector('.ctrl-label');
      const iconOn = this.btnMute.querySelector('.icon-sound-on');
      const iconOff = this.btnMute.querySelector('.icon-sound-off');
      if (label) label.textContent = muted ? 'Muted' : 'Sound';
      if (iconOn) iconOn.style.display = muted ? 'none' : 'block';
      if (iconOff) iconOff.style.display = muted ? 'block' : 'none';
    }
    if (this.volumeRange && document.activeElement !== this.volumeRange) {
      this.volumeRange.value = String(muted ? 0 : volume);
    }
  }

  dispose() {
    if (this.idleTimer) window.clearTimeout(this.idleTimer);
    window.removeEventListener('pointermove', this._wakeHud);
    window.removeEventListener('touchstart', this._wakeHud);
    window.removeEventListener('keydown', this._onKeyDown);
  }
}
