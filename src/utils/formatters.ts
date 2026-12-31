/**
 * Shared date and UTC timestamp helpers used across delivery, earnings, and notification UI.
 */

export function parseUtcTimestamp(value?: string | null): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  // Treat naive ISO strings from backend as UTC so UTC+1 (Nigeria) doesn't shift times by 1 hour.
  const hasTz = /[zZ]|[+-]\d{2}:?\d{2}$/.test(trimmed);
  const normalized = hasTz ? trimmed : `${trimmed}Z`;
  const ms = new Date(normalized).getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function computeRemainingSeconds(expiresAt?: string | null, fallbackSeconds = 45): number {
  const target = parseUtcTimestamp(expiresAt);
  if (target === null) return fallbackSeconds;
  return Math.max(0, Math.ceil((target - Date.now()) / 1000));
}

export function formatShortDate(value?: string | null, fallback = '—'): string {
  const ms = parseUtcTimestamp(value);
  if (ms === null) return fallback;
  return new Date(ms).toLocaleDateString('en-NG');
}

export function formatDateTime(value?: string | null, fallback = '—'): string {
  const ms = parseUtcTimestamp(value);
  if (ms === null) return fallback;
  return new Date(ms).toLocaleString('en-NG');
}
