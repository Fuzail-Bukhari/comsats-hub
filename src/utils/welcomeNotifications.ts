// Welcome notification utility functions
import { supabase } from '../lib/supabase';
import { logger } from './logger';

export interface WelcomeNotificationData {
  userId: string;
  fullName?: string;
  customMessage?: string;
}

/**
 * Send a welcome notification to a new user
 * This can be used as a fallback if the database trigger doesn't work
 * or for sending custom welcome messages
 */
export const sendWelcomeNotification = async (data: WelcomeNotificationData) => {
  try {
    const welcomeTitle = 'Welcome to ComsatsHub! 🎉';
    const defaultWelcomeContent = `Welcome to ComsatsHub! We're excited to have you join our community. Explore faculty profiles, submit reviews, and connect with fellow students. If you need any help getting started, feel free to reach out to our support team.`;
    
    // Customize message if user name is provided
    const welcomeContent = data.customMessage || 
      (data.fullName 
        ? `Hi ${data.fullName}! ${defaultWelcomeContent}`
        : defaultWelcomeContent
      );

    const { error } = await supabase
      .from('notifications')
      .insert({
        user_id: data.userId,
        type: 'system',
        priority: 'normal',
        title: welcomeTitle,
        content: welcomeContent,
        action_url: '/dashboard',
        created_by: null, // System generated
        is_global: false
      });

    if (error) {
      logger.error('Error sending welcome notification:', error);
      throw error;
    }

    logger.info(`Welcome notification sent to user: ${data.userId}`);
    return true;
  } catch (err) {
    logger.error('Failed to send welcome notification:', err);
    return false;
  }
};

/**
 * Send welcome notifications to multiple users
 * Useful for batch operations or migrating existing users
 */
export const sendBulkWelcomeNotifications = async (userIds: string[]) => {
  const results = {
    successful: 0,
    failed: 0,
    errors: [] as string[]
  };

  for (const userId of userIds) {
    try {
      const success = await sendWelcomeNotification({ userId });
      if (success) {
        results.successful++;
      } else {
        results.failed++;
        results.errors.push(`Failed to send notification to user: ${userId}`);
      }
    } catch (err) {
      results.failed++;
      results.errors.push(`Error for user ${userId}: ${err}`);
    }
  }

  logger.info(`Bulk welcome notifications completed: ${results.successful} successful, ${results.failed} failed`);
  return results;
};

/**
 * Check if a user already has a welcome notification
 * Useful to avoid duplicate welcome messages
 */
export const hasWelcomeNotification = async (userId: string): Promise<boolean> => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('id')
      .eq('user_id', userId)
      .eq('type', 'system')
      .ilike('title', '%welcome%')
      .limit(1);

    if (error) {
      logger.error('Error checking for existing welcome notification:', error);
      return false;
    }

    return data && data.length > 0;
  } catch (err) {
    logger.error('Failed to check for welcome notification:', err);
    return false;
  }
};

/**
 * Send welcome notification only if user doesn't already have one
 * Safe method to ensure no duplicate welcome messages
 */
export const sendWelcomeNotificationSafe = async (data: WelcomeNotificationData) => {
  try {
    const hasExistingWelcome = await hasWelcomeNotification(data.userId);
    
    if (hasExistingWelcome) {
      logger.info(`User ${data.userId} already has a welcome notification, skipping.`);
      return true;
    }

    return await sendWelcomeNotification(data);
  } catch (err) {
    logger.error('Error in safe welcome notification send:', err);
    return false;
  }
};
