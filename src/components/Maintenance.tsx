import React, { useState, useEffect } from 'react';
import { Wrench, Clock, Mail, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { MaintenanceConfig } from '../interface/website';

const Maintenance: React.FC = () => {
  const [maintenanceConfig, setMaintenanceConfig] = useState<MaintenanceConfig | null>(null);
  const [maintenanceUpdatedAt, setMaintenanceUpdatedAt] = useState<string | null>(null);
  const [maintenanceError, setMaintenanceError] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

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
        setMaintenanceError('Failed to fetch maintenance status. ' + error.message);
        return;
      }

      if (data?.config_value) {
        setMaintenanceConfig(data.config_value);
        setMaintenanceUpdatedAt(data.updated_at || null);
      } else {
        setMaintenanceConfig({
          enabled: false,
          message: 'The website is currently undergoing maintenance. We appreciate your patience.',
          estimated_time: 'Soon',
        });
        setMaintenanceUpdatedAt(null);
      }
    } catch (err: any) {
      console.error('Unexpected error:', err);
      setMaintenanceError('An unexpected error occurred. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    fetchMaintenanceMode();
  };

  useEffect(() => {
    fetchMaintenanceMode();

    // Auto-refresh every 5 minutes if in maintenance mode
    const interval = setInterval(() => {
      if (maintenanceConfig?.enabled) {
        fetchMaintenanceMode();
      }
    }, 300000);

    return () => clearInterval(interval);
  }, [retryCount]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-primary text-text-primary px-4">
        <motion.div
          className="text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
            className="mx-auto mb-6"
          >
            <Wrench className="h-16 w-16 text-accent" />
          </motion.div>
          <h2 className="text-2xl font-semibold mb-2">Checking Status</h2>
          <p className="text-text-secondary">We're verifying the current system status...</p>
        </motion.div>
      </div>
    );
  }

  if (maintenanceError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-primary text-text-primary px-4">
        <motion.div
          className="text-center max-w-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="bg-status-error-bg/30 border border-status-error-hover/50 rounded-xl p-6 mb-6">
            <h2 className="text-2xl font-semibold mb-4 text-status-error-text">Connection Error</h2>
            <p className="text-text-primary mb-6">{maintenanceError}</p>
            <motion.button
              onClick={handleRetry}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center justify-center gap-2 px-6 py-2 bg-accent text-text-tertiary rounded-lg mx-auto"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </motion.button>
          </div>
          <p className="text-text-secondary">
            Need immediate help? Contact{' '}
            <a
              href="mailto:salmanahmadyt@gmail.com"
              className="text-accent hover:text-accent-hover underline flex items-center justify-center gap-1"
            >
              <Mail className="h-4 w-4" />
              salmanahmadyt@gmail.com
            </a>
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-primary text-text-primary px-4 py-12">
      <motion.div
        className="text-center max-w-3xl w-full"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        {/* Animated Wrench Icon */}
        <motion.div
          className="flex justify-center mb-8"
          animate={{
            rotate: [0, 5, -5, 0],
            y: [0, -10, 0]
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            repeatType: "reverse",
            ease: "easeInOut"
          }}
        >
          <Wrench className="h-20 w-20 text-accent" strokeWidth={1.5} />
        </motion.div>

        {/* Main Content */}
        <div className="bg-bg-secondary/80 backdrop-blur-sm border border-bg-tertiary/30 rounded-2xl shadow-xl p-8 sm:p-10">
          <motion.h1 
            className="text-3xl sm:text-4xl font-bold mb-6 bg-gradient-to-r from-accent to-accent-hover bg-clip-text text-transparent"
            initial={{ y: -20 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.4 }}
          >
            Maintenance In Progress
          </motion.h1>

          <motion.p 
            className="text-lg sm:text-xl text-text-secondary mb-8 leading-relaxed"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            {maintenanceConfig?.message || 'We are performing scheduled maintenance to improve your experience.'}
          </motion.p>

          {/* Status Card */}
          <motion.div
            className="bg-bg-primary border border-bg-tertiary/30 rounded-xl p-6 max-w-md mx-auto mb-8 shadow-inner"
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring" }}
          >
            <div className="flex items-center justify-center gap-4">
              <div className="p-3 bg-accent/10 rounded-full">
                <Clock className="h-6 w-6 text-accent" />
              </div>
              <div className="text-left">
                <h3 className="font-medium text-text-secondary">Estimated Completion</h3>
                <p className="text-xl font-semibold text-text-primary">
                  {maintenanceConfig?.estimated_time || 'Checking...'}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Last Updated & Refresh */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8">
            {maintenanceUpdatedAt && (
              <p className="text-sm text-text-secondary">
                Last updated: {new Date(maintenanceUpdatedAt).toLocaleString()}
              </p>
            )}
            <motion.button
              onClick={handleRetry}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-bg-tertiary/20 hover:bg-bg-tertiary/30 rounded-lg transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh Status
            </motion.button>
          </div>
        </div>

        {/* Contact Information */}
        <motion.div
          className="mt-12 text-text-secondary"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <p className="mb-2">Need immediate assistance?</p>
          <a
            href="mailto:salmanahmadyt@gmail.com"
            className="inline-flex items-center gap-2 text-accent hover:text-accent-hover font-medium"
          >
            <Mail className="h-5 w-5" />
            Contact Support
          </a>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Maintenance;