import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthContext';
import {
  FaCog,
  FaUser,
  FaLock,
  FaBell,
  FaEye,
  FaDownload,
  FaTrash,
  FaSave,
  FaCheck,
  FaShieldAlt,
  FaExclamationTriangle
} from 'react-icons/fa';
import { logger } from '../../utils/logger';
import { applyTheme, getInitialTheme } from '../../utils/theme';

interface UserSettings {
  privacy_settings: {
    show_email: boolean;
    show_phone: boolean;
    show_social_links: boolean;
    show_achievements: boolean;
    show_skills: boolean;
    show_interests: boolean;
    profile_visibility: 'public' | 'private';
  };
  notification_settings: {
    email_notifications: boolean;
    push_notifications: boolean;
    marketing_emails: boolean;
    security_alerts: boolean;
    system_updates: boolean;
  };
  security_settings: {
    two_factor_enabled: boolean;
    login_alerts: boolean;
    session_timeout: number;
  };
  preference_settings: {
    theme: 'light' | 'dark' | 'system';
    language: string;
    timezone: string;
    items_per_page: number;
  };
}

const Settings: React.FC = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<UserSettings>({
    privacy_settings: {
      show_email: false,
      show_phone: false,
      show_social_links: true,
      show_achievements: true,
      show_skills: true,
      show_interests: true,
      profile_visibility: 'public'
    },
    notification_settings: {
      email_notifications: true,
      push_notifications: true,
      marketing_emails: false,
      security_alerts: true,
      system_updates: true
    },
    security_settings: {
      two_factor_enabled: false,
      login_alerts: true,
      session_timeout: 30
    },
    preference_settings: {
      theme: getInitialTheme(),
      language: 'en',
      timezone: 'UTC',
      items_per_page: 10
    }
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState('privacy');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');

  // Fetch user settings
  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No settings found - this is normal for new users
          // Will use default settings
        } else {
          // Some other error
          logger.error('Settings fetch error:', error);
          throw error;
        }
      } else if (data) {
        // Successfully got settings from database
        setSettings({
          privacy_settings: data.privacy_settings || settings.privacy_settings,
          notification_settings: data.notification_settings || settings.notification_settings,
          security_settings: data.security_settings || settings.security_settings,
          preference_settings: data.preference_settings || settings.preference_settings
        });
      }
    } catch (err) {
      logger.error('Error fetching settings:', err);
      // Just use default settings - the component will still work
    } finally {
      setLoading(false);
    }
  };

  // Save settings
  const saveSettings = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('user_settings')
        .upsert({
          user_id: user?.id,
          ...settings,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        });

      if (error) throw error;

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      logger.error('Error saving settings:', err);
      alert('Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Export user data
  const exportUserData = async () => {
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single();

      if (profileError && profileError.code === 'PGRST116') {
        // Profile doesn't exist, create it first
        console.log('Profile not found during export, creating new profile for user:', user?.id);
        
        const { data: insertData, error: insertError } = await supabase
          .from('profiles')
          .insert([
            {
              id: user?.id,
              email: user?.email,
              full_name: user?.user_metadata?.full_name || user?.email?.split('@')[0] || '',
              is_admin: false,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
          ])
          .select('*')
          .single();

        if (insertError) {
          console.error('Error creating profile during export:', insertError);
          throw insertError;
        }

        // Use the newly created profile data
        if (insertData) {
          console.log('Profile created successfully during export:', insertData);
          
          // Create export data with the new profile and empty arrays for notifications
          const exportData = {
            profile: insertData,
            notifications: {
              user_specific: [],
              interaction_states: []
            },
            settings: settings,
            exportDate: new Date().toISOString()
          };

          const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json'
          });

          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `comsatshub-data-${new Date().toISOString().split('T')[0]}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }
        return;
      } else if (profileError) {
        throw profileError;
      }

      // Get user-specific notifications
      const { data: userNotifications, error: userNotifError } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user?.id);

      if (userNotifError) throw userNotifError;

      // Get user notification states
      const { data: userNotificationStates, error: statesError } = await supabase
        .from('user_notifications')
        .select('*, notifications(*)')
        .eq('user_id', user?.id);

      if (statesError) throw statesError;

      const exportData = {
        profile: profileData,
        notifications: {
          user_specific: userNotifications || [],
          interaction_states: userNotificationStates || []
        },
        settings: settings,
        exportDate: new Date().toISOString()
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `comsatshub-data-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      logger.error('Error exporting data:', err);
    }
  };

  // Delete user account
  const deleteAccount = async () => {
    if (deleteConfirmation !== 'DELETE') {
      return;
    }

    try {
      const { error } = await supabase.rpc('delete_user_account', {
        user_id: user?.id
      });

      if (error) throw error;

      // Sign out and redirect
      await supabase.auth.signOut();
      window.location.href = '/';
    } catch (err) {
      logger.error('Error deleting account:', err);
    }
  };

  // Update setting
  const updateSetting = (category: keyof UserSettings, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }));

    // Apply theme changes immediately
    if (category === 'preference_settings' && key === 'theme') {
      applyTheme(value);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchSettings();
    } else {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    const initialTheme = getInitialTheme();
    applyTheme(initialTheme);
  }, []);

  const ToggleSwitch = ({
    checked,
    onChange,
    label,
    description,
    id
  }: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
    description: string;
    id: string;
  }) => (
    <div className="flex items-center justify-between py-3">
      <div className="flex-1">
        <label htmlFor={id} className="font-medium text-text-primary cursor-pointer">
          {label}
        </label>
        <p className="text-sm text-text-secondary mt-1">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        id={id}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 ${checked ? 'bg-accent' : 'bg-bg-tertiary'
          }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'
            }`}
        />
      </button>
    </div>
  );

  const SectionHeader = ({ title, subtitle }: { title: string; subtitle?: string }) => (
    <div className="mb-6">
      <h3 className="text-xl font-semibold text-text-primary">{title}</h3>
      {subtitle && <p className="text-sm text-text-secondary mt-1">{subtitle}</p>}
    </div>
  );

  const SelectInput = ({
    id,
    label,
    description,
    value,
    onChange,
    options,
  }: {
    id: string;
    label: string;
    description: string;
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string }[];
  }) => (
    <div className="mb-4">
      <label htmlFor={id} className="block text-sm font-medium text-text-primary mb-1">
        {label}
      </label>
      <p className="text-sm text-text-secondary mb-2">{description}</p>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-2 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-transparent"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent"></div>
      </div>
    );
  }

  const tabs = [
    { id: 'privacy', label: 'Privacy', icon: <FaEye className="text-base" /> },
    { id: 'notifications', label: 'Notifications', icon: <FaBell className="text-base" /> },
    { id: 'security', label: 'Security', icon: <FaShieldAlt className="text-base" /> },
    { id: 'preferences', label: 'Preferences', icon: <FaCog className="text-base" /> },
    { id: 'data', label: 'Data & Account', icon: <FaUser className="text-base" /> }
  ];

  return (
    <div className="min-h-screen bg-bg-primary py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8"
        >
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-accent to-accent-hover">
              Account Settings
            </h1>
            <p className="text-text-secondary mt-1">
              Manage your preferences and privacy settings
            </p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {saved && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex items-center gap-2 text-status-success-text bg-status-success-bg px-3 py-1.5 rounded-lg"
              >
                <FaCheck className="text-sm" />
                <span className="text-sm">Changes saved</span>
              </motion.div>
            )}
            <button
              onClick={saveSettings}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-text-tertiary rounded-lg transition-all shadow-sm hover:shadow-accent"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <FaSave /> <span>Save Settings</span>
                </>
              )}
            </button>
          </div>
        </motion.div>

        {/* Main Content */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-bg-secondary rounded-xl shadow-sm border border-bg-tertiary overflow-hidden"
        >
          <div className="flex flex-col md:flex-row">
            {/* Sidebar */}
            <div className="w-full md:w-56 bg-bg-tertiary p-4 md:p-6 border-b md:border-b-0 md:border-r border-bg-tertiary">
              <nav className="flex gap-2 overflow-x-auto pb-2 md:flex-col md:gap-1 md:overflow-visible">
                {tabs.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all whitespace-nowrap ${activeTab === tab.id
                      ? 'bg-accent text-text-tertiary shadow-sm'
                      : 'text-text-secondary hover:bg-bg-quaternary'
                      }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Content */}
            <div className="flex-1 p-6">
              {/* Privacy Tab */}
              {activeTab === 'privacy' && (
                <div className="space-y-6">
                  <SectionHeader
                    title="Privacy Settings"
                    subtitle="Control what information is visible on your profile"
                  />

                  <div className="space-y-4">
                    <ToggleSwitch
                      id="show-email"
                      checked={settings.privacy_settings.show_email}
                      onChange={(val) => updateSetting('privacy_settings', 'show_email', val)}
                      label="Show Email Address"
                      description="Allow others to see your email address"
                    />

                    <ToggleSwitch
                      id="show-phone"
                      checked={settings.privacy_settings.show_phone}
                      onChange={(val) => updateSetting('privacy_settings', 'show_phone', val)}
                      label="Show Phone Number"
                      description="Allow others to see your phone number"
                    />

                    <ToggleSwitch
                      id="show-social-links"
                      checked={settings.privacy_settings.show_social_links}
                      onChange={(val) => updateSetting('privacy_settings', 'show_social_links', val)}
                      label="Show Social Links"
                      description="Display your social media links on your profile"
                    />

                    <SelectInput
                      id="profile-visibility"
                      label="Profile Visibility"
                      description="Control who can see your profile"
                      value={settings.privacy_settings.profile_visibility}
                      onChange={(val) => updateSetting('privacy_settings', 'profile_visibility', val)}
                      options={[
                        { value: 'public', label: 'Public - Anyone can see' },
                        { value: 'private', label: 'Private - Only you can see' }
                      ]}
                    />
                  </div>
                </div>
              )}

              {/* Notifications Tab */}
              {activeTab === 'notifications' && (
                <div className="space-y-6">
                  <SectionHeader
                    title="Notification Preferences"
                    subtitle="Choose how you want to receive notifications"
                  />

                  <div className="space-y-4">
                    <ToggleSwitch
                      id="email-notifications"
                      checked={settings.notification_settings.email_notifications}
                      onChange={(val) => updateSetting('notification_settings', 'email_notifications', val)}
                      label="Email Notifications"
                      description="Receive important updates via email"
                    />

                    <ToggleSwitch
                      id="push-notifications"
                      checked={settings.notification_settings.push_notifications}
                      onChange={(val) => updateSetting('notification_settings', 'push_notifications', val)}
                      label="Push Notifications"
                      description="Get real-time updates in your browser"
                    />

                    <ToggleSwitch
                      id="marketing-emails"
                      checked={settings.notification_settings.marketing_emails}
                      onChange={(val) => updateSetting('notification_settings', 'marketing_emails', val)}
                      label="Marketing Emails"
                      description="Receive promotional offers and updates"
                    />

                    <ToggleSwitch
                      id="security-alerts"
                      checked={settings.notification_settings.security_alerts}
                      onChange={(val) => updateSetting('notification_settings', 'security_alerts', val)}
                      label="Security Alerts"
                      description="Get notified about important security events"
                    />
                  </div>
                </div>
              )}

              {/* Security Tab */}
              {activeTab === 'security' && (
                <div className="space-y-6">
                  <SectionHeader
                    title="Security Settings"
                    subtitle="Manage your account security preferences"
                  />

                  <div className="space-y-4">
                    <ToggleSwitch
                      id="two-factor"
                      checked={settings.security_settings.two_factor_enabled}
                      onChange={(val) => updateSetting('security_settings', 'two_factor_enabled', val)}
                      label="Two-Factor Authentication"
                      description="Add an extra layer of security to your account"
                    />

                    <ToggleSwitch
                      id="login-alerts"
                      checked={settings.security_settings.login_alerts}
                      onChange={(val) => updateSetting('security_settings', 'login_alerts', val)}
                      label="Login Alerts"
                      description="Get notified when someone logs into your account"
                    />

                    <div className="pt-4 border-t border-bg-tertiary">
                      <h4 className="font-medium text-text-primary mb-3">Change Password</h4>
                      <button
                        onClick={() => window.location.href = '/reset-password'}
                        className="flex items-center gap-2 px-4 py-2 bg-bg-tertiary hover:bg-bg-quaternary text-text-primary rounded-lg transition-colors"
                      >
                        <FaLock /> Change Password
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Preferences Tab */}
              {activeTab === 'preferences' && (
                <div className="space-y-6">
                  <SectionHeader
                    title="Preferences"
                    subtitle="Customize your experience"
                  />

                  <div className="space-y-4">
                    <SelectInput
                      id="theme-preference"
                      label="Theme"
                      description="Choose your preferred color scheme"
                      value={settings.preference_settings.theme}
                      onChange={(val) => updateSetting('preference_settings', 'theme', val)}
                      options={[
                        { value: 'light', label: 'Light' },
                        { value: 'dark', label: 'Dark' },
                        { value: 'system', label: 'System Default' }
                      ]}
                    />

                    <SelectInput
                      id="language-preference"
                      label="Language"
                      description="Select your preferred language"
                      value={settings.preference_settings.language}
                      onChange={(val) => updateSetting('preference_settings', 'language', val)}
                      options={[
                        { value: 'en', label: 'English' },
                        { value: 'ur', label: 'Urdu' }
                      ]}
                    />

                    <SelectInput
                      id="timezone-preference"
                      label="Timezone"
                      description="Set your local timezone"
                      value={settings.preference_settings.timezone}
                      onChange={(val) => updateSetting('preference_settings', 'timezone', val)}
                      options={[
                        { value: 'UTC', label: 'UTC' },
                        { value: 'Asia/Karachi', label: 'Asia/Karachi (PKT)' },
                        { value: 'America/New_York', label: 'America/New York (EST)' },
                        { value: 'Europe/London', label: 'Europe/London (GMT)' }
                      ]}
                    />
                  </div>
                </div>
              )}

              {/* Data & Account Tab */}
              {activeTab === 'data' && (
                <div className="space-y-6">
                  <SectionHeader
                    title="Account Management"
                    subtitle="Manage your data and account settings"
                  />

                  <div className="space-y-6">
                    <div className="p-4 bg-bg-primary rounded-lg border border-bg-tertiary">
                      <h4 className="font-medium text-text-primary mb-2">Export Data</h4>
                      <p className="text-sm text-text-secondary mb-4">
                        Download all your data in JSON format
                      </p>
                      <button
                        onClick={exportUserData}
                        className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-text-tertiary rounded-lg transition-colors"
                      >
                        <FaDownload /> Export My Data
                      </button>
                    </div>

                    <div className="p-4 bg-status-error-bg rounded-lg border border-status-error-hover">
                      <div className="flex items-center gap-2 text-status-error-text mb-2">
                        <FaExclamationTriangle />
                        <h4 className="font-medium">Danger Zone</h4>
                      </div>
                      <p className="text-sm text-text-secondary mb-4">
                        This action cannot be undone. All your data will be permanently deleted.
                      </p>
                      <button
                        onClick={() => setShowDeleteDialog(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-status-error-text hover:bg-red-700 text-white rounded-lg transition-colors"
                      >
                        <FaTrash /> Delete Account
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Delete Account Dialog */}
        {showDeleteDialog && (
          <div className="fixed inset-0 bg-gray-900/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-bg-secondary rounded-xl shadow-lg max-w-md w-full p-6 border border-status-error-hover"
            >
              <div className="flex items-center gap-3 mb-4">
                <FaExclamationTriangle className="text-status-error-text text-xl" />
                <h3 className="text-lg font-bold text-text-primary">
                  Delete Account
                </h3>
              </div>

              <p className="text-text-secondary mb-4">
                This action cannot be undone. All your data, messages, and settings will be permanently deleted.
              </p>

              <div className="mb-4">
                <label className="block text-sm font-medium text-text-primary mb-2">
                  Type "DELETE" to confirm
                </label>
                <input
                  type="text"
                  value={deleteConfirmation}
                  onChange={(e) => setDeleteConfirmation(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary focus:ring-2 focus:ring-status-error-text focus:border-transparent"
                  placeholder="DELETE"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setDeleteConfirmation('');
                  }}
                  className="px-4 py-2 bg-bg-tertiary hover:bg-bg-quaternary text-text-primary rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={deleteAccount}
                  disabled={deleteConfirmation !== 'DELETE'}
                  className="px-4 py-2 bg-status-error-text hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  Delete Account
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;