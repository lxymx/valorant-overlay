const BASE = import.meta.env.VITE_API_URL || '';

export async function fetchSettings() {
  const r = await fetch(`${BASE}/api/settings`);
  if (!r.ok) throw new Error('Failed to fetch settings');
  return r.json();
}

export async function updateOverlay(overlay, patch) {
  const r = await fetch(`${BASE}/api/settings/${overlay}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!r.ok) throw new Error('Failed to update settings');
  return r.json();
}

export async function updateSettings(patch) {
  const r = await fetch(`${BASE}/api/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!r.ok) throw new Error('Failed to update settings');
  return r.json();
}
