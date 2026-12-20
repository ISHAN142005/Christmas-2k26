import { PersonalisationManager } from './PersonalisationManager.js';
import { AudioManager } from './AudioManager.js';
import { TransitionManager } from './TransitionManager.js';
import { SceneManager } from './SceneManager.js';

import { IntroScene } from '../scenes/IntroScene.js';
import { ChristmasTreeScene } from '../scenes/ChristmasTreeScene.js';
import { GiftRevealScene } from '../scenes/GiftRevealScene.js';
import { SantaArrivalScene } from '../scenes/SantaArrivalScene.js';
import { PersonalMessageScene } from '../scenes/PersonalMessageScene.js';
import { NorthPoleScene } from '../scenes/NorthPoleScene.js';
import { CelebrationScene } from '../scenes/CelebrationScene.js';
import { FinaleScene } from '../scenes/FinaleScene.js';

import { PersonalisationForm } from '../components/PersonalisationForm.js';
import { PlaybackControls } from '../components/PlaybackControls.js';
import { SceneProgress } from '../components/SceneProgress.js';
import { copyToClipboard, shareViaWhatsApp, shareNativeOrCopy, getBaseShareUrl } from '../components/sharing.js';
import { exportGreetingCardPng } from '../components/cardExporter.js';

/**
 * ExperienceController — Master Orchestrator of CHRISTMAS 2K26
 *
 * Strictly separates and connects the two core journeys:
 *  1. SENDER EXPERIENCE (root URL without personalised params):
 *     Luxury creation studio -> generates unique shareable URL (?s=...)
 *  2. RECEIVER EXPERIENCE (personalised URL ?s=... / ?g=... / ?to=...):
 *     Never exposes the sender form -> opens on magical welcome screen
 *     ("A LITTLE CHRISTMAS MAGIC IS WAITING FOR YOU..." + "START THE EXPERIENCE")
 *     -> automatically runs all 8 choreographed cinema scenes with per-scene music
 *     -> ends with WATCH AGAIN & SHARE THIS EXPERIENCE.
 */
export class ExperienceController {
  constructor({ universe }) {
    this.universe = universe;
    this.mode = 'init'; // 'sender' | 'receiver-welcome' | 'playing'

    this.personalisationManager = new PersonalisationManager();
    this.audioManager = new AudioManager();
    this.transitionManager = new TransitionManager();

    this.welcomeEl = document.getElementById('receiver-welcome-screen');
    this.welcomeRecipientEl = document.getElementById('welcome-recipient-whisper');
    this.startBtn = document.getElementById('btn-start-experience');
    this.shareModalEl = document.getElementById('share-modal');
    this.toastEl = document.getElementById('cinema-toast');
    this.toastTimer = null;

    this._buildScenes();
    this._buildComponents();
    this._bindGlobalControls();
    this._exposeDiagnostics();

    // Decide initial screen strictly based on whether URL carries personalised surprise data
    if (this.personalisationManager.hasPersonalisedLink()) {
      this._enterReceiverWelcome();
    } else {
      this._enterSenderStudio();
    }
  }

  _buildScenes() {
    const deps = {
      universe: this.universe,
      audioManager: this.audioManager,
      transitionManager: this.transitionManager,
      personalisationManager: this.personalisationManager
    };

    const scenes = [
      new IntroScene(deps),
      new ChristmasTreeScene(deps),
      new GiftRevealScene(deps),
      new SantaArrivalScene(deps),
      new PersonalMessageScene(deps),
      new NorthPoleScene(deps),
      new CelebrationScene(deps),
      new FinaleScene({
        ...deps,
        onFinaleReady: () => {
          // Keep HUD discreet at finale so only WATCH AGAIN & SHARE THIS EXPERIENCE shine
        }
      })
    ];

    this.sceneManager = new SceneManager({
      scenes,
      transitionManager: this.transitionManager,
      audioManager: this.audioManager,
      onSceneChange: ({ index, total, scene }) => {
        const audioState = this.audioManager.getState();
        this.sceneProgress.update({
          index,
          total,
          scene,
          audioTrackLabel: audioState.currentTrackLabel
        });
        this.playbackControls.updatePlaybackState({
          isPaused: this.sceneManager.isPaused,
          sceneIndex: index,
          totalScenes: total
        });
      }
    });
  }

