import React, { useEffect, useRef, useState } from 'react';
import {
  FaBell,
  FaInfoCircle,
  FaCog,
  FaShieldAlt,
  FaGraduationCap,
} from 'react-icons/fa';
import { FiX, FiCheck, FiTrash2 } from 'react-icons/fi';
import { formatNotificationTime, useNotifications } from '../hooks/useNotifications';

/* ── helpers ──────────────────────────────────────────────── */

const typeConfig: Record<string, { Icon: React.ComponentType<{ className?: string }>; accent: string }> = {
  system:      { Icon: FaCog,           accent: 'text-blue-500'   },
  security:    { Icon: FaShieldAlt,     accent: 'text-red-500'    },
  update:      { Icon: FaInfoCircle,    accent: 'text-green-500'  },
  achievement: { Icon: FaGraduationCap, accent: 'text-purple-500' },
};

const typeBorderColor: Record<string, string> = {
  system:      'border-l-blue-500',
  security:    'border-l-red-500',
  update:      'border-l-green-500',
  achievement: 'border-l-purple-500',
};

/* ── component ────────────────────────────────────────────── */

interface NotificationsPanelProps {
  className?: string;
}

const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const panelRef = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount, markAsRead, markAllAsRead, dismissNotification } = useNotifications();

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    if (isOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  /* ── derived ─────────────────────────────────────────── */

  const filteredNotifications = notifications.filter(n => filter === 'all' || !n.is_read);

  /* ── render helpers ──────────────────────────────────── */

  const getIcon = (type: string) => {
    const cfg = typeConfig[type] ?? { Icon: FaBell, accent: 'text-text-secondary' };
    return <cfg.Icon className={`h-4 w-4 ${cfg.accent}`} />;
  };

  const getBorderColor = (type: string) => typeBorderColor[type] ?? 'border-l-bg-tertiary';

  /* ── render ──────────────────────────────────────────── */

  return (
    <div ref={panelRef} className={`${className} relative`}>
      {/* Bell trigger */}
      <button
        onClick={() => setIsOpen(o => !o)}
        className="relative p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-secondary transition-colors"
      >
        <FaBell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-accent text-white text-[10px] font-semibold rounded-full h-[18px] min-w-[18px] flex items-center justify-center px-1 leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-[360px] rounded-xl bg-bg-primary border border-bg-tertiary shadow-lg z-50 overflow-hidden transition-all">
          {/* Header */}
          <div className="px-4 py-3 border-b border-bg-tertiary">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-text-primary">Notifications</h3>
              <button onClick={() => setIsOpen(false)} className="p-1 rounded-md hover:bg-bg-secondary transition-colors text-text-secondary">
                <FiX className="h-4 w-4" />
              </button>
            </div>

            {/* Filter tabs + mark-all */}
            <div className="flex items-center justify-between mt-2.5">
              <div className="flex gap-1">
                {(['all', 'unread'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      filter === f
                        ? 'bg-accent/10 text-accent'
                        : 'text-text-secondary hover:text-text-primary hover:bg-bg-secondary'
                    }`}
                  >
                    {f === 'all' ? 'All' : `Unread (${unreadCount})`}
                  </button>
                ))}
              </div>
              {unreadCount > 0 && (
                <button onClick={markAllAsRead} className="text-xs font-medium text-accent hover:text-accent-hover transition-colors">
                  Mark all read
                </button>
              )}
            </div>
          </div>

          {/* List */}
          <div className="max-h-[380px] overflow-y-auto">
            {filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-text-secondary">
                <FaBell className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">{filter === 'unread' ? 'All caught up!' : 'No notifications yet'}</p>
              </div>
            ) : (
              <div>
                {filteredNotifications.map(n => (
                  <div
                    key={n.id}
                    className={`group relative border-l-[3px] ${getBorderColor(n.type)} px-4 py-3 transition-colors hover:bg-bg-secondary/60 ${
                      !n.is_read ? 'bg-accent/[0.04]' : ''
                    }`}
                  >
                    <div className="flex gap-3">
                      {/* Icon */}
                      <div className="flex-shrink-0 mt-0.5 h-7 w-7 rounded-full bg-bg-secondary flex items-center justify-center">
                        {getIcon(n.type)}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className={`text-[13px] leading-snug ${!n.is_read ? 'font-semibold text-text-primary' : 'font-medium text-text-primary'} line-clamp-1`}>
                            {n.title}
                          </h4>
                          <span className="flex-shrink-0 text-[11px] text-text-secondary whitespace-nowrap mt-px">
                            {formatNotificationTime(n.created_at)}
                          </span>
                        </div>

                        <p className="text-xs text-text-secondary mt-0.5 line-clamp-2 leading-relaxed">
                          {n.content}
                        </p>

                        {/* Bottom row: priority badge + action link */}
                        <div className="flex items-center gap-2 mt-1.5">
                          {n.priority !== 'normal' && n.priority !== 'low' && (
                            <span className={`inline-flex text-[10px] font-medium px-1.5 py-0.5 rounded ${
                              n.priority === 'urgent'
                                ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                                : 'bg-orange-500/10 text-orange-600 dark:text-orange-400'
                            }`}>
                              {n.priority}
                            </span>
                          )}
                          {n.action_url && (
                            <a
                              href={n.action_url}
                              className="text-[11px] font-medium text-accent hover:underline"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              View details
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Hover actions */}
                    <div className="absolute top-2 right-2 hidden group-hover:flex items-center gap-0.5 bg-bg-primary border border-bg-tertiary rounded-md shadow-sm px-0.5 py-0.5">
                      {!n.is_read && (
                        <button
                          onClick={() => markAsRead(n.id, n.user_notification_id)}
                          className="p-1 rounded text-accent hover:bg-accent/10 transition-colors"
                          title="Mark as read"
                        >
                          <FiCheck className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => dismissNotification(n.id, n.user_notification_id)}
                        className="p-1 rounded text-text-secondary hover:text-red-500 hover:bg-red-500/10 transition-colors"
                        title="Dismiss"
                      >
                        <FiTrash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Unread dot */}
                    {!n.is_read && (
                      <div className="absolute top-3.5 right-3 w-2 h-2 rounded-full bg-accent group-hover:hidden" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationsPanel;
