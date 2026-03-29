import React, { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FaBell,
  FaCog,
  FaGraduationCap,
  FaInfoCircle,
  FaShieldAlt,
} from 'react-icons/fa';
import { FiCheck, FiExternalLink, FiInbox, FiRefreshCw, FiTrash2 } from 'react-icons/fi';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { NotificationWithState } from '../../interface/notification';
import { formatNotificationTime, useNotifications } from '../../hooks/useNotifications';

type InboxFilter = 'all' | 'unread' | 'important';

const typeConfig: Record<string, { Icon: React.ComponentType<{ className?: string }>; accent: string; chip: string }> = {
  system: {
    Icon: FaCog,
    accent: 'text-text-secondary',
    chip: 'bg-bg-secondary text-text-secondary',
  },
  security: {
    Icon: FaShieldAlt,
    accent: 'text-status-error-text',
    chip: 'bg-status-error-bg text-status-error-text',
  },
  update: {
    Icon: FaInfoCircle,
    accent: 'text-accent',
    chip: 'bg-accent-transparent text-accent',
  },
  achievement: {
    Icon: FaGraduationCap,
    accent: 'text-status-success-text',
    chip: 'bg-status-success-bg text-status-success-text',
  },
};

const priorityChip: Record<string, string> = {
  low: 'bg-bg-secondary text-text-secondary',
  normal: 'bg-bg-secondary text-text-secondary',
  high: 'bg-status-warning-bg text-status-warning-text',
  urgent: 'bg-status-error-bg text-status-error-text',
};

const filterConfig: { id: InboxFilter; label: string; description: string }[] = [
  { id: 'all', label: 'Inbox', description: 'Everything still in your queue' },
  { id: 'unread', label: 'Unread', description: 'Items you have not reviewed yet' },
  { id: 'important', label: 'Important', description: 'High-priority updates and alerts' },
];

