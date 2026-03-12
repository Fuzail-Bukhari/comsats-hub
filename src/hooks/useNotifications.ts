import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../components/AuthContext';
import { NotificationWithState } from '../interface/notification';
import { logger } from '../utils/logger';

export const formatNotificationTime = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);

  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;

  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;

  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;

  return new Date(dateStr).toLocaleDateString();
};

export const useNotifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationWithState[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchNotifications = useCallback(async () => {
    if (!user?.id) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [
        { data: userSpecificData, error: userError },
        { data: globalData, error: globalError },
        { data: userNotificationStates, error: statesError },
      ] = await Promise.all([
        supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('notifications').select('*').eq('is_global', true).order('created_at', { ascending: false }),
        supabase.from('user_notifications').select('*').eq('user_id', user.id),
      ]);

      if (userError) throw userError;
      if (globalError) throw globalError;
      if (statesError) throw statesError;

      const stateMap = new Map<string, { is_read: boolean; is_dismissed: boolean; id: string }>();

      (userNotificationStates || []).forEach(
        (state: { notification_id: string; is_read: boolean; is_dismissed: boolean; id: string }) => {
          stateMap.set(state.notification_id, {
            is_read: state.is_read,
            is_dismissed: state.is_dismissed,
            id: state.id,
          });
        },
      );

      const combined = [...(userSpecificData || []), ...(globalData || [])];
      const processed: NotificationWithState[] = combined
        .filter((notification, index, source) => index === source.findIndex((item) => item.id === notification.id))
        .map((notification) => {
          const state = stateMap.get(notification.id);

          return {
            ...notification,
            is_read: state?.is_read ?? false,
            is_dismissed: state?.is_dismissed ?? false,
            user_notification_id: state?.id,
          };
        })
        .filter((notification) => !notification.is_dismissed)
        .sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime());

      setNotifications(processed);
    } catch (err) {
      logger.error('Error fetching notifications:', err);
      setError(err instanceof Error ? err : new Error('Failed to load notifications'));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAsRead = useCallback(
    async (notificationId: string, userNotificationId?: string) => {
      if (!user?.id) return;

      try {
        if (userNotificationId) {
          const { error: updateError } = await supabase
            .from('user_notifications')
            .update({ is_read: true, updated_at: new Date().toISOString() })
            .eq('id', userNotificationId);

          if (updateError) throw updateError;
        } else {
          const { error: upsertError } = await supabase.from('user_notifications').upsert(
            {
              user_id: user.id,
              notification_id: notificationId,
              is_read: true,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,notification_id' },
          );

          if (upsertError) throw upsertError;
        }

        setNotifications((prev) =>
          prev.map((notification) =>
            notification.id === notificationId ? { ...notification, is_read: true } : notification,
          ),
        );
      } catch (err) {
        logger.error('Error marking notification as read:', err);
        setError(err instanceof Error ? err : new Error('Failed to update notification'));
      }
    },
    [user?.id],
  );

  const markAllAsRead = useCallback(async () => {
    if (!user?.id) return;

    try {
      const unreadNotifications = notifications.filter((notification) => !notification.is_read);

      if (!unreadNotifications.length) return;

      const updates: PromiseLike<unknown>[] = [];
      const upsertData: { user_id: string; notification_id: string; is_read: boolean; updated_at: string }[] = [];

      for (const notification of unreadNotifications) {
        if (notification.user_notification_id) {
          updates.push(
            supabase
              .from('user_notifications')
              .update({ is_read: true, updated_at: new Date().toISOString() })
              .eq('id', notification.user_notification_id),
          );
        } else {
          upsertData.push({
            user_id: user.id,
            notification_id: notification.id,
            is_read: true,
            updated_at: new Date().toISOString(),
          });
        }
      }

      if (upsertData.length) {
        updates.push(supabase.from('user_notifications').upsert(upsertData, { onConflict: 'user_id,notification_id' }));
      }

      await Promise.all(updates);
      setNotifications((prev) => prev.map((notification) => ({ ...notification, is_read: true })));
    } catch (err) {
      logger.error('Error marking all notifications as read:', err);
      setError(err instanceof Error ? err : new Error('Failed to update notifications'));
    }
  }, [notifications, user?.id]);

  const dismissNotification = useCallback(
    async (notificationId: string, userNotificationId?: string) => {
      if (!user?.id) return;

      try {
        if (userNotificationId) {
          const { error: updateError } = await supabase
            .from('user_notifications')
            .update({ is_dismissed: true, updated_at: new Date().toISOString() })
            .eq('id', userNotificationId);

          if (updateError) throw updateError;
        } else {
          const { error: upsertError } = await supabase.from('user_notifications').upsert(
            {
              user_id: user.id,
              notification_id: notificationId,
              is_dismissed: true,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,notification_id' },
          );

          if (upsertError) throw upsertError;
        }

        setNotifications((prev) => prev.filter((notification) => notification.id !== notificationId));
      } catch (err) {
        logger.error('Error dismissing notification:', err);
        setError(err instanceof Error ? err : new Error('Failed to dismiss notification'));
      }
    },
    [user?.id],
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    notifications,
    loading,
    error,
    unreadCount: notifications.filter((notification) => !notification.is_read).length,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    dismissNotification,
    clearError,
  };
};