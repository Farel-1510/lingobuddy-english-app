export function isValidUserId(userId) {
  const trimmed = String(userId || '').trim();
  return /^[a-zA-Z0-9._-]{3,24}$/.test(trimmed);
}

export function getDefaultProgress() {
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return {
    xp: 0,
    streak: 1,
    hearts: 5,
    maxHearts: 5,
    dailyGoalXp: 50,
    todayXp: 0,
    lastActiveDate: today,
    completedLessons: []
  };
}

async function requestJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request gagal (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function apiMe() {
  return requestJson('/api/auth/me', { method: 'GET' });
}

export async function apiRegister({ name, userId, password }) {
  return requestJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, userId, password })
  });
}

export async function apiLogin({ userId, password }) {
  return requestJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ userId, password })
  });
}

export async function apiLogout() {
  return requestJson('/api/auth/logout', { method: 'POST' });
}

export function saveProgress(state) {
  requestJson('/api/progress', {
    method: 'PUT',
    body: JSON.stringify(state)
  }).catch(() => {
    // Silent background sync fallback
  });
}

export async function resetProgress() {
  const data = await requestJson('/api/progress/reset', { method: 'POST' });
  return data.progress || getDefaultProgress();
}

export async function saveTestAttemptToDb(payload) {
  return requestJson('/api/tests', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}
