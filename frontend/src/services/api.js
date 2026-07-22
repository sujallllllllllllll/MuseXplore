const API_BASE = '/api';

/**
 * Fetches a single exhibit by ID.
 * Falls back to localStorage cache when offline.
 */
export async function fetchExhibit(id) {
  const cacheKey = `exhibit-cache-${id}`;

  try {
    const res = await fetch(`${API_BASE}/exhibits/${id}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    // Cache for offline use
    try {
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch {
      // localStorage might be full — silently ignore
    }
    return data;
  } catch (err) {
    // Offline fallback
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      return { ...JSON.parse(cached), _fromCache: true };
    }
    throw err;
  }
}

/**
 * Fetches the list of all exhibits (id + title).
 * Falls back to localStorage cache when offline.
 */
export async function fetchExhibitList() {
  const cacheKey = 'exhibit-list-cache';

  try {
    const res = await fetch(`${API_BASE}/exhibits`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    try {
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch {
      // ignore
    }
    return data;
  } catch (err) {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      return { ...JSON.parse(cached), _fromCache: true };
    }
    throw err;
  }
}
