import { Profile } from './profile';

export interface Notification {
  id: string;
  user_id: string | null;
  type: 'system' | 'security' | 'update' | 'achievement';
  title: string;
  content: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  action_url?: string;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  is_global: boolean;
  profiles?: Profile;
}

export interface UserNotification {
  id: string;
  user_id: string;
  notification_id: string;
  is_read: boolean;
  is_dismissed: boolean;
  created_at: string;
  updated_at: string;
  notification?: Notification;
}

export interface NotificationWithState extends Notification {
  is_read: boolean;
  is_dismissed: boolean;
  user_notification_id?: string;
}
