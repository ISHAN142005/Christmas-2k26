/**
 * PRIORITY 7: LIVE CHRISTMAS COUNTDOWN
 *
 * Dynamically calculates time remaining until the next December 25 relative to
 * the visitor's local clock. On December 25, displays a glowing celebration banner.
 */

function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function getChristmasCountdownState(now = new Date()) {
  const year = now.getFullYear();
  const isChristmasDay = now.getMonth() === 11 && now.getDate() === 25;
  if (isChristmasDay) {
    return {
      isChristmasDay: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      targetYear: year
    };
  }

  let target = new Date(year, 11, 25, 0, 0, 0, 0);
  if (now.getTime() >= target.getTime()) {
    target = new Date(year + 1, 11, 25, 0, 0, 0, 0);
  }

  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  return {
    isChristmasDay: false,
    days,
    hours,
    minutes,
    seconds,
    targetYear: target.getFullYear()
  };
}

export function initChristmasCountdown() {
  const pillEl = document.getElementById('christmas-countdown');
  const gridEl = document.getElementById('countdown-grid');
  const celebrateEl = document.getElementById('countdown-celebration');
  const dEl = document.getElementById('cd-days');
  const hEl = document.getElementById('cd-hours');
  const mEl = document.getElementById('cd-mins');
  const sEl = document.getElementById('cd-secs');

  let prev = { d: '', h: '', m: '', s: '' };

  function setAnimatedDigit(el, value, key) {
    if (!el || prev[key] === value) return;
    prev[key] = value;
    el.textContent = value;
    el.classList.remove('cd-tick');
    void el.offsetWidth;
    el.classList.add('cd-tick');
  }

  function tick() {
    const st = getChristmasCountdownState(new Date());
    if (st.isChristmasDay) {
      if (gridEl) gridEl.hidden = true;
      if (celebrateEl) celebrateEl.hidden = false;
      return;
    }
    if (gridEl) gridEl.hidden = false;
    if (celebrateEl) celebrateEl.hidden = true;

    setAnimatedDigit(dEl, String(st.days), 'd');
    setAnimatedDigit(hEl, pad2(st.hours), 'h');
    setAnimatedDigit(mEl, pad2(st.minutes), 'm');
    setAnimatedDigit(sEl, pad2(st.seconds), 's');
  }

  tick();
  const intervalId = window.setInterval(tick, 1000);

  return {
    show() {
      pillEl?.classList.add('is-visible');
    },
    getFormattedSummary() {
      const st = getChristmasCountdownState(new Date());
      if (st.isChristmasDay) {
        return 'Today is Christmas Day — Merry Christmas!';
      }
      return `${st.days} days, ${st.hours} hours, and ${st.minutes} minutes until Christmas Day.`;
    },
    dispose() {
      window.clearInterval(intervalId);
    }
  };
}
