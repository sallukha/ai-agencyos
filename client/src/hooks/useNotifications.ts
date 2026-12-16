import { useCallback, useEffect, useState } from 'react';
import {
  fetchNotifications,
  markNotificationsReadApi,
  type NotificationsData,
} from '../utils/notificationsApi';

const EMPTY: NotificationsData = { count: 0, items: [] };
const CHANGED = 'notifications:changed';

export function useNotifications() {
  const [data, setData] = useState<NotificationsData>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await fetchNotifications();
      setData(next);
      setError(null);
    } catch (err) {
      console.error('notifications refresh failed', err);
      setError(err instanceof Error ? err.message : 'Could not load notifications');
    }
  }, []);

  const markRead = useCallback(
    async (keys: string[]) => {
      if (keys.length === 0) return;
      setData((prev) => {
        const items = prev.items.map((item) => (keys.includes(item.key) ? { ...item, read: true } : item));
        return { count: items.filter((item) => !item.read).length, items };
      });
      try {
        await markNotificationsReadApi(keys);
        window.dispatchEvent(new Event(CHANGED));
      } catch (err) {
        console.error('mark notifications read failed', err);
        void refresh();
      }
    },
    [refresh],
  );

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30000);
    window.addEventListener('focus', refresh);
    window.addEventListener(CHANGED, refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener(CHANGED, refresh);
    };
  }, [refresh]);

  return { ...data, refresh, markRead, error };
}
