const configuredApiBase = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export const API_BASE_URL = configuredApiBase || (import.meta.env.DEV ? 'http://localhost:5000' : '');

export function apiUrl(path) {
  if (!API_BASE_URL && !import.meta.env.DEV) {
    throw new Error('The authentication service is not configured. Set VITE_API_URL to your backend URL and redeploy.');
  }
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function readApiResponse(response) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || `Request failed (${response.status})`);
  }
  return payload;
}
