import React, { useState, useEffect } from 'react';
import { Wrench, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { MaintenanceConfig } from '../interface/website';

const Maintenance: React.FC = () => {
  const [maintenanceConfig, setMaintenanceConfig] = useState<MaintenanceConfig | null>(null);
  const [maintenanceUpdatedAt, setMaintenanceUpdatedAt] = useState<string | null>(null);
  const [maintenanceError, setMaintenanceError] = useState<string>('');
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    fetchMaintenanceMode();
  }, []);

  const fetchMaintenanceMode = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('website_config')
        .select('config_value, updated_at')
        .eq('config_key', 'is_maintenance_mode')
        .maybeSingle();

      if (error) {
        console.error('Error fetching maintenance mode:', error);
        setMaintenanceError('Failed to fetch maintenance mode: ' + error.message);
        return;
      }

      if (data?.config_value) {
        setMaintenanceConfig(data.config_value);
        setMaintenanceUpdatedAt(data.updated_at || null);
      } else {
        setMaintenanceConfig({
          enabled: false,
          message: 'The website is currently under maintenance. Please check back later.',
          estimated_time: 'N/A',
        });
        setMaintenanceUpdatedAt(null);
      }
    } catch (err: any) {
      console.error('Unexpected error fetching maintenance mode:', err);
      setMaintenanceError('Unexpected error fetching maintenance mode: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primaryBg text-textPrimary px-4">
        <div className="text-center">
          <svg
            className="animate-spin h-12 w-12 text-accentColor mx-auto mb-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          <p className="text-textSecondary text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (maintenanceError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primaryBg text-textPrimary px-4">
        <div className="text-center">
          <p className="text-red-500 text-lg">{maintenanceError}</p>
          <p className="mt-4 text-textSecondary">
            Please try again later or contact{' '}
            <a
              href="mailto:salmanahmadyt@gmail.com"
              className="text-accentColor hover:text-accentColorHover underline"
            >
              salmanahmadyt@gmail.com
            </a>
            .
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-primaryBg text-textPrimary px-4">
      <motion.div
        className="text-center max-w-2xl"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Icon with animation */}
        <motion.div
          className="flex justify-center mb-6"
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Wrench className="h-16 w-16 text-accentColor" />
        </motion.div>

        {/* Heading */}
        <h1 className="text-4xl sm:text-5xl font-bold mb-6">Site Under Maintenance</h1>

        {/* Description */}
        <p className="text-lg sm:text-xl text-textSecondary mb-8">
          {maintenanceConfig?.message || 'The website is currently under maintenance. Please check back later.'}
        </p>

        {/* Status and Estimated Time */}
        <div className="bg-secondaryBg p-6 rounded-lg shadow-md inline-block space-y-4">
          <div className="flex items-center justify-center gap-3">
            <Clock className="h-6 w-6 text-textSecondary" />
            <span className="text-lg font-medium text-textPrimary">
              Estimated Time: {maintenanceConfig?.estimated_time || 'N/A'}
            </span>
          </div>
        </div>

        {/* Additional Info */}
        <p className="mt-8 text-sm text-textSecondary">
          For urgent inquiries, please contact{' '}
          <a
            href="mailto:salmanahmadyt@gmail.com"
            className="text-accentColor hover:text-accentColorHover underline"
          >
            salmanahmadyt@gmail.com
          </a>
          .
        </p>
      </motion.div>
    </div>
  );
};

export default Maintenance;