import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import {
  FaToggleOn,
  FaToggleOff,
  FaCog,
  FaExclamationTriangle,
  FaUsers,
  FaSave,
  FaSpinner
} from 'react-icons/fa';
import { logger } from '../../utils/logger';
import { MaintenanceStatus, useMaintenanceMode } from '../../utils/maintenanceMode';
import toast from 'react-hot-toast';

const AdminSettings: React.FC = () => {
  const { maintenanceConfig, isMaintenanceMode, refetch } = useMaintenanceMode();
  const [formData, setFormData] = useState<MaintenanceStatus>({
    enabled: false,
    message: 'The website is currently undergoing maintenance. We appreciate your patience.',
    estimated_time: 'Soon',
    allowed_roles: ['admin', 'owner']
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load current configuration
  useEffect(() => {
    if (maintenanceConfig) {
      setFormData({
        enabled: maintenanceConfig.enabled || false,
        message: maintenanceConfig.message || 'The website is currently undergoing maintenance. We appreciate your patience.',
        estimated_time: maintenanceConfig.estimated_time || 'Soon',
        allowed_roles: maintenanceConfig.allowed_roles || ['admin', 'owner']
      });
    }
    setLoading(false);
  }, [maintenanceConfig]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // First try to update existing record
      const { data: updateData, error: updateError } = await supabase
        .from('website_config')
        .update({
          config_value: formData,
          updated_at: new Date().toISOString()
        })
        .eq('config_key', 'is_maintenance_mode')
        .select();

      // If no rows were updated, insert a new record
      if (updateData && updateData.length === 0) {
        const { error: insertError } = await supabase
          .from('website_config')
          .insert({
            config_key: 'is_maintenance_mode',
            config_value: formData,
            updated_at: new Date().toISOString()
          });

        if (insertError) {
          logger.error('Error inserting maintenance mode:', insertError);
          toast.error('Failed to save maintenance mode: ' + insertError.message);
          return;
        }
      } else if (updateError) {
        logger.error('Error updating maintenance mode:', updateError);
        toast.error('Failed to update maintenance mode: ' + updateError.message);
        return;
      }

      toast.success('Maintenance mode settings updated successfully!');
      refetch(); // Refresh the maintenance mode status
    } catch (err: any) {
      logger.error('Unexpected error updating maintenance mode:', err);
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = (enabled: boolean) => {
    setFormData(prev => ({ ...prev, enabled }));
  };

  const handleRoleToggle = (role: string) => {
    setFormData(prev => ({
      ...prev,
      allowed_roles: prev.allowed_roles?.includes(role)
        ? prev.allowed_roles.filter(r => r !== role)
        : [...(prev.allowed_roles || []), role]
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-950 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <FaSpinner className="animate-spin text-3xl text-blue-500" />
            <span className="text-text-secondary">Loading settings...</span>
          </div>
        </div>
      </div>
    );
  }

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
            System Settings
          </h1>
          <p className="text-text-secondary dark:text-text-primary mt-1">
            Manage system-wide settings and maintenance mode
          </p>
        </motion.div>

        {/* Current Status Alert */}
        {isMaintenanceMode && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-orange-100 dark:bg-orange-900/20 border border-orange-300 dark:border-orange-600 rounded-lg flex items-center gap-3"
          >
            <FaExclamationTriangle className="text-orange-600 text-xl" />
            <div>
              <h3 className="font-semibold text-orange-800 dark:text-orange-200">
                Maintenance Mode is Currently Active
              </h3>
              <p className="text-sm text-orange-700 dark:text-orange-300">
                Only users with allowed roles can access the application.
              </p>
            </div>
          </motion.div>
        )}

        {/* Maintenance Mode Settings */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6"
        >
          <div className="flex items-center gap-3 mb-6">
            <FaCog className="text-blue-500 text-xl" />
            <h2 className="text-xl font-semibold text-text-primary dark:text-text-primary">
              Maintenance Mode
            </h2>
          </div>

          <div className="space-y-6">
            {/* Enable/Disable Toggle */}
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div>
                <h3 className="font-medium text-text-primary dark:text-text-primary mb-1">
                  Maintenance Mode
                </h3>
                <p className="text-sm text-text-secondary dark:text-text-secondary">
                  Enable to restrict access to the application
                </p>
              </div>
              <button
                onClick={() => handleToggle(!formData.enabled)}
                className={`text-3xl transition-colors ${
                  formData.enabled ? 'text-green-500' : 'text-gray-400'
                }`}
              >
                {formData.enabled ? <FaToggleOn /> : <FaToggleOff />}
              </button>
            </div>

            {/* Maintenance Message */}
            <div>
              <label className="block text-sm font-medium text-text-primary dark:text-text-primary mb-2">
                Maintenance Message
              </label>
              <textarea
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-text-primary dark:text-text-primary bg-transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter the message to display to users during maintenance..."
              />
            </div>

            {/* Estimated Time */}
            <div>
              <label className="block text-sm font-medium text-text-primary dark:text-text-primary mb-2">
                Estimated Completion Time
              </label>
              <input
                type="text"
                value={formData.estimated_time}
                onChange={(e) => setFormData({ ...formData, estimated_time: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-text-primary dark:text-text-primary bg-transparent focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., 2 hours, Soon, Tomorrow at 2 PM"
              />
            </div>

            {/* Allowed Roles */}
            <div>
              <label className="block text-sm font-medium text-text-primary dark:text-text-primary mb-3">
                <FaUsers className="inline mr-2" />
                Roles Allowed During Maintenance
              </label>
              <div className="space-y-2">
                {['admin', 'owner', 'moderator'].map((role) => (
                  <label key={role} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.allowed_roles?.includes(role) || false}
                      onChange={() => handleRoleToggle(role)}
                      className="mr-3"
                    />
                    <span className="text-sm text-text-primary dark:text-text-primary capitalize">
                      {role}
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-text-secondary dark:text-text-secondary mt-2">
                Selected roles will be able to access the application even during maintenance mode.
              </p>
            </div>

            {/* Preview */}
            <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">Preview</h4>
              <div className="text-sm">
                <p className="text-text-primary dark:text-text-primary mb-2">
                  <strong>Status:</strong> {formData.enabled ? '🔴 Maintenance Mode Active' : '🟢 Normal Operation'}
                </p>
                <p className="text-text-secondary dark:text-text-secondary mb-2">
                  <strong>Message:</strong> {formData.message}
                </p>
                <p className="text-text-secondary dark:text-text-secondary mb-2">
                  <strong>Estimated Time:</strong> {formData.estimated_time}
                </p>
                <p className="text-text-secondary dark:text-text-secondary">
                  <strong>Allowed Roles:</strong> {formData.allowed_roles?.join(', ') || 'None'}
                </p>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                {saving ? (
                  <>
                    <FaSpinner className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <FaSave />
                    Save Settings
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

export default AdminSettings;
