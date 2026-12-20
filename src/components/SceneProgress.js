/**
 * SceneProgress — Discreet Top Hairline Progress Indicator
 * Shows the 8 cinematic chapters, active scene title, and active musical score cue
 * without ever competing with the 3D Christmas universe.
 */
export class SceneProgress {
  constructor({ totalScenes = 8, onSelectScene } = {}) {
    this.rootEl = document.getElementById('scene-progress');
    this.barEl = document.getElementById('scene-progress-segments');
    this.titleEl = document.getElementById('scene-progress-title');
    this.audioCueEl = document.getElementById('scene-progress-audio');
    this.totalScenes = totalScenes;
    this.segments = [];

    this._buildSegments(onSelectScene);
  }

  _buildSegments(onSelectScene) {
    if (!this.barEl) return;
    this.barEl.innerHTML = '';
    for (let i = 0; i < this.totalScenes; i++) {
      const seg = document.createElement('button');
      seg.type = 'button';
      seg.className = 'scene-seg';
      seg.setAttribute('aria-label', `Scene ${i + 1}`);
      seg.addEventListener('click', () => {
        if (onSelectScene) onSelectScene(i);
      });
      this.barEl.appendChild(seg);
      this.segments.push(seg);
    }
  }

  show() {
    this.rootEl?.classList.add('is-visible');
  }

  hide() {
    this.rootEl?.classList.remove('is-visible');
  }

  update({ index, total, scene, audioTrackLabel }) {
    this.segments.forEach((seg, i) => {
      seg.classList.toggle('is-complete', i < index);
      seg.classList.toggle('is-active', i === index);
      seg.setAttribute('aria-current', i === index ? 'step' : 'false');
    });

    if (this.titleEl && scene) {
      this.titleEl.textContent = `${scene.roman} / VIII · ${scene.title.toUpperCase()}`;
    }
    if (this.audioCueEl) {
      this.audioCueEl.textContent = audioTrackLabel ? `♪ ${audioTrackLabel}` : '';
    }
  }
}
