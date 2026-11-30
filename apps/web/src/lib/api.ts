const TOKEN_KEY = 'kiranaiq_token';
const RENDER_BACKEND_URL = 'https://dukan-ai-ys83.onrender.com';
const isLocalFrontend =
  typeof window !== 'undefined' &&
  (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === '0.0.0.0' ||
    window.location.hostname === '[::1]' ||
    window.location.hostname.startsWith('192.168.') ||
    window.location.hostname.startsWith('10.') ||
    window.location.hostname.endsWith('.local') ||
    window.location.port === '4100' ||
    !window.location.hostname.includes('.')
  );
const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  (isLocalFrontend ? '' : RENDER_BACKEND_URL)
).replace(/\/+$/, '');

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const targetUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
  const fallbackUrl = url.startsWith('http') ? url : (API_BASE ? url : `${RENDER_BACKEND_URL}${url}`);

  let lastError: Error = new Error('Network error');
  for (let attempt = 0; attempt < 2; attempt++) {
    const fetchUrl = attempt === 0 ? targetUrl : fallbackUrl;
    try {
      const res = await fetch(fetchUrl, { ...options, headers });
      const rawText = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
      } catch {
        data = { error: `Backend waking up (HTTP ${res.status}). Retrying...` };
      }

      if (res.status === 502 || res.status === 503) {
        lastError = new Error(String(data.error || `Backend starting (${res.status})`));
        if (attempt === 0) {
          await sleep(2500);
          continue;
        }
      }

      if (!res.ok) {
        throw new Error(String(data.error || `Request failed (${res.status})`));
      }
      return data as T;
    } catch (err) {
      lastError = err as Error;
      if (attempt === 0 && (lastError.name === 'TypeError' || /failed to fetch/i.test(lastError.message))) {
        await sleep(2500);
        continue;
      }
      throw lastError;
    }
  }
  throw lastError;
}
