import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, '..');

// Bundle the store & utilities in-memory via esbuild (avoiding Vite import.meta.env issues in Node)
const built = await esbuild.build({
  stdin: {
    contents: `
      export { useNotificationStore } from './src/store/notificationStore.ts';
      export { notificationService } from './src/services/notificationService.ts';
      export {
        formatNotificationDate,
        getSafeNotificationActionUrl,
        startNotificationSync,
      } from './src/utils/notifications.ts';
    `,
    resolveDir: frontendRoot,
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'browser',
  define: {
    'import.meta.env': JSON.stringify({ VITE_API_URL: 'http://localhost:8000/api/v1' }),
  },
});

const moduleUrl = `data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString('base64')}`;
const {
  useNotificationStore,
  notificationService,
  formatNotificationDate,
  getSafeNotificationActionUrl,
  startNotificationSync,
} = await import(moduleUrl);

const sampleNotifications = [
  {
    id: '1',
    userId: '10',
    title: 'Appointment Confirmed',
    message: 'Confirmed for tomorrow',
    category: 'appointment',
    isRead: false,
    createdAt: '2026-12-15T10:00:00+00:00',
    actionUrl: '/student/appointments',
  },
  {
    id: '2',
    userId: '10',
    title: 'Workshop Reminder',
    message: 'Starts soon',
    category: 'workshop',
    isRead: true,
    createdAt: '2026-12-14T09:00:00+00:00',
    actionUrl: '/student/workshops',
  },
  {
    id: '3',
    userId: '10',
    title: 'System Notice',
    message: 'Welcome',
    category: 'system',
    isRead: false,
    createdAt: '2026-12-15T11:00:00+00:00',
    actionUrl: '/student/notifications',
  },
];

const origList = notificationService.list;
const origUnread = notificationService.getUnreadCount;
const origMarkRead = notificationService.markRead;
const origMarkAll = notificationService.markAllRead;
const origDelete = notificationService.delete;

function resetMocks() {
  useNotificationStore.getState().reset();
  notificationService.list = origList;
  notificationService.getUnreadCount = origUnread;
  notificationService.markRead = origMarkRead;
  notificationService.markAllRead = origMarkAll;
  notificationService.delete = origDelete;
}

test('marking unread notification as read updates item and unreadCount; already-read click makes no API call', async () => {
  resetMocks();
  notificationService.list = async () => ({
    items: sampleNotifications.map((n) => ({ ...n })),
    total: 3,
    unread: 2,
  });
  let markReadCalls = [];
  notificationService.markRead = async (id) => {
    markReadCalls.push(id);
  };

  await useNotificationStore.getState().fetchNotifications();
  assert.equal(useNotificationStore.getState().unreadCount, 2);

  // Click unread notification #1 -> makes 1 call, decrements unreadCount to 1
  const ok1 = await useNotificationStore.getState().markAsRead('1');
  assert.equal(ok1, true);
  assert.deepEqual(markReadCalls, ['1']);
  assert.equal(useNotificationStore.getState().unreadCount, 1);
  assert.equal(useNotificationStore.getState().notifications.find((n) => n.id === '1').isRead, true);

  // Click already-read notification #1 and #2 -> zero API calls, unreadCount stays 1
  const okRepeat = await useNotificationStore.getState().markAsRead('1');
  const okAlreadyRead = await useNotificationStore.getState().markAsRead('2');
  assert.equal(okRepeat, false);
  assert.equal(okAlreadyRead, false);
  assert.deepEqual(markReadCalls, ['1']);
  assert.equal(useNotificationStore.getState().unreadCount, 1);
});

test('markAllAsRead updates store only on API success and preserves state on failure', async () => {
  resetMocks();
  notificationService.list = async () => ({
    items: sampleNotifications.map((n) => ({ ...n })),
    total: 3,
    unread: 2,
  });
  await useNotificationStore.getState().fetchNotifications();

  // Failure path: must not mutate notifications or unreadCount
  notificationService.markAllRead = async () => {
    throw new Error('Network down');
  };
  const failed = await useNotificationStore.getState().markAllAsRead();
  assert.equal(failed, false);
  assert.equal(useNotificationStore.getState().unreadCount, 2);
  assert.equal(useNotificationStore.getState().notifications.filter((n) => !n.isRead).length, 2);
  assert.ok(useNotificationStore.getState().error);

  // Success path: updates all items and resets unreadCount to 0
  notificationService.markAllRead = async () => {};
  const succeeded = await useNotificationStore.getState().markAllAsRead();
  assert.equal(succeeded, true);
  assert.equal(useNotificationStore.getState().unreadCount, 0);
  assert.equal(useNotificationStore.getState().notifications.every((n) => n.isRead), true);
  assert.equal(useNotificationStore.getState().error, null);
});

test('deleteNotification removes item and adjusts unreadCount accurately', async () => {
  resetMocks();
  notificationService.list = async () => ({
    items: sampleNotifications.map((n) => ({ ...n })),
    total: 3,
    unread: 2,
  });
  await useNotificationStore.getState().fetchNotifications();

  const deletedIds = [];
  notificationService.delete = async (id) => {
    deletedIds.push(id);
  };

  // Delete unread notification #3 -> unreadCount 2 -> 1
  assert.equal(await useNotificationStore.getState().deleteNotification('3'), true);
  assert.equal(useNotificationStore.getState().unreadCount, 1);
  assert.equal(useNotificationStore.getState().notifications.length, 2);

  // Delete read notification #2 -> unreadCount remains 1
  assert.equal(await useNotificationStore.getState().deleteNotification('2'), true);
  assert.equal(useNotificationStore.getState().unreadCount, 1);
  assert.equal(useNotificationStore.getState().notifications.length, 1);
  assert.deepEqual(deletedIds, ['3', '2']);
});

test('fetchNotifications handles API failure and recovers on retry', async () => {
  resetMocks();
  notificationService.list = async () => {
    throw new Error('Server unavailable');
  };

  await useNotificationStore.getState().fetchNotifications();
  assert.equal(useNotificationStore.getState().isLoading, false);
  assert.equal(useNotificationStore.getState().error, 'Server unavailable');
  assert.equal(useNotificationStore.getState().notifications.length, 0);

  // Retry succeeds and clears error
  notificationService.list = async () => ({
    items: sampleNotifications.map((n) => ({ ...n })),
    total: 3,
    unread: 2,
  });
  await useNotificationStore.getState().fetchNotifications();
  assert.equal(useNotificationStore.getState().error, null);
  assert.equal(useNotificationStore.getState().unreadCount, 2);
  assert.equal(useNotificationStore.getState().notifications.length, 3);
});

test('fetchUnreadCount updates unreadCount and refreshes list when count changes', async () => {
  resetMocks();
  let listCalls = 0;
  notificationService.list = async () => {
    listCalls += 1;
    return {
      items: sampleNotifications.map((n) => ({ ...n })),
      total: 3,
      unread: listCalls === 1 ? 2 : 3,
    };
  };
  await useNotificationStore.getState().fetchNotifications();
  assert.equal(useNotificationStore.getState().unreadCount, 2);

  notificationService.getUnreadCount = async () => 3;
  await useNotificationStore.getState().fetchUnreadCount();
  assert.equal(useNotificationStore.getState().unreadCount, 3);
  assert.equal(listCalls, 2);
});

test('polling and window-focus refresh register cleanly and clean up on unmount/logout', () => {
  let intervalCb = null;
  let clearedId = null;
  let focusCb = null;
  let authed = true;
  let initialCount = 0;
  let pollCount = 0;
  let focusCount = 0;

  const mockTarget = {
    setInterval(fn) {
      intervalCb = fn;
      return 42;
    },
    clearInterval(id) {
      clearedId = id;
    },
    addEventListener(type, fn) {
      if (type === 'focus') focusCb = fn;
    },
    removeEventListener(type, fn) {
      if (type === 'focus' && focusCb === fn) focusCb = null;
    },
  };

  const cleanup = startNotificationSync({
    userId: '10',
    isAuthenticated: () => authed,
    onInitialFetch: () => { initialCount += 1; },
    onPollUnread: () => { pollCount += 1; },
    onFocusRefresh: () => { focusCount += 1; },
    pollIntervalMs: 30_000,
    target: mockTarget,
  });

  assert.equal(initialCount, 1);
  intervalCb();
  assert.equal(pollCount, 1);
  focusCb();
  assert.equal(focusCount, 1);

  // When logged out before unmount, callbacks do not fire
  authed = false;
  intervalCb();
  focusCb();
  assert.equal(pollCount, 1);
  assert.equal(focusCount, 1);

  // Cleanup clears interval and removes focus listener
  cleanup();
  assert.equal(clearedId, 42);
  assert.equal(focusCb, null);
});

test('date formatting and actionUrl safety prevent crashes and external redirects', () => {
  assert.notEqual(formatNotificationDate('2026-12-15T10:00:00+00:00'), 'Date unavailable');
  assert.equal(formatNotificationDate(null), 'Date unavailable');
  assert.equal(formatNotificationDate(undefined), 'Date unavailable');
  assert.equal(formatNotificationDate('None'), 'Date unavailable');
  assert.equal(formatNotificationDate('not-a-date'), 'Date unavailable');

  assert.equal(getSafeNotificationActionUrl('/student/appointments'), '/student/appointments');
  assert.equal(getSafeNotificationActionUrl('  /counsellor/sessions  '), '/counsellor/sessions');
  assert.equal(getSafeNotificationActionUrl('https://evil.example/phish'), null);
  assert.equal(getSafeNotificationActionUrl('//evil.example/phish'), null);
  assert.equal(getSafeNotificationActionUrl('javascript:alert(1)'), null);
  assert.equal(getSafeNotificationActionUrl('/bad\\path'), null);
  assert.equal(getSafeNotificationActionUrl(''), null);
});
