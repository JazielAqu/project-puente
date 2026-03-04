const LOCAL_API_URL = 'http://localhost:4000';

export const PUBLIC_API_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_RENDER_PUBLIC_URL ||
  LOCAL_API_URL;

export const INTERNAL_API_URL = import.meta.env.VITE_RENDER_INTERNAL_URL || '';
const API_STATUS_PATH =
  import.meta.env.VITE_API_STATUS_PATH || '/api/hello';

function normalizePath(path) {
  if (!path) return '/';
  return path.startsWith('/') ? path : `/${path}`;
}

export async function fetchHello() {
  const candidates = [
    normalizePath(API_STATUS_PATH),
    '/api',
    '/health',
  ];

  let lastError = null;

  for (const path of candidates) {
    try {
      const response = await fetch(`${PUBLIC_API_URL}${path}`);
      if (!response.ok) {
        lastError = new Error(`Request failed with status ${response.status} on ${path}`);
        continue;
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        return response.json();
      }

      const text = await response.text();
      return { message: text || `Connected via ${path}` };
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('Could not connect to API.');
}
