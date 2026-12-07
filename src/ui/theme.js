/** Themes, brand colours and the application shell (name, title, logo tint). */
import { S } from '../core/store.js';
import { $ } from '../lib/dom.js';

export const THEMES = {
  lagoon: { label: 'Lagoon', ac: '#0a5560', bg: '#f1f5f6', pn: '#fff', ink: '#13262b', mu: '#5b6f75', ln: '#d3dde0', sg: '#e1e9eb' },
  sunset: { label: 'Sunset', ac: '#b8480f', bg: '#fbf4ef', pn: '#fff', ink: '#2b1a12', mu: '#7a6254', ln: '#ead9cc', sg: '#f3e5da' },
  forest: { label: 'Forest', ac: '#1e6b3a', bg: '#f0f5f0', pn: '#fff', ink: '#14261a', mu: '#5a6f5e', ln: '#d2dfd3', sg: '#e2ebe2' },
  berry: { label: 'Berry', ac: '#8a2e6b', bg: '#f8f1f6', pn: '#fff', ink: '#2a1424', mu: '#76566b', ln: '#e6d3df', sg: '#f0e2eb' },
  slate: { label: 'Slate', ac: '#33475b', bg: '#f2f4f6', pn: '#fff', ink: '#1c2630', mu: '#617080', ln: '#d6dce2', sg: '#e4e8ec' },
  night: { label: 'Night', ac: '#1f8f9b', bg: '#0f1a1d', pn: '#18272b', ink: '#e8f1f2', mu: '#92a9ae', ln: '#2a3d42', sg: '#22353a' }
};

export function apply() {
  const brand = S.cfg.brand;
  const theme = THEMES[S.settings.theme] || THEMES[brand.theme] || THEMES.lagoon;
  const primary = S.settings.accent || brand.primary || theme.ac;

  const style = document.documentElement.style;
  style.setProperty('--ac', primary);
  for (const key of ['bg', 'pn', 'ink', 'mu', 'ln', 'sg']) style.setProperty(`--${key}`, theme[key]);
  style.setProperty('--gold', brand.accent || '#f2b705');
  style.colorScheme = (S.settings.theme || brand.theme) === 'night' ? 'dark' : 'light';

  $('appn').textContent = brand.name;
  document.title = brand.name;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = primary;

  const tagline = $('tagline');
  if (tagline) {
    tagline.textContent = brand.tagline || '';
    tagline.hidden = !brand.tagline;
  }
}

export function applyCustomCss() {
  const css = S.cfg.brand.customCss || '';
  let node = document.getElementById('brand-css');
  if (!css) {
    if (node) node.remove();
    return;
  }
  if (!node) {
    node = document.createElement('style');
    node.id = 'brand-css';
    document.head.appendChild(node);
  }
  node.textContent = css;
}

export function currentThemeKey() {
  return S.settings.theme || S.cfg.brand.theme || 'lagoon';
}
