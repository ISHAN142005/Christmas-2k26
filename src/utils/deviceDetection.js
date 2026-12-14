/**
 * Device, WebGL capability, and accessibility detection utilities.
 */

export function detectWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
    if (gl2) {
      return { supported: true, version: 2, renderer: getGpuRenderer(gl2) };
    }
    const gl1 =
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl');
    if (gl1) {
      return { supported: true, version: 1, renderer: getGpuRenderer(gl1) };
    }
    return { supported: false, version: 0, renderer: 'none' };
  } catch {
    return { supported: false, version: 0, renderer: 'none' };
  }
}

function getGpuRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || 'unknown';
    }
  } catch {
    // Ignore restricted environments
  }
  return 'unknown';
}

export function getDeviceProfile() {
  const ua = navigator.userAgent || '';
  const width = window.innerWidth || 1280;
  const height = window.innerHeight || 720;
  const dpr = window.devicePixelRatio || 1;
  const isTouch =
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches;

  const isMobileUA = /Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isTabletUA =
    /iPad|Tablet/i.test(ua) || (isTouch && Math.min(width, height) >= 600 && Math.max(width, height) <= 1366);

  const isMobile = isMobileUA || (width < 768 && isTouch);
  const isTablet = !isMobile && (isTabletUA || (width >= 768 && width < 1080 && isTouch));
  const isDesktop = !isMobile && !isTablet;

  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const webgl = detectWebGLSupport();

  const isSoftwareRenderer = /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(
    webgl.renderer
  );

  let tier = 'high';
  if (isSoftwareRenderer || (!isDesktop && (cores <= 3 || memory <= 2))) {
    tier = 'low';
  } else if (isMobile || cores <= 4 || memory <= 4) {
    tier = 'medium';
  } else if (isDesktop && cores >= 8 && memory >= 8 && webgl.version === 2) {
    tier = 'ultra';
  }

  return {
    width,
    height,
    aspect: width / Math.max(height, 1),
    dpr,
    isTouch,
    isMobile,
    isTablet,
    isDesktop,
    isPortrait: height > width,
    cores,
    memory,
    prefersReducedMotion,
    webgl,
    isSoftwareRenderer,
    tier
  };
}

export function watchReducedMotion(callback) {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const handler = (event) => callback(event.matches);
  if (mq.addEventListener) {
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }
  mq.addListener(handler);
  return () => mq.removeListener(handler);
}