  _buildComponents() {
    this.personalisationForm = new PersonalisationForm({
      personalisationManager: this.personalisationManager,
      showToast: (msg) => this.showToast(msg),
      onPreviewSurprise: () => {
        this._enterReceiverWelcome();
      },
      onWatchDemo: () => {
        this._enterReceiverWelcome();
      }
    });

    this.sceneProgress = new SceneProgress({
      totalScenes: this.sceneManager.getCount(),
      onSelectScene: (index) => {
        if (this.mode === 'playing') {
          this.sceneManager.goToScene(index, { useDissolve: true });
        }
      }
    });

    this.playbackControls = new PlaybackControls({
      onPrevious: () => this.sceneManager.previous(),
      onTogglePause: () => this.togglePause(),
      onNext: () => this.sceneManager.next(),
      onRestart: () => this.restartExperience(),
      onToggleMute: () => {
        const muted = this.audioManager.toggleMute();
        this.showToast(muted ? 'Audio muted.' : 'Audio restored.');
      },
      onVolumeChange: (val) => this.audioManager.setVolume(val)
    });

    this.unsubscribeAudio = this.audioManager.subscribe((state) => {
      this.playbackControls.updateAudioState(state);
      const cur = this.sceneManager.getCurrentScene();
      if (cur) {
        this.sceneProgress.update({
          index: this.sceneManager.getCurrentIndex(),
          total: this.sceneManager.getCount(),
          scene: cur,
          audioTrackLabel: state.currentTrackLabel
        });
      }
    });
  }

  _bindGlobalControls() {
    // Single primary receiver CTA: START THE EXPERIENCE
    this.startBtn?.addEventListener('click', () => this.startCinematicJourney());

    // Finale: WATCH AGAIN
    document.getElementById('btn-finale-replay')?.addEventListener('click', () => {
      this.restartExperience();
    });

    // Finale: SHARE THIS EXPERIENCE
    document.getElementById('btn-finale-share')?.addEventListener('click', () => {
      this._openShareModal();
    });

    // Share modal actions
    document.getElementById('btn-close-share-modal')?.addEventListener('click', () => {
      this._closeShareModal();
    });
    this.shareModalEl?.addEventListener('click', (e) => {
      if (e.target === this.shareModalEl) this._closeShareModal();
    });

    document.getElementById('btn-modal-copy-link')?.addEventListener('click', async () => {
      const url = this._getCurrentShareUrl();
      const ok = await copyToClipboard(url);
      this.showToast(ok ? 'Link copied to clipboard.' : 'Copy failed.');
    });

    document.getElementById('btn-modal-whatsapp')?.addEventListener('click', () => {
      const data = this.personalisationManager.getData();
      const url = this._getCurrentShareUrl();
      shareViaWhatsApp({
        text: data.isPersonalised
          ? `A magical Christmas 2K26 film crafted for ${data.receiver}:`
          : 'Experience CHRISTMAS 2K26 — a cinematic Christmas universe:',
        url
      });
    });

    document.getElementById('btn-modal-native-share')?.addEventListener('click', async () => {
      const data = this.personalisationManager.getData();
      const url = this._getCurrentShareUrl();
      const res = await shareNativeOrCopy({
        title: 'CHRISTMAS 2K26 — Beyond the Ordinary',
        text: data.isPersonalised
          ? `A magical Christmas surprise for ${data.receiver}`
          : 'A little Christmas magic is waiting for you:',
        url
      });
      if (res === 'copied') this.showToast('Link copied to clipboard.');
    });

    document.getElementById('btn-modal-download-card')?.addEventListener('click', () => {
      const data = this.personalisationManager.getData();
      exportGreetingCardPng({
        sender: data.sender,
        receiver: data.receiver,
        message: data.message
      });
      this.showToast('Downloading keepsake Christmas card.');
    });

    document.getElementById('btn-modal-create-own')?.addEventListener('click', () => {
      this._closeShareModal();
      window.location.href = getBaseShareUrl();
    });
  }

  _getCurrentShareUrl() {
    const data = this.personalisationManager.getData();
    if (data.isPersonalised) {
      return this.personalisationManager.buildShareUrl(data);
    }
    return getBaseShareUrl();
  }

  _enterSenderStudio() {
    this.mode = 'sender';
    this.sceneManager.stop();
    this.audioManager.stopAll();
    this.sceneProgress.hide();
    this.playbackControls.hide();
    this._hideWelcomeScreen();
    this.universe.setBackgroundAmbientMode(true);
    this.personalisationForm.show();
  }

