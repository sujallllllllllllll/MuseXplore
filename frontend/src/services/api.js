const API_BASE = '/api';
const STAFF_TOKEN_KEY = 'musexplore-staff-token';

export function getStaffToken() {
  return sessionStorage.getItem(STAFF_TOKEN_KEY);
}

export function clearStaffToken() {
  sessionStorage.removeItem(STAFF_TOKEN_KEY);
}

function authHeaders() {
  const token = getStaffToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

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

    try {
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch {
      // localStorage might be full — silently ignore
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

/**
 * Staff authentication: exchanges username/password for a bearer token.
 */
export async function staffLogin(username, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Login failed (${res.status})`);
  }
  const data = await res.json();
  sessionStorage.setItem(STAFF_TOKEN_KEY, data.access_token);
  return data;
}

/**
 * Staff CRUD: create, update, delete exhibits.
 */
export async function createExhibit(exhibitPayload) {
  const res = await fetch(`${API_BASE}/exhibits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(exhibitPayload),
  });
  if (res.status === 401) clearStaffToken();
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Failed to create exhibit (${res.status})`);
  }
  return res.json();
}

export async function updateExhibit(id, updates) {
  const res = await fetch(`${API_BASE}/exhibits/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(updates),
  });
  if (res.status === 401) clearStaffToken();
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Failed to update exhibit (${res.status})`);
  }
  return res.json();
}

export async function deleteExhibit(id) {
  const res = await fetch(`${API_BASE}/exhibits/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders() },
  });
  if (res.status === 401) clearStaffToken();
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Failed to delete exhibit (${res.status})`);
  }
}

/**
 * Visitor analytics: fire-and-forget event tracking & staff summary.
 */
export function trackAnalyticsEvent(eventType, { exhibitId = null, lang = null, source = null } = {}) {
  fetch(`${API_BASE}/analytics/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      event_type: eventType,
      exhibit_id: exhibitId ? String(exhibitId) : null,
      lang: lang || null,
      source: source || null,
    }),
  }).catch(() => {
    // Silently ignore analytics failures (e.g. offline mode)
  });
}

export async function fetchAnalyticsSummary() {
  const res = await fetch(`${API_BASE}/analytics/summary`, {
    headers: { ...authHeaders() },
  });
  if (res.status === 401) clearStaffToken();
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Failed to load analytics (${res.status})`);
  }
  return res.json();
}
