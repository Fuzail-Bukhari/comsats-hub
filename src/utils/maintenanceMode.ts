// Maintenance mode utilities and hooks
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { logger } from './logger';

export interface MaintenanceStatus {
  enabled: boolean;
  message?: string;
  estimated_time?: string;
  allowed_roles?: string[];
}

/**
 * Hook to check and monitor maintenance mode status
 */
export const useMaintenanceMode = () => {
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);
  const [maintenanceConfig, setMaintenanceConfig] = useState<MaintenanceStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkMaintenanceMode = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('website_config')
        .select('config_value')
        .eq('config_key', 'is_maintenance_mode')
        .maybeSingle();

      if (fetchError) {
        logger.error('Error fetching maintenance mode:', fetchError);
        setError('Failed to check maintenance status');
        return;
      }

      if (data?.config_value) {
        const config = data.config_value as MaintenanceStatus;
        setMaintenanceConfig(config);
        setIsMaintenanceMode(config.enabled || false);
      } else {
        // Default to not in maintenance mode if no config found
        setMaintenanceConfig({ enabled: false });
        setIsMaintenanceMode(false);
      }
    } catch (err: any) {
      logger.error('Unexpected error checking maintenance mode:', err);
      setError('Unexpected error occurred');
      // Default to not in maintenance mode on error
      setIsMaintenanceMode(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkMaintenanceMode();

    // Set up real-time subscription for maintenance mode changes
    const subscription = supabase
      .channel('maintenance-mode-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'website_config',
          filter: "config_key=eq.is_maintenance_mode"
        },
        (payload) => {
          logger.info('Maintenance mode configuration changed:', payload);
          checkMaintenanceMode();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return {
    isMaintenanceMode,
    maintenanceConfig,
    loading,
    error,
    refetch: checkMaintenanceMode
  };
};

/**
 * Check if a user role is allowed during maintenance mode
 */
export const isRoleAllowedDuringMaintenance = (
  userRole: string | undefined,
  allowedRoles: string[] = ['admin', 'owner']
): boolean => {
  if (!userRole) return false;
  return allowedRoles.includes(userRole.toLowerCase());
};

/**
 * Get maintenance mode status (one-time check)
 */
export const getMaintenanceStatus = async (): Promise<MaintenanceStatus | null> => {
  try {
    const { data, error } = await supabase
      .from('website_config')
      .select('config_value')
      .eq('config_key', 'is_maintenance_mode')
      .maybeSingle();

    if (error) {
      logger.error('Error fetching maintenance status:', error);
      return null;
    }

    return data?.config_value as MaintenanceStatus || { enabled: false };
  } catch (err) {
    logger.error('Unexpected error getting maintenance status:', err);
    return null;
  }
};
