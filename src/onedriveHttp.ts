/**
 * Pure helpers for talking to Microsoft Graph (OneDrive).
 * Free of "obsidian" imports so they can be unit tested.
 */

/** Graph throttles with 429 and asks to back off on 503. */
const RETRYABLE_STATUS = new Set([429, 503]);
export const MAX_GRAPH_RETRIES = 5;
const MAX_RETRY_DELAY_SECONDS = 120;

export const isRetryableStatus = (status: number) =>
  RETRYABLE_STATUS.has(status);

/**
 * How long to wait before the next attempt. Graph sends Retry-After in
 * seconds with throttled responses; honor it, otherwise back off
 * exponentially. Both are capped so a sync never stalls for long.
 */
export const retryDelayMs = (
  retryAfter: string | null | undefined,
  attempt: number
) => {
  const seconds = Number(retryAfter);
  if (retryAfter && Number.isFinite(seconds) && seconds > 0) {
    return Math.min(seconds, MAX_RETRY_DELAY_SECONDS) * 1000;
  }
  return Math.min(2 ** attempt, 32) * 1000;
};

/** Case-insensitive header lookup for plain header records. */
export const getHeader = (
  headers: Record<string, string> | undefined,
  name: string
) => {
  if (headers === undefined) {
    return undefined;
  }
  const wanted = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === wanted) {
      return v;
    }
  }
  return undefined;
};

/**
 * Error for a failed Graph call. Keeps the "Request failed, status N"
 * wording users already see, and adds Graph's own error message.
 */
export const graphRequestError = (status: number, bodyText: string) => {
  let detail = "";
  try {
    const parsed = JSON.parse(bodyText);
    detail = parsed?.error?.message ?? parsed?.error_description ?? "";
  } catch {
    detail = bodyText.slice(0, 200);
  }
  const err = new Error(
    `Request failed, status ${status}${detail ? `: ${detail}` : ""}`
  );
  (err as any).status = status;
  return err;
};

/** Characters OneDrive refuses in file and folder names. */
const ONEDRIVE_INVALID_NAME_CHARS = /["*:<>?\\|]/;

/**
 * Returns an error message if any path segment has a character OneDrive
 * rejects, so the user learns which file to rename instead of seeing a
 * bare HTTP 400.
 */
export const checkOnedriveName = (key: string): string | undefined => {
  if (!ONEDRIVE_INVALID_NAME_CHARS.test(key)) {
    return undefined;
  }
  return `"${key}": OneDrive does not allow any of " * : < > ? \\ | in file or folder names. Rename it to sync it.`;
};
