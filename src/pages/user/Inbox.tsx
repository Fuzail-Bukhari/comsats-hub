import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../stores/authStore';
import { Message, Notification, InboxStats } from '../../interface/inbox';
import { 
  FaInbox, 
  FaBell, 
  FaEnvelope, 
  FaEnvelopeOpen, 
  FaUser, 
  FaGraduationCap, 
  FaCog, 
  FaUsers, 
  FaShieldAlt,
  FaPlus,
  FaSearch,
  FaTrash,
  FaReply,
  FaExternalLinkAlt
} from 'react-icons/fa';
import { FiCheck, FiX, FiSend } from 'react-icons/fi';
import { logger } from '../../utils/logger';

const Inbox: React.FC = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'messages' | 'notifications'>('messages');
  const [messages, setMessages] = useState<Message[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [stats, setStats] = useState<InboxStats>({
    total_messages: 0,
    unread_messages: 0,
    total_notifications: 0,
    unread_notifications: 0
  });
  const [loading, setLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [showCompose, setShowCompose] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'unread' | 'read'>('all');

  // Fetch messages
  const fetchMessages = async () => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!messages_sender_id_fkey(full_name, avatar_url)
        `)
        .eq('recipient_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMessages(data || []);
    } catch (err) {
      logger.error('Error fetching messages:', err);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (err) {
      logger.error('Error fetching notifications:', err);
    }
  };

  // Calculate stats
  const calculateStats = () => {
    const stats: InboxStats = {
      total_messages: messages.length,
      unread_messages: messages.filter(m => !m.is_read).length,
      total_notifications: notifications.length,
      unread_notifications: notifications.filter(n => !n.is_read).length
    };
    setStats(stats);
  };

  // Mark message as read
  const markMessageAsRead = async (messageId: string) => {
    try {
      const { error } = await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('id', messageId);

      if (error) throw error;
      
      setMessages(prev => 
        prev.map(msg => 
          msg.id === messageId ? { ...msg, is_read: true } : msg
        )
      );
    } catch (err) {
      logger.error('Error marking message as read:', err);
    }
  };

  // Mark notification as read
  const markNotificationAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      if (error) throw error;
      
      setNotifications(prev => 
        prev.map(notif => 
          notif.id === notificationId ? { ...notif, is_read: true } : notif
        )
      );
    } catch (err) {
      logger.error('Error marking notification as read:', err);
    }
  };

  // Delete message
  const deleteMessage = async (messageId: string) => {
    try {
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);

      if (error) throw error;
      
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
      setSelectedMessage(null);
    } catch (err) {
      logger.error('Error deleting message:', err);
    }
  };

  // Delete notification
  const deleteNotification = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw error;
      
      setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
    } catch (err) {
      logger.error('Error deleting notification:', err);
    }
  };

  // Filter messages/notifications
  const filteredMessages = messages.filter(msg => {
    const matchesSearch = msg.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         msg.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         msg.sender?.full_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterType === 'all' || 
                         (filterType === 'unread' && !msg.is_read) ||
                         (filterType === 'read' && msg.is_read);
    
    return matchesSearch && matchesFilter;
  });

  const filteredNotifications = notifications.filter(notif => {
    const matchesSearch = notif.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         notif.content.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterType === 'all' || 
                         (filterType === 'unread' && !notif.is_read) ||
                         (filterType === 'read' && notif.is_read);
    
    return matchesSearch && matchesFilter;
  });

  // Get notification icon
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'system': return <FaCog className="text-gray-500" />;
      case 'security': return <FaShieldAlt className="text-red-500" />;
      case 'message': return <FaEnvelope className="text-blue-500" />;
      case 'update': return <FaBell className="text-green-500" />;
      case 'achievement': return <FaGraduationCap className="text-purple-500" />;
      default: return <FaBell className="text-gray-500" />;
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchMessages();
      fetchNotifications();
    }
  }, [user?.id]);

  useEffect(() => {
    calculateStats();
  }, [messages, notifications]);

  useEffect(() => {
    setLoading(false);
  }, [messages, notifications]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8"
        >
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
              Inbox
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Messages and notifications
            </p>
          </div>
          <button
            onClick={() => setShowCompose(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
          >
            <FaPlus /> New Message
          </button>
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8"
        >
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Messages</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total_messages}</p>
              </div>
              <FaEnvelope className="text-indigo-500 text-2xl" />
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Unread Messages</p>
                <p className="text-2xl font-bold text-orange-600">{stats.unread_messages}</p>
              </div>
              <FaEnvelopeOpen className="text-orange-500 text-2xl" />
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Notifications</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total_notifications}</p>
              </div>
              <FaBell className="text-purple-500 text-2xl" />
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Unread Notifications</p>
                <p className="text-2xl font-bold text-red-600">{stats.unread_notifications}</p>
              </div>
              <FaBell className="text-red-500 text-2xl" />
            </div>
          </div>
        </motion.div>

        {/* Main Content */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden"
        >
          {/* Tabs */}
          <div className="flex border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setActiveTab('messages')}
              className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
                activeTab === 'messages'
                  ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <FaInbox className="inline mr-2" />
              Messages ({stats.unread_messages})
            </button>
            <button
              onClick={() => setActiveTab('notifications')}
              className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
                activeTab === 'notifications'
                  ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <FaBell className="inline mr-2" />
              Notifications ({stats.unread_notifications})
            </button>
          </div>

          {/* Search and Filter */}
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search messages and notifications..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as 'all' | 'unread' | 'read')}
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="all">All</option>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
              </select>
            </div>
          </div>

          {/* Content */}
          <div className="flex h-[600px]">
            {/* List Panel */}
            <div className={`${selectedMessage ? 'w-1/3' : 'w-full'} border-r border-gray-200 dark:border-gray-700 overflow-y-auto`}>
              {activeTab === 'messages' ? (
                <div className="space-y-1">
                  {filteredMessages.length === 0 ? (
                    <div className="text-center py-12">
                      <FaInbox className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                      <p className="text-gray-600 dark:text-gray-400">No messages found</p>
                    </div>
                  ) : (
                    filteredMessages.map((message) => (
                      <motion.div
                        key={message.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`p-4 cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50 ${
                          !message.is_read ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                        } ${selectedMessage?.id === message.id ? 'bg-indigo-50 dark:bg-indigo-900/20' : ''}`}
                        onClick={() => {
                          setSelectedMessage(message);
                          if (!message.is_read) {
                            markMessageAsRead(message.id);
                          }
                        }}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              {message.sender?.avatar_url ? (
                                <img
                                  src={message.sender.avatar_url}
                                  alt={message.sender.full_name}
                                  className="w-8 h-8 rounded-full object-cover"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                                  <FaUser className="text-indigo-500 text-sm" />
                                </div>
                              )}
                              <p className="font-medium text-gray-900 dark:text-white truncate">
                                {message.sender?.full_name || 'Unknown'}
                              </p>
                              {!message.is_read && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              )}
                            </div>
                            <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-1 truncate">
                              {message.subject}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              {message.content}
                            </p>
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                            {new Date(message.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredNotifications.length === 0 ? (
                    <div className="text-center py-12">
                      <FaBell className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                      <p className="text-gray-600 dark:text-gray-400">No notifications found</p>
                    </div>
                  ) : (
                    filteredNotifications.map((notification) => (
                      <motion.div
                        key={notification.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`p-4 transition-colors ${
                          !notification.is_read ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              {getNotificationIcon(notification.type)}
                              <span className={`px-2 py-1 text-xs rounded-full ${
                                notification.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                                notification.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                                notification.priority === 'normal' ? 'bg-blue-100 text-blue-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {notification.priority}
                              </span>
                              {!notification.is_read && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              )}
                            </div>
                            <p className="font-medium text-gray-900 dark:text-white mb-1">
                              {notification.title}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                              {notification.content}
                            </p>
                            <div className="flex items-center gap-4">
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                {new Date(notification.created_at).toLocaleDateString()}
                              </span>
                              {notification.action_url && (
                                <a
                                  href={notification.action_url}
                                  className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                                >
                                  View
                                  <FaExternalLinkAlt />
                                </a>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {!notification.is_read && (
                              <button
                                onClick={() => markNotificationAsRead(notification.id)}
                                className="text-indigo-600 hover:text-indigo-800 p-1"
                                title="Mark as read"
                              >
                                <FiCheck />
                              </button>
                            )}
                            <button
                              onClick={() => deleteNotification(notification.id)}
                              className="text-red-600 hover:text-red-800 p-1"
                              title="Delete"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Message Detail Panel */}
            {selectedMessage && (
              <div className="w-2/3 flex flex-col">
                <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {selectedMessage.subject}
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setShowCompose(true)}
                        className="flex items-center gap-1 px-3 py-1 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
                      >
                        <FaReply /> Reply
                      </button>
                      <button
                        onClick={() => deleteMessage(selectedMessage.id)}
                        className="flex items-center gap-1 px-3 py-1 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                      >
                        <FaTrash /> Delete
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 mb-4">
                    {selectedMessage.sender?.avatar_url ? (
                      <img
                        src={selectedMessage.sender.avatar_url}
                        alt={selectedMessage.sender.full_name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                        <FaUser className="text-indigo-500" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {selectedMessage.sender?.full_name || 'Unknown'}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {new Date(selectedMessage.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                      selectedMessage.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                      selectedMessage.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                      selectedMessage.priority === 'normal' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedMessage.priority} priority
                    </span>
                  </div>
                </div>
                
                <div className="flex-1 p-6 overflow-y-auto">
                  <div className="prose dark:prose-invert max-w-none">
                    <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                      {selectedMessage.content}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Compose Message Modal */}
      <AnimatePresence>
        {showCompose && (
          <ComposeMessage
            onClose={() => setShowCompose(false)}
            onSend={fetchMessages}
            replyTo={selectedMessage}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Compose Message Component
const ComposeMessage: React.FC<{
  onClose: () => void;
  onSend: () => void;
  replyTo?: Message | null;
}> = ({ onClose, onSend, replyTo }) => {
  const { user } = useAuthStore();
  const [formData, setFormData] = useState({
    recipient_id: '',
    subject: replyTo ? `Re: ${replyTo.subject}` : '',
    content: '',
    priority: 'normal' as Message['priority']
  });
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch users for recipient selection
  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, avatar_url')
        .neq('id', user?.id)
        .order('full_name');

      if (error) throw error;
      setUsers(data || []);
    } catch (err) {
      logger.error('Error fetching users:', err);
    }
  };

  // Send message
  const handleSend = async () => {
    if (!formData.recipient_id || !formData.subject || !formData.content) {
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from('messages').insert({
        sender_id: user?.id,
        recipient_id: formData.recipient_id,
        subject: formData.subject,
        content: formData.content,
        priority: formData.priority,
        is_read: false
      });

      if (error) throw error;

      onSend();
      onClose();
    } catch (err) {
      logger.error('Error sending message:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    if (replyTo) {
      setFormData(prev => ({
        ...prev,
        recipient_id: replyTo.sender_id
      }));
    }
  }, [replyTo]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700"
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              {replyTo ? 'Reply to Message' : 'Compose New Message'}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
            >
              <FiX className="h-6 w-6" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                To
              </label>
              <select
                value={formData.recipient_id}
                onChange={(e) => setFormData({ ...formData, recipient_id: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                disabled={!!replyTo}
              >
                <option value="">Select recipient</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.full_name} ({user.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Subject
              </label>
              <input
                type="text"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Enter subject"
              />
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as Message['priority'] })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Message
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows={8}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Enter your message..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSend}
              disabled={loading || !formData.recipient_id || !formData.subject || !formData.content}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Sending...
                </>
              ) : (
                <>
                  <FiSend /> Send Message
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Inbox;
