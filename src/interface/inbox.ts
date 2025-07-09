// Inbox System - Messages and Notifications

export interface Message {
  id: string;
  sender_id: string;
  recipient_id: string;
  subject: string;
  content: string;
  is_read: boolean;
  is_starred: boolean;
  is_archived: boolean;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  created_at: string;
  updated_at: string;
  
  // Additional fields for message metadata (from joins)
  sender?: {
    full_name: string;
    avatar_url: string;
  };
}

export interface MessageAttachment {
  id: string;
  filename: string;
  file_url: string;
  file_size: number;
  file_type: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: 'system' | 'security' | 'message' | 'update' | 'achievement';
  title: string;
  content: string;
  is_read: boolean;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  action_url?: string;
  created_at: string;
  updated_at: string;
}

export interface InboxStats {
  total_messages: number;
  unread_messages: number;
  total_notifications: number;
  unread_notifications: number;
}

// Message priorities with colors
export const messagePriorityConfig = {
  low: { color: 'text-gray-500', bg: 'bg-gray-100' },
  normal: { color: 'text-blue-500', bg: 'bg-blue-100' },
  high: { color: 'text-orange-500', bg: 'bg-orange-100' },
  urgent: { color: 'text-red-500', bg: 'bg-red-100' }
};

// Notification categories with icons
export const notificationConfig = {
  profile: { icon: 'FaUser', color: 'text-indigo-500' },
  academic: { icon: 'FaGraduationCap', color: 'text-green-500' },
  system: { icon: 'FaCog', color: 'text-gray-500' },
  social: { icon: 'FaUsers', color: 'text-purple-500' },
  security: { icon: 'FaShield', color: 'text-red-500' }
};
