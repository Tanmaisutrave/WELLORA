import { format } from 'date-fns';

/**
 * Safely format a notification timestamp, returning a readable fallback
 * instead of throwing RangeError on missing or malformed dates.
 */
export function formatNotificationDate(value?: string | null): string {
  if (!value || value === 'None' || value === 'null' || value === 'undefined') {
    return 'Date unavailable';
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return 'Date unavailable';
  }
  try {
    return format(parsed, 'MMM d, h:mm a');
  } catch {
    return 'Date unavailable';
  }
}

/**
 * Validate an internal app actionUrl before navigating.
 * Rejects protocol-relative URLs (//...), external origins, and javascript:/data: schemes.
 */
export function getSafeNotificationActionUrl(actionUrl?: string | null): string | null {
  if (!actionUrl) return null;
  const trimmed = actionUrl.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return null;
  }
  // Reject backslashes or control characters
  if (trimmed.includes('\\') || [...trimmed].some((ch) => ch.charCodeAt(0) < 32)) {
    return null;
  }
  return trimmed;
}

export interface NotificationSyncTarget {
  addEventListener: (type: 'focus', listener: () => void) => void;
  removeEventListener: (type: 'focus', listener: () => void) => void;
  setInterval: (handler: () => void, timeout: number) => number;
  clearInterval: (id: number) => void;
}

/**
 * Start initial fetch, 30s unread-count polling, and window-focus refresh
 * for an authenticated portal session, returning a cleanup disposer.
 */
export function startNotificationSync(options: {
  userId: string;
  isAuthenticated: () => boolean;
  onInitialFetch: (userId: string) => void;
  onPollUnread: () => void;
  onFocusRefresh: (userId: string) => void;
  pollIntervalMs?: number;
  target?: NotificationSyncTarget;
}): () => void {
  const {
    userId,
    isAuthenticated,
    onInitialFetch,
    onPollUnread,
    onFocusRefresh,
    pollIntervalMs = 30_000,
    target = window,
  } = options;

  onInitialFetch(userId);

  const intervalId = target.setInterval(() => {
    if (isAuthenticated()) {
      onPollUnread();
    }
  }, pollIntervalMs);

  const handleFocus = () => {
    if (isAuthenticated()) {
      onFocusRefresh(userId);
    }
  };

  target.addEventListener('focus', handleFocus);

  return () => {
    target.clearInterval(intervalId);
    target.removeEventListener('focus', handleFocus);
  };
}
