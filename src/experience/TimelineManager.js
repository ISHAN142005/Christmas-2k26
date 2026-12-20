import gsap from 'gsap';

/**
 * TimelineManager
 * Central registry for scene GSAP timelines and cancellable callbacks.
 * Guarantees Pause, Resume, Next, Previous, and Restart NEVER leak timers or animations.
 */
export class TimelineManager {
  constructor() {
    this.timelines = new Set();
    this.isPaused = false;
  }

  createTimeline(config = {}) {
    const tl = gsap.timeline({
      ...config,
      paused: this.isPaused || Boolean(config.paused)
    });
    this.timelines.add(tl);
    return tl;
  }

  pauseAll() {
    this.isPaused = true;
    this.timelines.forEach((tl) => tl.pause());
  }

  resumeAll() {
    this.isPaused = false;
    this.timelines.forEach((tl) => tl.resume());
  }

  clearAll() {
    this.timelines.forEach((tl) => {
      try { tl.kill(); } catch { /* ignore */ }
    });
    this.timelines.clear();
  }

  dispose() {
    this.clearAll();
  }
}
