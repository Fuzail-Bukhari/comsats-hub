import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthContext';
import {
  FaLock,
  FaBell,
  FaEye,
  FaDownload,
  FaTrash,
  FaCheck,
  FaShieldAlt,
  FaExclamationTriangle,
  FaMoon,
  FaSun,
  FaDesktop,
  FaDatabase
} from 'react-icons/fa';
import { logger } from '../../utils/logger';
import { applyTheme, getInitialTheme } from '../../utils/theme';
import toast from 'react-hot-toast';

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
  const [savedSettings, setSavedSettings] = useState<UserSettings | null>(null);
  const [activeTab, setActiveTab] = useState('privacy');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');

  const hasChanges = useMemo(() => {
    if (!savedSettings) return false;
    return JSON.stringify(settings) !== JSON.stringify(savedSettings);
  }, [settings, savedSettings]);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      if (error) {
        if (error.code !== 'PGRST116') {
          logger.error('Settings fetch error:', error);
        }
      } else if (data) {
        const loaded: UserSettings = {
          privacy_settings: data.privacy_settings || settings.privacy_settings,
          notification_settings: data.notification_settings || settings.notification_settings,
          security_settings: data.security_settings || settings.security_settings,
          preference_settings: data.preference_settings || settings.preference_settings
        };
        setSettings(loaded);
        setSavedSettings(loaded); // baseline after load
      } else {
        setSavedSettings(settings); // baseline if no row exists yet
      }
    } catch (err) {
      logger.error('Error fetching settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('user_settings')
        .upsert({
          user_id: user?.id,
          ...settings,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' });

      if (error) throw error;

      toast.success('Settings saved successfully!');
      setSavedSettings(settings); // baseline after successful save
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      logger.error('Error saving settings:', err);
      toast.error('Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const exportUserData = async () => {
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single();

      if (profileError && profileError.code === 'PGRST116') {
        const { data: insertData, error: insertError } = await supabase
          .from('profiles')
          .insert([{
            id: user?.id,
            email: user?.email,
            full_name: user?.user_metadata?.full_name || user?.email?.split('@')[0] || '',
            is_admin: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }])
          .select('*')
          .single();

        if (insertError) throw insertError;
        if (insertData) {
          downloadJSON({
            profile: insertData,
            notifications: { user_specific: [], interaction_states: [] },
            settings,
            exportDate: new Date().toISOString()
          });
        }
        return;
      } else if (profileError) {
        throw profileError;
      }

      const { data: userNotifications, error: userNotifError } = await supabase
        .from('notifications').select('*').eq('user_id', user?.id);
      if (userNotifError) throw userNotifError;

      const { data: userNotificationStates, error: statesError } = await supabase
        .from('user_notifications').select('*, notifications(*)').eq('user_id', user?.id);
      if (statesError) throw statesError;

      downloadJSON({
        profile: profileData,
        notifications: {
          user_specific: userNotifications || [],
          interaction_states: userNotificationStates || []
        },
        settings,
        exportDate: new Date().toISOString()
      });
    } catch (err) {
      logger.error('Error exporting data:', err);
    }
  };

  const downloadJSON = (data: unknown) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `comsatshub-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const deleteAccount = async () => {
    if (deleteConfirmation !== 'DELETE') return;
    try {
      const { error } = await supabase.rpc('delete_user_account', { user_id: user?.id });
      if (error) throw error;
      await supabase.auth.signOut();
      window.location.href = '/';
    } catch (err) {
      logger.error('Error deleting account:', err);
    }
  };

  const updateSetting = (category: keyof UserSettings, key: string, value: boolean | string | number) => {
    setSettings(prev => ({
      ...prev,
      [category]: { ...prev[category], [key]: value }
    }));
    if (category === 'preference_settings' && key === 'theme') {
      applyTheme(value as 'light' | 'dark' | 'system');
    }
  };

  useEffect(() => {
    if (user?.id) fetchSettings();
    else setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    applyTheme(getInitialTheme());
  }, []);

  // ── Sub-components ──────────────────────────────────────────

  const Toggle = ({ checked, onChange, label, description, id }: {
    checked: boolean; onChange: (v: boolean) => void; label: string; description: string; id: string;
  }) => (
    <label htmlFor={id} className="flex items-center justify-between py-3.5 cursor-pointer group">
      <div className="pr-6">
        <span className="text-sm font-medium text-text-primary group-hover:text-accent transition-colors">
          {label}
        </span>
        <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        id={id}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-[22px] w-[42px] flex-shrink-0 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary ${
          checked ? 'bg-accent' : 'bg-bg-tertiary'
        }`}
      >
        <span className={`pointer-events-none inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? 'translate-x-[22px]' : 'translate-x-[2px]'
        } mt-[2px]`} />
      </button>
    </label>
  );

  const Select = ({ id, label, value, onChange, options }: {
    id: string; label: string; value: string; onChange: (v: string) => void;
    options: { value: string; label: string }[];
  }) => (
    <div className="py-3.5">
      <label htmlFor={id} className="block text-sm font-medium text-text-primary mb-1.5">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full sm:w-64 px-3 py-2 text-sm bg-bg-primary border border-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent text-text-primary transition-colors appearance-none cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );

  const Card = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
    <div className={`bg-bg-primary/60 rounded-xl border border-bg-tertiary/60 p-5 ${className}`}>
      {children}
    </div>
  );

  // ── Tabs config ─────────────────────────────────────────────

  const tabs = [
    { id: 'privacy', label: 'Privacy', icon: <FaEye /> },
    { id: 'notifications', label: 'Notifications', icon: <FaBell /> },
    { id: 'security', label: 'Security', icon: <FaShieldAlt /> },
    { id: 'preferences', label: 'Preferences', icon: <FaDesktop /> },
    { id: 'data', label: 'Data', icon: <FaDatabase /> }
  ];

  const themeIcons: Record<string, React.ReactNode> = {
    light: <FaSun className="text-amber-400" />,
    dark: <FaMoon className="text-indigo-400" />,
    system: <FaDesktop className="text-text-secondary" />
  };

  // ── Loading state ───────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

        {/* Header */}
        <motion.div
          initial={{ y: -8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-2xl font-bold text-text-primary">Settings</h1>
            <p className="text-sm text-text-secondary mt-1">Manage your account and preferences</p>
          </div>

          <div className="flex items-center gap-3">
            <AnimatePresence>
              {saved && (
                <motion.span
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-status-success-text"
                >
                  <FaCheck className="text-[10px]" /> Saved
                </motion.span>
              )}
            </AnimatePresence>
            {hasChanges && (
              <button
                onClick={saveSettings}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium bg-accent hover:bg-accent-hover disabled:opacity-50 text-white rounded-lg transition-colors"
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            )}
          </div>
        </motion.div>

        {/* Layout */}
        <div className="flex flex-col sm:flex-row gap-6">

          {/* Sidebar nav */}
          <nav className="sm:w-44 flex-shrink-0">
            <div className="flex sm:flex-col gap-1 overflow-x-auto pb-2 sm:pb-0 sm:sticky sm:top-8">
              {tabs.map(tab => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                      isActive
                        ? 'bg-accent/10 text-accent'
                        : 'text-text-secondary hover:text-text-primary hover:bg-bg-secondary'
                    }`}
                  >
                    <span className={`text-xs ${isActive ? 'text-accent' : 'text-text-secondary'}`}>{tab.icon}</span>
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Content */}
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-1 min-w-0"
          >
            {/* ── Privacy ────────────────────────── */}
            {activeTab === 'privacy' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Privacy</h2>
                  <p className="text-sm text-text-secondary mt-0.5">Control your profile visibility</p>
                </div>
                <Card className='border-gray-600'>
                  <div className="divide-y divide-bg-tertiary">
                    <Toggle id="show-email" checked={settings.privacy_settings.show_email}
                      onChange={(v) => updateSetting('privacy_settings', 'show_email', v)}
                      label="Email address" description="Allow others to see your email" />
                    <Toggle id="show-phone" checked={settings.privacy_settings.show_phone}
                      onChange={(v) => updateSetting('privacy_settings', 'show_phone', v)}
                      label="Phone number" description="Allow others to see your phone number" />
                    <Toggle id="show-social" checked={settings.privacy_settings.show_social_links}
                      onChange={(v) => updateSetting('privacy_settings', 'show_social_links', v)}
                      label="Social links" description="Show your social media on your profile" />
                    <Select id="profile-visibility"
                      label="Profile visibility"
                      value={settings.privacy_settings.profile_visibility}
                      onChange={(v) => updateSetting('privacy_settings', 'profile_visibility', v)}
                      options={[
                        { value: 'public', label: 'Public — visible to everyone' },
                        { value: 'private', label: 'Private — only you' }
                      ]}
                    />
                  </div>
                </Card>
              </div>
            )}

            {/* ── Notifications ──────────────────── */}
            {activeTab === 'notifications' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Notifications</h2>
                  <p className="text-sm text-text-secondary mt-0.5">Choose how you receive updates</p>
                </div>
                <Card className='border-gray-600'>
                  <div className="divide-y divide-bg-tertiary">
                    <Toggle id="email-notif" checked={settings.notification_settings.email_notifications}
                      onChange={(v) => updateSetting('notification_settings', 'email_notifications', v)}
                      label="Email notifications" description="Receive updates via email" />
                    <Toggle id="push-notif" checked={settings.notification_settings.push_notifications}
                      onChange={(v) => updateSetting('notification_settings', 'push_notifications', v)}
                      label="Push notifications" description="Get real-time browser notifications" />
                    <Toggle id="marketing" checked={settings.notification_settings.marketing_emails}
                      onChange={(v) => updateSetting('notification_settings', 'marketing_emails', v)}
                      label="Marketing emails" description="Promotional offers and updates" />
                    <Toggle id="security-alerts" checked={settings.notification_settings.security_alerts}
                      onChange={(v) => updateSetting('notification_settings', 'security_alerts', v)}
                      label="Security alerts" description="Important security-related notifications" />
                  </div>
                </Card>
              </div>
            )}

            {/* ── Security ───────────────────────── */}
            {activeTab === 'security' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Security</h2>
                  <p className="text-sm text-text-secondary mt-0.5">Protect your account</p>
                </div>
                <Card className='border-gray-600'>
                  <div className="divide-y divide-bg-tertiary">
                    <Toggle id="two-factor" checked={settings.security_settings.two_factor_enabled}
                      onChange={(v) => updateSetting('security_settings', 'two_factor_enabled', v)}
                      label="Two-factor authentication" description="Extra layer of security on login" />
                    <Toggle id="login-alerts" checked={settings.security_settings.login_alerts}
                      onChange={(v) => updateSetting('security_settings', 'login_alerts', v)}
                      label="Login alerts" description="Get notified of new sign-ins" />
                  </div>
                </Card>
                <Card className='border-gray-600'>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-primary">Password</p>
                      <p className="text-xs text-text-secondary mt-0.5">Update your account password</p>
                    </div>
                    <button
                      onClick={() => window.location.href = '/reset-password'}
                      className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-accent hover:bg-accent/10 rounded-lg transition-colors"
                    >
                      <FaLock className="text-xs" /> Change
                    </button>
                  </div>
                </Card>
              </div>
            )}

            {/* ── Preferences ────────────────────── */}
            {activeTab === 'preferences' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Preferences</h2>
                  <p className="text-sm text-text-secondary mt-0.5">Customize your experience</p>
                </div>

                {/* Theme picker */}
                <Card className='border-gray-600'>
                  <p className="text-sm font-medium text-text-primary mb-3">Appearance</p>
                  <div className="flex gap-2">
                    {(['light', 'dark', 'system'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => updateSetting('preference_settings', 'theme', t)}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-all ${
                          settings.preference_settings.theme === t
                            ? 'border-accent bg-accent/10 text-accent'
                            : 'border-bg-tertiary/60 text-text-secondary hover:border-bg-tertiary hover:text-text-primary'
                        }`}
                      >
                        {themeIcons[t]}
                        <span className="capitalize">{t}</span>
                      </button>
                    ))}
                  </div>
                </Card>

                <Card className='border-gray-600'>
                  <div className="divide-y divide-bg-tertiary">
                    <Select id="language" label="Language"
                      value={settings.preference_settings.language}
                      onChange={(v) => updateSetting('preference_settings', 'language', v)}
                      options={[
                        { value: 'en', label: 'English' },
                        { value: 'ur', label: 'اردو (Urdu)' }
                      ]}
                    />
                    <Select id="timezone" label="Timezone"
                      value={settings.preference_settings.timezone}
                      onChange={(v) => updateSetting('preference_settings', 'timezone', v)}
                      options={[
                        { value: 'UTC', label: 'UTC' },
                        { value: 'Asia/Karachi', label: 'Pakistan (PKT)' },
                        { value: 'America/New_York', label: 'New York (EST)' },
                        { value: 'Europe/London', label: 'London (GMT)' }
                      ]}
                    />
                  </div>
                </Card>
              </div>
            )}

            {/* ── Data ───────────────────────────── */}
            {activeTab === 'data' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Data & Account</h2>
                  <p className="text-sm text-text-secondary mt-0.5">Export or delete your data</p>
                </div>

                <Card className='border-gray-600'>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-primary">Export data</p>
                      <p className="text-xs text-text-secondary mt-0.5">Download all your data as JSON</p>
                    </div>
                    <button
                      onClick={exportUserData}
                      className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-accent hover:bg-accent/10 rounded-lg transition-colors"
                    >
                      <FaDownload className="text-xs" /> Export
                    </button>
                  </div>
                </Card>

                <div className="rounded-xl border border-status-error-bg p-5">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-status-error-bg flex items-center justify-center flex-shrink-0 mt-0.5">
                      <FaExclamationTriangle className="text-status-error-text text-xs" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-text-primary">Delete account</p>
                      <p className="text-xs text-text-secondary mt-0.5 mb-3">
                        Permanently remove your account and all associated data. This cannot be undone.
                      </p>
                      <button
                        onClick={() => setShowDeleteDialog(true)}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-status-error-text hover:bg-status-error-bg rounded-lg transition-colors"
                      >
                        <FaTrash className="text-xs" /> Delete account
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Delete confirmation dialog */}
      <AnimatePresence>
        {showDeleteDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={() => { setShowDeleteDialog(false); setDeleteConfirmation(''); }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-bg-secondary rounded-xl shadow-xl max-w-sm w-full p-6"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-status-error-bg flex items-center justify-center">
                  <FaExclamationTriangle className="text-status-error-text text-sm" />
                </div>
                <h3 className="text-base font-semibold text-text-primary">Delete account</h3>
              </div>

              <p className="text-sm text-text-secondary mb-4 leading-relaxed">
                All your data, messages, and settings will be permanently deleted. This action cannot be undone.
              </p>

              <div className="mb-5">
                <label className="block text-xs font-medium text-text-secondary mb-1.5">
                  Type <span className="font-mono text-text-primary">DELETE</span> to confirm
                </label>
                <input
                  type="text"
                  value={deleteConfirmation}
                  onChange={(e) => setDeleteConfirmation(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-bg-primary border border-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-status-error-text focus:border-status-error-text text-text-primary"
                  placeholder="DELETE"
                  autoFocus
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => { setShowDeleteDialog(false); setDeleteConfirmation(''); }}
                  className="px-4 py-2 text-sm font-medium text-text-primary hover:bg-bg-tertiary rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={deleteAccount}
                  disabled={deleteConfirmation !== 'DELETE'}
                  className="px-4 py-2 text-sm font-medium bg-status-error-text hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  Delete account
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Settings;