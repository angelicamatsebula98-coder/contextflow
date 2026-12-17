// Shared text-size steps for the in-app A− / A+ control.
// Kept in its own module so the saved size is applied before React paints and
// cannot drift between main.jsx and App.jsx.
export const FONT_SCALES = [1, 1.15, 1.3, 1.45];
export const DEFAULT_FONT_INDEX = 1;

const STORAGE_KEY = 'contextflow:fontScale';

export function readFontIndex() {
  try {
    const saved = Number(window.localStorage.getItem(STORAGE_KEY));
    const index = FONT_SCALES.indexOf(saved);
    return index === -1 ? DEFAULT_FONT_INDEX : index;
  } catch {
    return DEFAULT_FONT_INDEX;
  }
}

export function applyFontScale(index) {
  const safe = Math.min(Math.max(index, 0), FONT_SCALES.length - 1);
  const scale = FONT_SCALES[safe];
  document.documentElement.style.setProperty('--font-scale', String(scale));
  try {
    window.localStorage.setItem(STORAGE_KEY, String(scale));
  } catch {
    // Storage can be blocked (private mode, policy); the size still applies
    // for this page load.
  }
  return scale;
}
