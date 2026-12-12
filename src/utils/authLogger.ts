export type AuthLogEvent =
  | 'google_button_clicked'
  | 'google_popup_opened'
  | 'google_redirect_started'
  | 'auth_result_received'
  | 'firebase_uid_received'
  | 'auth_state_updated'
  | 'admin_authorization_checked'
  | 'auth_redirect_destination'
  | 'auth_error';

const ALLOWED_LOG_KEYS = new Set([
  'page',
  'mode',
  'method',
  'authDomain',
  'host',
  'providerId',
  'hasUser',
  'uid',
  'emailVerified',
  'isAdmin',
  'authReady',
  'source',
  'destination',
  'reason',
  'code',
  'intent',
  'recovered',
]);

export function sanitizeAuthLogMeta(
  meta?: Record<string, unknown>
): Record<string, string | number | boolean | null> {
  if (!meta) return {};
  const clean: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (!ALLOWED_LOG_KEYS.has(key)) continue;
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      clean[key] = value;
    }
  }
  return clean;
}

export function isAuthDebugLoggingEnabled(): boolean {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      return true;
    }
  } catch {
    // Ignore in non-Vite test runners
  }
  if (typeof window !== 'undefined') {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('debugAuth') === '1') return true;
    } catch {
      // Ignore invalid URLSearchParams environments
    }
  }
  return false;
}

export function logAuthEvent(
  event: AuthLogEvent,
  meta?: Record<string, unknown>
): void {
  if (!isAuthDebugLoggingEnabled()) return;
  const safeMeta = sanitizeAuthLogMeta(meta);
  console.info(`[Auth] ${event}`, safeMeta);
}
