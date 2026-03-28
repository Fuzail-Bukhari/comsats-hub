import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { ChevronDownIcon } from '@heroicons/react/20/solid';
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
  FaSearch,
  FaHeart,
  FaUserPlus,
  FaCheck
} from 'react-icons/fa';
import { logger } from '../../utils/logger';
import { sendBulkWelcomeNotifications, hasWelcomeNotification } from '../../utils/welcomeNotifications';
import toast from 'react-hot-toast';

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
  const [welcomeStats, setWelcomeStats] = useState({
    total: 0,
    withWelcome: 0,
    withoutWelcome: 0
  });
  const [sendingWelcome, setSendingWelcome] = useState(false);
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
      
      // Calculate welcome notification stats
      if (data) {
        await calculateWelcomeStats(data);
      }
    } catch (err) {
      logger.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  // Calculate welcome notification statistics
  const calculateWelcomeStats = async (userList: User[]) => {
    let withWelcome = 0;
    
    for (const user of userList) {
      const hasWelcome = await hasWelcomeNotification(user.id);
      if (hasWelcome) {
        withWelcome++;
      }
    }
    
    setWelcomeStats({
      total: userList.length,
      withWelcome,
      withoutWelcome: userList.length - withWelcome
    });
  };

  // Send welcome notifications to users who don't have them
  const sendMissingWelcomeNotifications = async () => {
    setSendingWelcome(true);
    try {
      const usersWithoutWelcome = [];
      
      for (const user of users) {
        const hasWelcome = await hasWelcomeNotification(user.id);
        if (!hasWelcome) {
          usersWithoutWelcome.push(user.id);
        }
      }
      
      if (usersWithoutWelcome.length === 0) {
        toast.success('All users already have welcome notifications!');
        return;
      }
      
      const results = await sendBulkWelcomeNotifications(usersWithoutWelcome);
      
      toast.success(`Welcome notifications sent! ${results.successful} successful, ${results.failed} failed.`);
      
      // Refresh stats
      await calculateWelcomeStats(users);
    } catch (err) {
      logger.error('Error sending welcome notifications:', err);
      toast.error('Failed to send welcome notifications.');
    } finally {
      setSendingWelcome(false);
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
      toast.error('Please fill in title and content');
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

        toast.success('Global notification sent successfully!');
      } else {
        // Create individual notifications for selected users
        if (formData.selectedUsers.length === 0) {
          toast.error('Please select at least one recipient');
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

        toast.success(`Notification sent to ${formData.selectedUsers.length} users successfully!`);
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
      toast.error('Failed to send notification. Please try again.');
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
      default: return <FaBell className="text-text-secondary dark:text-text-secondary" />;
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
          <p className="text-text-secondary dark:text-text-primary
           mt-1">
            Send announcements and updates to students
          </p>
        </motion.div>

        {/* Welcome Notifications Management */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.05 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 mb-6"
        >
          <div className="flex items-center gap-3 mb-4">
            <FaHeart className="text-pink-500 text-xl" />
            <h2 className="text-xl font-semibold text-text-primary dark:text-text-primary">
              Welcome Notifications
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <FaUsers className="text-blue-500" />
                <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Total Users</span>
              </div>
              <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">{welcomeStats.total}</span>
            </div>
            
            <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <FaCheck className="text-green-500" />
                <span className="text-sm font-medium text-green-700 dark:text-green-300">With Welcome</span>
              </div>
              <span className="text-2xl font-bold text-green-600 dark:text-green-400">{welcomeStats.withWelcome}</span>
            </div>
            
            <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <FaUserPlus className="text-orange-500" />
                <span className="text-sm font-medium text-orange-700 dark:text-orange-300">Missing Welcome</span>
              </div>
              <span className="text-2xl font-bold text-orange-600 dark:text-orange-400">{welcomeStats.withoutWelcome}</span>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div>
              <h3 className="font-medium text-text-primary dark:text-text-primary mb-1">
                Automatic Welcome System
              </h3>
              <p className="text-sm text-text-secondary dark:text-text-secondary">
                New users automatically receive a welcome notification upon registration. 
                Use the button below to send welcome notifications to existing users who haven't received one.
              </p>
            </div>
            
            <button
              onClick={sendMissingWelcomeNotifications}
              disabled={sendingWelcome || welcomeStats.withoutWelcome === 0}
              className="flex items-center gap-2 px-4 py-2 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors whitespace-nowrap"
            >
              {sendingWelcome ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Sending...
                </>
              ) : (
                <>
                  <FaHeart />
                  Send Missing Welcome ({welcomeStats.withoutWelcome})
                </>
              )}
            </button>
          </div>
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
              <label className="block text-sm font-medium text-text-primary dark:text-text-primary mb-3">
                Recipients
              </label>
              <div className="space-y-3 text-text-primary dark:text-text-primary">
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
                <div className="mt-4 space-y-3 text-text-primary dark:text-text-primary">
                  {/* Search Bar */}
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FaSearch className="h-4 w-4 text-text-primary
                      " />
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
                      <div className="text-center py-4 text-text-secondary dark:text-text-secondary">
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
                                <span className="text-text-secondary dark:text-text-secondary ml-1">- {user.department}</span>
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-text-secondary dark:text-text-secondary">
              <div>
                <label className="block text-sm font-medium text-text-primary dark:text-text-primary mb-2">
                  Type
                </label>
                <Menu as="div" className="relative inline-block w-full">
                  <MenuButton className="inline-flex w-full justify-between gap-x-1.5 rounded-lg bg-transparent px-4 py-2 text-sm font-medium text-text-primary dark:text-text-primary border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <span className="flex items-center gap-2">
                      {getTypeIcon(formData.type)}
                      {formData.type.charAt(0).toUpperCase() + formData.type.slice(1)}
                    </span>
                    <ChevronDownIcon aria-hidden="true" className="h-5 w-5 text-gray-400" />
                  </MenuButton>

                  <MenuItems
                    transition
                    className="absolute left-0 z-10 mt-2 w-full origin-top-left rounded-md bg-white dark:bg-gray-800 shadow-lg ring-1 ring-black/5 dark:ring-white/10 transition focus:outline-hidden data-closed:scale-95 data-closed:transform data-closed:opacity-0 data-enter:duration-100 data-enter:ease-out data-leave:duration-75 data-leave:ease-in"
                  >
                    <div className="py-1">
                      <MenuItem>
                        <button
                          onClick={() => setFormData({ ...formData, type: 'update' })}
                          className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 data-focus:bg-gray-100 dark:data-focus:bg-gray-700 data-focus:text-gray-900 dark:data-focus:text-white data-focus:outline-hidden"
                        >
                          <FaInfoCircle className="text-green-500" />
                          Update
                        </button>
                      </MenuItem>
                      <MenuItem>
                        <button
                          onClick={() => setFormData({ ...formData, type: 'system' })}
                          className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 data-focus:bg-gray-100 dark:data-focus:bg-gray-700 data-focus:text-gray-900 dark:data-focus:text-white data-focus:outline-hidden"
                        >
                          <FaCog className="text-blue-500" />
                          System
                        </button>
                      </MenuItem>
                      <MenuItem>
                        <button
                          onClick={() => setFormData({ ...formData, type: 'security' })}
                          className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 data-focus:bg-gray-100 dark:data-focus:bg-gray-700 data-focus:text-gray-900 dark:data-focus:text-white data-focus:outline-hidden"
                        >
                          <FaShieldAlt className="text-red-500" />
                          Security
                        </button>
                      </MenuItem>
                      <MenuItem>
                        <button
                          onClick={() => setFormData({ ...formData, type: 'achievement' })}
                          className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 data-focus:bg-gray-100 dark:data-focus:bg-gray-700 data-focus:text-gray-900 dark:data-focus:text-white data-focus:outline-hidden"
                        >
                          <FaGraduationCap className="text-purple-500" />
                          Achievement
                        </button>
                      </MenuItem>
                    </div>
                  </MenuItems>
                </Menu>
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary dark:text-text-primary mb-2">
                  Priority
                </label>
                <Menu as="div" className="relative inline-block w-full">
                  <MenuButton className="inline-flex w-full justify-between gap-x-1.5 rounded-lg bg-transparent px-4 py-2 text-sm font-medium text-text-primary dark:text-text-primary border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <span className={`flex items-center gap-2 ${
                      formData.priority === 'urgent' ? 'text-red-600' :
                      formData.priority === 'high' ? 'text-orange-600' :
                      formData.priority === 'normal' ? 'text-blue-600' :
                      'text-gray-600'
                    }`}>
                      <div className={`w-2 h-2 rounded-full ${
                        formData.priority === 'urgent' ? 'bg-red-500' :
                        formData.priority === 'high' ? 'bg-orange-500' :
                        formData.priority === 'normal' ? 'bg-blue-500' :
                        'bg-gray-500'
                      }`} />
                      {formData.priority.charAt(0).toUpperCase() + formData.priority.slice(1)}
                    </span>
                    <ChevronDownIcon aria-hidden="true" className="h-5 w-5 text-gray-400" />
                  </MenuButton>

                  <MenuItems
                    transition
                    className="absolute left-0 z-10 mt-2 w-full origin-top-left rounded-md bg-white dark:bg-gray-800 shadow-lg ring-1 ring-black/5 dark:ring-white/10 transition focus:outline-hidden data-closed:scale-95 data-closed:transform data-closed:opacity-0 data-enter:duration-100 data-enter:ease-out data-leave:duration-75 data-leave:ease-in"
                  >
                    <div className="py-1">
                      <MenuItem>
                        <button
                          onClick={() => setFormData({ ...formData, priority: 'low' })}
                          className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 data-focus:bg-gray-100 dark:data-focus:bg-gray-700 data-focus:text-gray-900 dark:data-focus:text-white data-focus:outline-hidden"
                        >
                          <div className="w-2 h-2 rounded-full bg-gray-500" />
                          Low
                        </button>
                      </MenuItem>
                      <MenuItem>
                        <button
                          onClick={() => setFormData({ ...formData, priority: 'normal' })}
                          className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 data-focus:bg-gray-100 dark:data-focus:bg-gray-700 data-focus:text-gray-900 dark:data-focus:text-white data-focus:outline-hidden"
                        >
                          <div className="w-2 h-2 rounded-full bg-blue-500" />
                          Normal
                        </button>
                      </MenuItem>
                      <MenuItem>
                        <button
                          onClick={() => setFormData({ ...formData, priority: 'high' })}
                          className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 data-focus:bg-gray-100 dark:data-focus:bg-gray-700 data-focus:text-gray-900 dark:data-focus:text-white data-focus:outline-hidden"
                        >
                          <div className="w-2 h-2 rounded-full bg-orange-500" />
                          High
                        </button>
                      </MenuItem>
                      <MenuItem>
                        <button
                          onClick={() => setFormData({ ...formData, priority: 'urgent' })}
                          className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-200 data-focus:bg-gray-100 dark:data-focus:bg-gray-700 data-focus:text-gray-900 dark:data-focus:text-white data-focus:outline-hidden"
                        >
                          <div className="w-2 h-2 rounded-full bg-red-500" />
                          Urgent
                        </button>
                      </MenuItem>
                    </div>
                  </MenuItems>
                </Menu>
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-text-primary dark:text-text-primary mb-2">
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
              <label className="block text-sm font-medium text-text-primary dark:text-text-primary mb-2">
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
              <p className="text-xs text-text-secondary dark:text-text-secondary mt-1">
                {formData.content.length}/500 characters
              </p>
            </div>

            {/* Action URL (optional) */}
            <div>
              <label className="block text-sm font-medium text-text-primary dark:text-text-primary mb-2">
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
                    <span className={`px-2 py-1 text-xs rounded-full ${formData.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                        formData.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                          formData.priority === 'normal' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                      }`}>
                      {formData.priority}
                    </span>
                  </div>
                  <p className="text-sm text-text-secondary dark:text-text-primary
                  ">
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
