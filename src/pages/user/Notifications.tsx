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
    accent: 'text-gray-500',
    chip: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  },
  security: {
    Icon: FaShieldAlt,
    accent: 'text-red-500',
    chip: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
  },
  update: {
    Icon: FaInfoCircle,
    accent: 'text-blue-500',
    chip: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200',
  },
  achievement: {
    Icon: FaGraduationCap,
    accent: 'text-emerald-500',
    chip: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200',
  },
};

const priorityChip: Record<string, string> = {
  low: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  normal: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  high: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
  urgent: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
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
    accent: 'text-gray-500',
    chip: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  };

  return (
    <div
      className={`group grid grid-cols-1 gap-4 px-5 py-4 transition-colors md:grid-cols-[auto,1fr,auto] ${
        notification.is_read
          ? 'bg-white dark:bg-gray-900'
          : 'bg-blue-50 dark:bg-gray-800'
      } hover:bg-gray-50 dark:hover:bg-gray-800`}
    >
      <div className="flex items-start gap-3">
        <div className="pt-1">
          <span
            className={`block h-2.5 w-2.5 rounded-full ${notification.is_read ? 'bg-transparent' : 'bg-sky-500'}`}
            aria-hidden="true"
          />
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
          <config.Icon className={`h-4 w-4 ${config.accent}`} />
        </div>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className={`text-sm text-gray-900 dark:text-white ${notification.is_read ? 'font-medium' : 'font-semibold'}`}>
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

        <p className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-300">{notification.content}</p>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
          <span>{formatNotificationTime(notification.created_at)}</span>
          {notification.action_url && (
            <a
              href={notification.action_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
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
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:border-sky-300 hover:text-sky-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-sky-700 dark:hover:text-sky-300"
          >
            <FiCheck className="h-3.5 w-3.5" />
            Done
          </button>
        )}
        <button
          onClick={onDismiss}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:border-rose-300 hover:text-rose-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-rose-700 dark:hover:text-rose-300"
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
        className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white px-6 py-6 dark:border-gray-800 dark:bg-gray-900"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:border-blue-800 dark:bg-blue-900 dark:text-blue-200">
              <FiInbox className="h-3.5 w-3.5" />
              Notifications Inbox
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">Notifications</h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-600 dark:text-gray-400">
              A single queue for system updates, security alerts, and anything that still needs your attention.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => {
                clearError();
                fetchNotifications();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-gray-600 dark:hover:bg-gray-800"
            >
              <FiRefreshCw className="h-4 w-4" />
            </button>
            <button
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
            >
              <FiCheck className="h-4 w-4" />
              Mark all as read
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 dark:border-gray-800 dark:bg-gray-800">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Unread</p>
            <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{unreadCount}</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 dark:border-gray-800 dark:bg-gray-800">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Important</p>
            <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{importantCount}</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 dark:border-gray-800 dark:bg-gray-800">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Inbox Size</p>
            <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{notifications.length}</p>
          </div>
        </div>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
      >
        <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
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
                        ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                    }`}
                  >
                    {item.label}
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        filter === item.id
                          ? 'bg-gray-800 text-white dark:bg-gray-900 dark:text-white'
                          : 'bg-white text-gray-600 dark:bg-gray-900 dark:text-gray-300'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">{activeDescription}</p>
          </div>
        </div>

        {error && (
          <div className="border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-900 dark:text-red-200">
            {error.message}
          </div>
        )}

        {loading ? (
          <div className="space-y-0">
            {[...Array(5)].map((_, index) => (
              <div key={index} className="border-b border-gray-200 px-5 py-4 last:border-b-0 dark:border-gray-800">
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
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
              <FaBell className="h-6 w-6 text-gray-400 dark:text-gray-500" />
            </div>
            <h2 className="mt-5 text-lg font-semibold text-gray-900 dark:text-white">Nothing here right now</h2>
            <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
              {filter === 'unread'
                ? 'You are caught up. New unread notifications will show up here.'
                : filter === 'important'
                  ? 'No high-priority items are waiting in your inbox.'
                  : 'Your notifications inbox is empty.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-800">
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