/**
 * Reads data written by v1/v2 of the app (localStorage) so upgraded devices
 * keep their people and history. Returns null when there is nothing to import.
 */

export function legacySnapshot() {
  try {
    if (typeof localStorage === 'undefined') return null;

    const raw = localStorage.getItem('dw');
    if (!raw) {
      const old = JSON.parse(localStorage.getItem('doorly-wpu') || 'null');
      if (!old) return null;
      return {
        settings: {
          areas: old.areas || ['Library'],
          events: old.events || [],
          groups: [...new Set([...(old.programmes || []), ...(old.departments || [])])],
          pin: old.pin || ''
        },
        people: old.people || {},
        logs: old.logs || []
      };
    }

    const settings = JSON.parse(raw);
    const logs = [];
    const push = json => {
      try {
        const rows = JSON.parse(json || '[]');
        if (Array.isArray(rows)) logs.push(...rows);
      } catch { /* ignore a broken day shard */ }
    };
    push(localStorage.getItem('dw-log'));
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('dw-l:')) push(localStorage.getItem(key));
    });

    return { settings, people: settings.people || {}, logs };
  } catch {
    return null;
  }
}

export function clearLegacy() {
  try {
    Object.keys(localStorage)
      .filter(key => key === 'doorly-wpu' || key === 'dw' || key.startsWith('dw-'))
      .forEach(key => localStorage.removeItem(key));
  } catch { /* nothing else to do */ }
}
