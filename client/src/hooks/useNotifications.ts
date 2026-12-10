import { useCallback, useEffect, useState } from 'react';
import { fetchNotifications, type NotificationsData } from '../utils/notificationsApi';

const EMPTY: NotificationsData = { count: 0, items: [] };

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

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  return { ...data, refresh, error };
}
