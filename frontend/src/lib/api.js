const configuredApiBase = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

// Production on Vercel uses a same-origin /api rewrite to avoid browser CORS failures.
export const API_BASE_URL = configuredApiBase || (import.meta.env.DEV ? 'http://localhost:5000' : '');

export function apiUrl(path) {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function readApiResponse(response) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || `Request failed (${response.status})`);
  }
  return payload;
}
