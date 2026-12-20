/**
 * SceneManager
 * Manages the 8 ordered cinematic scenes with a strict lifecycle:
 *   enter() -> play() -> pause() / resume() -> exit() -> dispose()
 * Guarantees clean automatic progression AND instant safe Next / Previous / Restart navigation.
 */
export class SceneManager {
  constructor({ scenes, transitionManager, audioManager, onSceneChange }) {
    this.scenes = scenes;
    this.transitionManager = transitionManager;
    this.audioManager = audioManager;
    this.onSceneChange = onSceneChange;

    this.currentIndex = -1;
    this.isPlaying = false;
    this.isPaused = false;
    this.transitionToken = 0;
  }

  getCount() {
    return this.scenes.length;
  }

  getCurrentIndex() {
    return this.currentIndex;
  }

  getCurrentScene() {
    return this.currentIndex >= 0 ? this.scenes[this.currentIndex] : null;
  }

  goToScene(index, { useDissolve = true } = {}) {
    if (index < 0 || index >= this.scenes.length) return;
    const token = ++this.transitionToken;

    const performSwitch = () => {
      if (token !== this.transitionToken) return;

      const prev = this.getCurrentScene();
      if (prev) {
        prev.exit();
      }
      this.transitionManager.hideCaption();

      this.currentIndex = index;
      this.isPlaying = true;
      const nextScene = this.scenes[index];

      // Trigger this scene's own distinct musical score with smooth crossfade
      if (nextScene.audioTrack) {
        this.audioManager.transitionToSceneTrack(nextScene.audioTrack, 1.35);
      }

      nextScene.enter();
      nextScene.play(() => {
        // Automatic progression to next scene when this scene's choreography finishes!
        if (token === this.transitionToken && this.isPlaying && !this.isPaused) {
          if (this.currentIndex < this.scenes.length - 1) {
            this.goToScene(this.currentIndex + 1, { useDissolve: true });
          }
        }
      });

      if (this.isPaused) {
        nextScene.pause();
      }

      if (this.onSceneChange) {
        this.onSceneChange({
          index: this.currentIndex,
          total: this.scenes.length,
          scene: nextScene
        });
      }
    };

    if (useDissolve && this.currentIndex >= 0) {
      this.transitionManager.crossDissolve(performSwitch, { fadeOut: 0.48, fadeIn: 0.68 });
    } else {
      performSwitch();
    }
  }

  next() {
    if (this.currentIndex < this.scenes.length - 1) {
      this.goToScene(this.currentIndex + 1, { useDissolve: true });
    }
  }

  previous() {
    if (this.currentIndex > 0) {
      this.goToScene(this.currentIndex - 1, { useDissolve: true });
    } else if (this.currentIndex === 0) {
      this.goToScene(0, { useDissolve: false });
    }
  }

  pause() {
    if (this.isPaused) return;
    this.isPaused = true;
    const cur = this.getCurrentScene();
    if (cur) cur.pause();
    this.audioManager.pause();
  }

  resume() {
    if (!this.isPaused) return;
    this.isPaused = false;
    const cur = this.getCurrentScene();
    if (cur) cur.resume();
    this.audioManager.resume();
  }

  restart() {
    this.isPaused = false;
    this.audioManager.resume();
    this.goToScene(0, { useDissolve: true });
  }

  stop() {
    this.transitionToken += 1;
    const cur = this.getCurrentScene();
    if (cur) cur.exit();
    this.currentIndex = -1;
    this.isPlaying = false;
    this.isPaused = false;
    this.transitionManager.hideCaption();
  }

  dispose() {
    this.stop();
    this.scenes.forEach((s) => s.dispose());
  }
}
