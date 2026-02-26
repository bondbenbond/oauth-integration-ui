import { API_BASE_URL } from './config';
import { getCookie } from './cookies';
import type { ProviderInfo, WhoAmI } from './types';

type HttpMethod = 'GET' | 'POST';

async function request<T>(path: string, method: HttpMethod, body?: unknown): Promise<T> {
  const headers = new Headers();

  if (method !== 'GET') {
    const csrf = getCookie('XSRF-TOKEN');
    if (csrf) {
      headers.set('X-XSRF-TOKEN', csrf);
    }
  }

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: 'include',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  if (!response.ok) {
    const errorBody = await safeJson(response);
    const message = typeof errorBody === 'object' && errorBody && 'message' in errorBody
      ? String((errorBody as { message?: unknown }).message)
      : `HTTP ${response.status}`;

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

async function safeJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

export function getHealth(): Promise<{ status: string }> {
  return request('/api/health', 'GET');
}

export function getProviders(): Promise<ProviderInfo[]> {
  return request('/api/providers', 'GET');
}

export function getWhoAmI(): Promise<WhoAmI> {
  return request('/api/whoami', 'GET');
}

export function logout(): Promise<void> {
  return request('/api/logout', 'POST');
}

export function testProviderCall(): Promise<unknown> {
  return request('/api/test/call', 'POST');
}

export function startLogin(provider: string): void {
  window.location.assign(`${API_BASE_URL}/oauth2/authorization/${provider}`);
}
