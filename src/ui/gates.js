/** Hides parts of the interface the current edition does not include. */
import { can } from '../core/store.js';

export function apply() {
  document.querySelectorAll('[data-feature]').forEach(el => {
    el.hidden = !can(el.dataset.feature);
  });
}
