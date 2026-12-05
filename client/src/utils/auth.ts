export const API = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';
let accessToken: string | null = null;

export function getAccessToken() { return accessToken; }

export async function authRequest(path: string, body?: unknown) {
  const response = await fetch(`${API}/api/v1/auth/${path}`, {
    method: 'POST', credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error?.message ?? 'Something went wrong. Please try again.');
  if (payload.data?.accessToken) accessToken = payload.data.accessToken;
  return payload.data;
}

export async function logout() {
  try { await authRequest('logout'); } catch { /* Clear local state even when the API cannot be reached. */ }
  finally { accessToken = null; }
}
