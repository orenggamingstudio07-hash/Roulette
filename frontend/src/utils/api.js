const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_TARGET ||
  (import.meta.env.DEV ? 'http://127.0.0.1:8080' : '');

export const API_BASE_URL = rawBaseUrl
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');

export function apiUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath;
}
