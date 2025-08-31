import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { 
  FaBell,
  FaInfoCircle,
  FaCog,
  FaShieldAlt,
  FaGraduationCap,
  FaTrash,
} from 'react-icons/fa';
import { FiX, FiCheck } from 'react-icons/fi';
import { logger } from '../utils/logger';
import { NotificationWithState } from '../interface/notification';

interface NotificationsPanelProps {
  className?: string;
}

const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ className = '' }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationWithState[]>([]);
  const [_, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      // First, get user-specific notifications
      const { data: userSpecificData, error: userError } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (userError) throw userError;

      // Then, get global notifications
      const { data: globalData, error: globalError } = await supabase
        .from('notifications')
        .select('*')
        .eq('is_global', true)
        .order('created_at', { ascending: false });

      if (globalError) throw globalError;

      // Fetch user notification states
      const { data: userNotificationStates, error: statesError } = await supabase
        .from('user_notifications')
        .select('*')
        .eq('user_id', user?.id);

      if (statesError) throw statesError;

      // Combine and process notifications
      const combinedNotifications = [...(userSpecificData || []), ...(globalData || [])];
      
      // Create map for quick lookup of user notification states
      const stateMap = new Map();
      (userNotificationStates || []).forEach(state => {
        stateMap.set(state.notification_id, {
          is_read: state.is_read,
          is_dismissed: state.is_dismissed,
          id: state.id
        });
      });

      // Merge notification data with user state
      const processedNotifications: NotificationWithState[] = combinedNotifications
        .filter((notification, index, self) => 
          // Deduplicate notifications (in case a notification appears in both global and user-specific)
          index === self.findIndex(n => n.id === notification.id)
        )
        .map(notification => {
          const state = stateMap.get(notification.id);
          return {
            ...notification,
            is_read: state ? state.is_read : false,
            is_dismissed: state ? state.is_dismissed : false,
            user_notification_id: state ? state.id : undefined
          };
        })
        .filter(notification => !notification.is_dismissed) // Filter out dismissed notifications
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      setNotifications(processedNotifications);
    } catch (err) {
      logger.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  // Mark notification as read
  const markAsRead = async (notificationId: string, userNotificationId?: string) => {
    try {
      if (userNotificationId) {
        // Update existing user notification state
        const { error } = await supabase
          .from('user_notifications')
          .update({ is_read: true, updated_at: new Date().toISOString() })
          .eq('id', userNotificationId);

        if (error) throw error;
      } else {
        // Create new user notification state record or update existing one
        const { error } = await supabase
          .from('user_notifications')
          .upsert({
            user_id: user?.id,
            notification_id: notificationId,
            is_read: true,
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'user_id,notification_id'
          });

        if (error) throw error;
      }
      
      // Update local state
      setNotifications(prev => 
        prev.map(notif => 
          notif.id === notificationId ? { ...notif, is_read: true } : notif
        )
      );
    } catch (err) {
      logger.error('Error marking notification as read:', err);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      const unreadNotifications = notifications.filter(n => !n.is_read);
      
      if (unreadNotifications.length === 0) return;

      const updatePromises = [];
      const upsertData = [];

      // Process each unread notification
      for (const notification of unreadNotifications) {
        if (notification.user_notification_id) {
          // Update existing records
          updatePromises.push(
            supabase
              .from('user_notifications')
              .update({ is_read: true, updated_at: new Date().toISOString() })
              .eq('id', notification.user_notification_id)
          );
        } else {
          // Upsert new records
          upsertData.push({
            user_id: user?.id,
            notification_id: notification.id,
            is_read: true,
            updated_at: new Date().toISOString()
          });
        }
      }

      // Upsert in bulk if needed
      if (upsertData.length > 0) {
        updatePromises.push(
          supabase
            .from('user_notifications')
            .upsert(upsertData, {
              onConflict: 'user_id,notification_id'
            })
        );
      }

      // Wait for all updates to complete
      await Promise.all(updatePromises);
      
      // Update local state
      setNotifications(prev => 
        prev.map(notif => ({ ...notif, is_read: true }))
      );
    } catch (err) {
      logger.error('Error marking all notifications as read:', err);
    }
  };

  // Dismiss notification
  const dismissNotification = async (notificationId: string, userNotificationId?: string) => {
    try {
      if (userNotificationId) {
        // Update existing user notification state
        const { error } = await supabase
          .from('user_notifications')
          .update({ is_dismissed: true, updated_at: new Date().toISOString() })
          .eq('id', userNotificationId);

        if (error) throw error;
      } else {
        // Create new user notification state record or update existing one
        const { error } = await supabase
          .from('user_notifications')
          .upsert({
            user_id: user?.id,
            notification_id: notificationId,
            is_dismissed: true,
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'user_id,notification_id'
          });

        if (error) throw error;
      }
      
      // Update local state by removing the notification from the list
      setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
    } catch (err) {
      logger.error('Error dismissing notification:', err);
    }
  };

  // Get notification icon
  const getNotificationIcon = (type: string, priority: string) => {
    let iconClass = '';
    let Icon = FaBell;

    switch (type) {
      case 'system':
        Icon = FaCog;
        iconClass = 'text-blue-500';
        break;
      case 'security':
        Icon = FaShieldAlt;
        iconClass = 'text-red-500';
        break;
      case 'update':
        Icon = FaInfoCircle;
        iconClass = 'text-green-500';
        break;
      case 'achievement':
        Icon = FaGraduationCap;
        iconClass = 'text-purple-500';
        break;
      default:
        Icon = FaBell;
        iconClass = 'text-gray-500';
    }

    if (priority === 'urgent') iconClass = 'text-red-600';
    else if (priority === 'high') iconClass = 'text-orange-500';

    return <Icon className={iconClass} />;
  };

  // Get priority color
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300';
      case 'normal': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'low': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchNotifications();
    }
  }, [user?.id]);

  const filteredNotifications = notifications.filter(notif => 
    filter === 'all' || (filter === 'unread' && !notif.is_read)
  );

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className={`${className} relative`}>
      {/* Notification Bell */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
      >
        <FaBell className="h-6 w-6" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notifications Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className="absolute right-0 mt-2 w-96 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50"
          >
            {/* Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Notifications
                </h3>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                >
                  <FiX className="h-5 w-5" />
                </button>
              </div>
              
              {/* Controls */}
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setFilter('all')}
                    className={`px-3 py-1 text-sm rounded-md transition-colors ${
                      filter === 'all' 
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' 
                        : 'text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setFilter('unread')}
                    className={`px-3 py-1 text-sm rounded-md transition-colors ${
                      filter === 'unread' 
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' 
                        : 'text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
                    }`}
                  >
                    Unread ({unreadCount})
                  </button>
                </div>
                
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-sm text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                  >
                    Mark all read
                  </button>
                )}
              </div>
            </div>

            {/* Notifications List */}
            <div className="max-h-96 overflow-y-auto">
              {filteredNotifications.length === 0 ? (
                <div className="text-center py-8">
                  <FaBell className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">
                    {filter === 'unread' ? 'No unread notifications' : 'No notifications'}
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredNotifications.map((notification) => (
                    <motion.div
                      key={notification.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${
                        !notification.is_read ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3 flex-1">
                          <div className="flex-shrink-0 mt-1">
                            {getNotificationIcon(notification.type, notification.priority)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-gray-900 dark:text-white truncate">
                                {notification.title}
                              </h4>
                              <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(notification.priority)}`}>
                                {notification.priority}
                              </span>
                              {!notification.is_read && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0"></div>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                              {notification.content}
                            </p>
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                {new Date(notification.created_at).toLocaleDateString()}
                              </span>
                              {notification.action_url && (
                                <a
                                  href={notification.action_url}
                                  className="text-xs text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  View
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-1 ml-2">
                          {!notification.is_read && (
                            <button
                              onClick={() => markAsRead(notification.id, notification.user_notification_id)}
                              className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 p-1 transition-colors"
                              title="Mark as read"
                            >
                              <FiCheck className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => dismissNotification(notification.id, notification.user_notification_id)}
                            className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 p-1 transition-colors"
                            title="Dismiss"
                          >
                            <FaTrash className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationsPanel;
