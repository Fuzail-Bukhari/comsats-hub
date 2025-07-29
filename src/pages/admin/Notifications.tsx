import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthContext';
import { 
  FaBell, 
  FaUsers, 
  FaPaperPlane, 
  FaInfoCircle,
  FaShieldAlt,
  FaCog,
  FaGraduationCap,
  FaSearch
} from 'react-icons/fa';
import { logger } from '../../utils/logger';

interface User {
  id: string;
  full_name: string;
  email: string;
  department?: string;
}

const AdminNotifications: React.FC = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    recipients: 'all' as 'all' | 'specific',
    selectedUsers: [] as string[],
    type: 'update' as 'system' | 'security' | 'update' | 'achievement',
    priority: 'normal' as 'low' | 'normal' | 'high' | 'urgent',
    title: '',
    content: '',
    action_url: '',
    is_global: false
  });

  // Fetch users for specific targeting
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, department')
        .eq('banned', false)
        .order('full_name');

      if (error) throw error;
      setUsers(data || []);
    } catch (err) {
      logger.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filter users based on search term
  const filteredUsers = users.filter(user => 
    user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.department && user.department.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Send notification
  const sendNotification = async () => {
    if (!formData.title.trim() || !formData.content.trim()) {
      alert('Please fill in title and content');
      return;
    }

    setSending(true);
    try {
      if (formData.recipients === 'all') {
        // Create a single global notification
        const { error } = await supabase
          .from('notifications')
          .insert({
            user_id: null, // null for global notifications
            type: formData.type,
            priority: formData.priority,
            title: formData.title,
            content: formData.content,
            action_url: formData.action_url || null,
            created_by: user?.id,
            is_global: true
          });

        if (error) throw error;
        
        alert('Global notification sent successfully!');
      } else {
        // Create individual notifications for selected users
        if (formData.selectedUsers.length === 0) {
          alert('Please select at least one recipient');
          return;
        }

        // Create notification for each recipient
        const notifications = formData.selectedUsers.map(userId => ({
          user_id: userId,
          type: formData.type,
          priority: formData.priority,
          title: formData.title,
          content: formData.content,
          action_url: formData.action_url || null,
          created_by: user?.id,
          is_global: false
        }));

        const { error } = await supabase
          .from('notifications')
          .insert(notifications);

        if (error) throw error;

        alert(`Notification sent to ${formData.selectedUsers.length} users successfully!`);
      }
      
      // Reset form
      setFormData({
        recipients: 'all',
        selectedUsers: [],
        type: 'update',
        priority: 'normal',
        title: '',
        content: '',
        action_url: '',
        is_global: false
      });
      setSearchTerm('');

    } catch (err) {
      logger.error('Error sending notification:', err);
      alert('Failed to send notification. Please try again.');
    } finally {
      setSending(false);
    }
  };

  // Get type icon
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'system': return <FaCog className="text-blue-500" />;
      case 'security': return <FaShieldAlt className="text-red-500" />;
      case 'update': return <FaInfoCircle className="text-green-500" />;
      case 'achievement': return <FaGraduationCap className="text-purple-500" />;
      default: return <FaBell className="text-gray-500" />;
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-950 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
            Send Notifications
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Send announcements and updates to students
          </p>
        </motion.div>

        {/* Notification Form */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6"
        >
          <div className="space-y-6">
            {/* Recipients */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                Recipients
              </label>
              <div className="space-y-3">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="recipients"
                    value="all"
                    checked={formData.recipients === 'all'}
                    onChange={(e) => setFormData({ ...formData, recipients: e.target.value as 'all' })}
                    className="mr-2"
                  />
                  <FaUsers className="mr-2 text-blue-500" />
                  All Users ({users.length} users)
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="recipients"
                    value="specific"
                    checked={formData.recipients === 'specific'}
                    onChange={(e) => setFormData({ ...formData, recipients: e.target.value as 'specific' })}
                    className="mr-2"
                  />
                  <span>Specific Users</span>
                </label>
              </div>

              {formData.recipients === 'specific' && (
                <div className="mt-4 space-y-3">
                  {/* Search Bar */}
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FaSearch className="h-4 w-4 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search users by name, email, or department..."
                      className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    />
                  </div>

                  {/* User List */}
                  <div className="max-h-40 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg p-3">
                    {loading ? (
                      <div className="text-center py-4">Loading users...</div>
                    ) : filteredUsers.length === 0 ? (
                      <div className="text-center py-4 text-gray-500">
                        {searchTerm ? 'No users found matching your search.' : 'No users available.'}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {/* Select All Button */}
                        {filteredUsers.length > 0 && (
                          <div className="pb-2 border-b border-gray-200 dark:border-gray-600">
                            <label className="flex items-center">
                              <input
                                type="checkbox"
                                checked={filteredUsers.length > 0 && filteredUsers.every(user => formData.selectedUsers.includes(user.id))}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    // Add all filtered users to selection
                                    const newSelectedUsers = [...new Set([...formData.selectedUsers, ...filteredUsers.map(user => user.id)])];
                                    setFormData({
                                      ...formData,
                                      selectedUsers: newSelectedUsers
                                    });
                                  } else {
                                    // Remove all filtered users from selection
                                    const filteredUserIds = filteredUsers.map(user => user.id);
                                    setFormData({
                                      ...formData,
                                      selectedUsers: formData.selectedUsers.filter(id => !filteredUserIds.includes(id))
                                    });
                                  }
                                }}
                                className="mr-2"
                              />
                              <span className="text-sm font-medium">
                                Select All Filtered ({filteredUsers.length})
                              </span>
                            </label>
                          </div>
                        )}

                        {/* Individual Users */}
                        {filteredUsers.map(user => (
                          <label key={user.id} className="flex items-center">
                            <input
                              type="checkbox"
                              checked={formData.selectedUsers.includes(user.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setFormData({
                                    ...formData,
                                    selectedUsers: [...formData.selectedUsers, user.id]
                                  });
                                } else {
                                  setFormData({
                                    ...formData,
                                    selectedUsers: formData.selectedUsers.filter(id => id !== user.id)
                                  });
                                }
                              }}
                              className="mr-2"
                            />
                            <span className="text-sm">
                              {user.full_name} ({user.email})
                              {user.department && (
                                <span className="text-gray-500 ml-1">- {user.department}</span>
                              )}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Selection Summary */}
                  {formData.selectedUsers.length > 0 && (
                    <div className="text-sm text-blue-600 dark:text-blue-400">
                      {formData.selectedUsers.length} user{formData.selectedUsers.length !== 1 ? 's' : ''} selected
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Type and Priority */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Type
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="update">Update</option>
                  <option value="system">System</option>
                  <option value="security">Security</option>
                  <option value="achievement">Achievement</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter notification title"
                maxLength={100}
              />
            </div>

            {/* Content */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Content *
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows={4}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter notification content"
                maxLength={500}
              />
              <p className="text-xs text-gray-500 mt-1">
                {formData.content.length}/500 characters
              </p>
            </div>

            {/* Action URL (optional) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Action URL (optional)
              </label>
              <input
                type="url"
                value={formData.action_url}
                onChange={(e) => setFormData({ ...formData, action_url: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="https://example.com (optional link for users to click)"
              />
            </div>

            {/* Preview */}
            <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">Preview</h4>
              <div className="flex items-start gap-3">
                {getTypeIcon(formData.type)}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h5 className="font-medium text-gray-900 dark:text-white">
                      {formData.title || 'Notification Title'}
                    </h5>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      formData.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                      formData.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                      formData.priority === 'normal' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {formData.priority}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {formData.content || 'Notification content will appear here...'}
                  </p>
                </div>
              </div>
            </div>

            {/* Send Button */}
            <div className="flex justify-end">
              <button
                onClick={sendNotification}
                disabled={sending || !formData.title.trim() || !formData.content.trim()}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                {sending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Sending...
                  </>
                ) : (
                  <>
                    <FaPaperPlane />
                    Send Notification
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AdminNotifications;
