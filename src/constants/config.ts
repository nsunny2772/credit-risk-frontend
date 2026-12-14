export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/+$/,
  "",
);
export const API_TIMEOUT_MS = 10000;
export const HTTP_MAX_RETRIES = 2;
export const HTTP_MAX_RETRY_DELAY_MS = 5000;
export const HTTP_RETRY_DELAY_MS = 500;