const NotificationRow = ({
  notification,
  onMarkAsRead,
  onDismiss,
}: {
  notification: NotificationWithState;
  onMarkAsRead: () => void;
  onDismiss: () => void;
}) => {
  const config = typeConfig[notification.type] ?? {
    Icon: FaBell,
    accent: 'text-text-secondary',
    chip: 'bg-bg-secondary text-text-secondary',
  };

  return (
    <div
      className={`group grid grid-cols-1 gap-4 px-5 py-4 transition-colors md:grid-cols-[auto,1fr,auto] ${
        notification.is_read
          ? 'bg-bg-primary'
          : 'bg-accent-transparent'
      } hover:bg-bg-secondary`}
    >
      <div className="flex items-start gap-3">
        <div className="pt-1">
          <span
            className={`block h-2.5 w-2.5 rounded-full ${notification.is_read ? 'bg-transparent' : 'bg-accent'}`}
            aria-hidden="true"
          />
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-bg-secondary">
          <config.Icon className={`h-4 w-4 ${config.accent}`} />
        </div>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className={`text-sm text-text-primary ${notification.is_read ? 'font-medium' : 'font-semibold'}`}>
            {notification.title}
          </h2>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${config.chip}`}>
            {notification.type}
          </span>
          {(notification.priority === 'high' || notification.priority === 'urgent') && (
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${priorityChip[notification.priority]}`}>
              {notification.priority}
            </span>
          )}
        </div>

        <p className="mt-1 text-sm leading-6 text-text-secondary">{notification.content}</p>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-text-secondary">
          <span>{formatNotificationTime(notification.created_at)}</span>
          {notification.action_url && (
            <a
              href={notification.action_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-accent transition-colors hover:text-accent-hover"
            >
              Open details
              <FiExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      <div className="flex items-start gap-2 md:justify-end">
        {!notification.is_read && (
          <button
            onClick={onMarkAsRead}
            className="inline-flex items-center gap-2 rounded-lg border border-bg-tertiary bg-bg-primary px-3 py-2 text-xs font-medium text-text-primary transition-colors hover:border-accent hover:text-accent"
          >
            <FiCheck className="h-3.5 w-3.5" />
            Done
          </button>
        )}
        <button
          onClick={onDismiss}
          className="inline-flex items-center gap-2 rounded-lg border border-bg-tertiary bg-bg-primary px-3 py-2 text-xs font-medium text-text-primary transition-colors hover:border-status-error-text hover:text-status-error-text"
        >
          <FiTrash2 className="h-3.5 w-3.5" />
          Archive
        </button>
      </div>
    </div>
  );
};

const UserNotifications = () => {
  const { handleError } = useOutletContext<{ handleError: (error: unknown) => Promise<void> }>();
  const [filter, setFilter] = useState<InboxFilter>('all');
  const {
    notifications,
    loading,
    error,
    unreadCount,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    dismissNotification,
    clearError,
  } = useNotifications();

  useEffect(() => {
    if (error) {
      handleError(error);
    }
  }, [error, handleError]);

  const importantCount = useMemo(
    () => notifications.filter((notification) => notification.priority === 'high' || notification.priority === 'urgent').length,
    [notifications],
  );

  const filteredNotifications = useMemo(() => {
    if (filter === 'unread') {
      return notifications.filter((notification) => !notification.is_read);
    }

    if (filter === 'important') {
      return notifications.filter(
        (notification) => notification.priority === 'high' || notification.priority === 'urgent',
      );
    }

    return notifications;
  }, [filter, notifications]);

  const activeDescription = filterConfig.find((item) => item.id === filter)?.description;

  return (
    <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-6">
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 rounded-2xl border border-bg-tertiary bg-bg-primary px-6 py-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent bg-accent-transparent px-3 py-1 text-xs font-medium text-accent">
              <FiInbox className="h-3.5 w-3.5" />
              Notifications Inbox
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-text-primary">Notifications</h1>
            <p className="mt-2 max-w-2xl text-sm text-text-secondary">
              A single queue for system updates, security alerts, and anything that still needs your attention.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => {
                clearError();
                fetchNotifications();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:border-accent hover:bg-bg-secondary"
            >
              <FiRefreshCw className="h-4 w-4" />
            </button>
            <button
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-text-tertiary transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-bg-tertiary disabled:text-text-secondary"
            >
              <FiCheck className="h-4 w-4" />
              Mark all as read
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-bg-tertiary bg-bg-secondary px-4 py-4">
            <p className="text-xs font-medium uppercase tracking-wide text-text-secondary">Unread</p>
            <p className="mt-2 text-2xl font-semibold text-text-primary">{unreadCount}</p>
          </div>
          <div className="rounded-xl border border-bg-tertiary bg-bg-secondary px-4 py-4">
            <p className="text-xs font-medium uppercase tracking-wide text-text-secondary">Important</p>
            <p className="mt-2 text-2xl font-semibold text-text-primary">{importantCount}</p>
          </div>
          <div className="rounded-xl border border-bg-tertiary bg-bg-secondary px-4 py-4">
            <p className="text-xs font-medium uppercase tracking-wide text-text-secondary">Inbox Size</p>
            <p className="mt-2 text-2xl font-semibold text-text-primary">{notifications.length}</p>
          </div>
        </div>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="overflow-hidden rounded-2xl border border-bg-tertiary bg-bg-primary"
      >
        <div className="border-b border-bg-tertiary px-5 py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {filterConfig.map((item) => {
                const count = item.id === 'all' ? notifications.length : item.id === 'unread' ? unreadCount : importantCount;

                return (
                  <button
                    key={item.id}
                    onClick={() => setFilter(item.id)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                      filter === item.id
                        ? 'bg-accent text-text-tertiary'
                        : 'bg-bg-secondary text-text-primary hover:bg-bg-tertiary'
                    }`}
                  >
                    {item.label}
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        filter === item.id
                          ? 'bg-accent-active text-white'
                          : 'bg-bg-primary text-text-secondary'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-sm text-text-secondary">{activeDescription}</p>
          </div>
        </div>

        {error && (
          <div className="border-b border-status-error-text bg-status-error-bg px-5 py-3 text-sm text-status-error-text">
            {error.message}
          </div>
        )}

        {loading ? (
          <div className="space-y-0">
            {[...Array(5)].map((_, index) => (
              <div key={index} className="border-b border-bg-tertiary px-5 py-4 last:border-b-0">
                <div className="flex items-start gap-4">
                  <Skeleton circle height={40} width={40} />
                  <div className="flex-1">
                    <Skeleton height={16} width="35%" className="mb-2" />
                    <Skeleton height={14} width="90%" className="mb-2" />
                    <Skeleton height={14} width="60%" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-bg-secondary">
              <FaBell className="h-6 w-6 text-text-secondary" />
            </div>
            <h2 className="mt-5 text-lg font-semibold text-text-primary">Nothing here right now</h2>
            <p className="mt-2 max-w-md text-sm text-text-secondary">
              {filter === 'unread'
                ? 'You are caught up. New unread notifications will show up here.'
                : filter === 'important'
                  ? 'No high-priority items are waiting in your inbox.'
                  : 'Your notifications inbox is empty.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-bg-tertiary">
            {filteredNotifications.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onMarkAsRead={() => markAsRead(notification.id, notification.user_notification_id)}
                onDismiss={() => dismissNotification(notification.id, notification.user_notification_id)}
              />
            ))}
          </div>
        )}
      </motion.section>
    </div>
  );
};

export default UserNotifications;