  _enterReceiverWelcome() {
    this.mode = 'receiver-welcome';
    this.sceneManager.stop();
    this.personalisationForm.hide();
    this.sceneProgress.hide();
    this.playbackControls.hide();
    this.universe.setBackgroundAmbientMode(true);

    const data = this.personalisationManager.getData();
    if (this.welcomeRecipientEl) {
      if (data.isPersonalised && data.receiver) {
        this.welcomeRecipientEl.textContent = `PREPARED SPECIALLY FOR ${data.receiver.toUpperCase()}`;
        this.welcomeRecipientEl.hidden = false;
      } else {
        this.welcomeRecipientEl.textContent = 'CHRISTMAS 2K26 · A CINEMATIC EXPERIENCE';
        this.welcomeRecipientEl.hidden = false;
      }
    }

    if (this.welcomeEl) {
      this.welcomeEl.hidden = false;
      this.welcomeEl.classList.add('is-visible');
    }
  }

  _hideWelcomeScreen() {
    if (this.welcomeEl) {
      this.welcomeEl.classList.remove('is-visible');
      this.welcomeEl.hidden = true;
    }
  }

  async startCinematicJourney() {
    this.mode = 'playing';
    this._hideWelcomeScreen();
    this.personalisationForm.hide();

    // Unlock Web Audio strictly inside the user's START THE EXPERIENCE gesture!
    await this.audioManager.unlockAndInit();

    this.universe.setBackgroundAmbientMode(false);
    this.universe.setUserPaused(false);
    this.sceneProgress.show();
    this.playbackControls.show();

    // Begin automatically choreographed 8-scene journey starting with Scene 1!
    this.sceneManager.goToScene(0, { useDissolve: false });
  }

  togglePause() {
    if (this.mode !== 'playing') return;
    if (this.sceneManager.isPaused) {
      this.sceneManager.resume();
      this.universe.setUserPaused(false);
      this.showToast('Resumed.');
    } else {
      this.sceneManager.pause();
      this.universe.setUserPaused(true);
      this.showToast('Paused.');
    }
    this.playbackControls.updatePlaybackState({
      isPaused: this.sceneManager.isPaused,
      sceneIndex: this.sceneManager.getCurrentIndex(),
      totalScenes: this.sceneManager.getCount()
    });
  }

  restartExperience() {
    this._closeShareModal();
    this.universe.setUserPaused(false);
    this.sceneManager.restart();
    this.playbackControls.updatePlaybackState({
      isPaused: false,
      sceneIndex: 0,
      totalScenes: this.sceneManager.getCount()
    });
  }

  _openShareModal() {
    if (!this.shareModalEl) return;
    this.shareModalEl.hidden = false;
    this.shareModalEl.classList.add('is-visible');
  }

  _closeShareModal() {
    if (!this.shareModalEl) return;
    this.shareModalEl.classList.remove('is-visible');
    this.shareModalEl.hidden = true;
  }

  showToast(message) {
    if (!this.toastEl || !message) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.add('is-visible');
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl?.classList.remove('is-visible');
    }, 3200);
  }

  _exposeDiagnostics() {
    window.__CHRISTMAS_EXPERIENCE__ = {
      getMode: () => this.mode,
      getSceneIndex: () => this.sceneManager.getCurrentIndex(),
      getSceneId: () => this.sceneManager.getCurrentScene()?.id || null,
      getSceneTitle: () => this.sceneManager.getCurrentScene()?.title || null,
      getAudioTrackId: () => this.audioManager.getCurrentTrackId(),
      getAudioState: () => this.audioManager.getState(),
      isPaused: () => this.sceneManager.isPaused,
      getPersonalisation: () => this.personalisationManager.getData(),
      goToScene: (idx) => this.sceneManager.goToScene(idx, { useDissolve: false }),
      next: () => this.sceneManager.next(),
      previous: () => this.sceneManager.previous(),
      pause: () => !this.sceneManager.isPaused && this.togglePause(),
      resume: () => this.sceneManager.isPaused && this.togglePause(),
      restart: () => this.restartExperience()
    };
  }

  dispose() {
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.unsubscribeAudio?.();
    this.playbackControls.dispose();
    this.sceneManager.dispose();
    this.transitionManager.dispose();
    this.audioManager.dispose();
  }
}
