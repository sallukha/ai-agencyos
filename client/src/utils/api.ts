import { API, authRequest, getAccessToken } from './auth';

let refreshing: Promise<unknown> | null = null;

function refreshOnce() {
  refreshing ??= authRequest('refresh').finally(() => { refreshing = null; });
  return refreshing;
}

export async function apiRequest<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const send = () => fetch(`${API}/api/v1${path}`, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getAccessToken()}` },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!getAccessToken()) await refreshOnce();
  let response = await send();
  if (response.status === 401) {
    await refreshOnce();
    response = await send();
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error?.message ?? 'Something went wrong. Please try again.');
  return payload.data as T;
}

// File upload aur download ke liye (JSON nahi). Token aur refresh wahi purane tareeke se.
export async function apiFetchRaw(path: string, init: RequestInit = {}): Promise<Response> {
  const send = () => fetch(`${API}/api/v1${path}`, {
    ...init,
    credentials: 'include',
    headers: { ...(init.headers as Record<string, string> | undefined), Authorization: `Bearer ${getAccessToken()}` },
  });

  if (!getAccessToken()) await refreshOnce();
  let response = await send();
  if (response.status === 401) {
    await refreshOnce();
    response = await send();
  }
  return response;
}
