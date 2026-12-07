const configuredApiBase = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

// Production uses Vercel's same-origin /api rewrite. VITE_API_URL is only used in local development.
export const API_BASE_URL = import.meta.env.DEV ? configuredApiBase || 'http://localhost:5000' : '';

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
