import React, { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { useMaintenanceMode, isRoleAllowedDuringMaintenance } from '../utils/maintenanceMode';
import { supabase } from '../lib/supabase';
import Maintenance from './Maintenance';

interface MaintenanceWrapperProps {
  children: React.ReactNode;
}

interface UserProfile {
  is_admin: boolean;
  is_owner: boolean;
}

const MaintenanceWrapper: React.FC<MaintenanceWrapperProps> = ({ children }) => {
  const { user } = useAuth();
  const { isMaintenanceMode, maintenanceConfig, loading: maintenanceLoading } = useMaintenanceMode();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  // Fetch user profile to check roles
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!user?.id) {
        setProfileLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('is_admin, is_owner')
          .eq('id', user.id)
          .maybeSingle();

        if (error) {
          console.error('Error fetching user profile:', error);
        }

        if (!data) {
          console.log('Profile not found, ensuring profile exists...');
          const { error: ensureError } = await supabase.rpc('ensure_profile_exists', { user_id: user.id });
          if (ensureError) {
            console.error('Error ensuring profile exists:', ensureError);
          } else {
            // Refetch minimal fields
            const { data: ensured } = await supabase
              .from('profiles')
              .select('is_admin, is_owner')
              .eq('id', user.id)
              .maybeSingle();
            if (ensured) setUserProfile(ensured as any);
          }
        } else {
          setUserProfile(data as any);
        }
      } catch (err) {
        console.error('Unexpected error fetching profile:', err);
      } finally {
        setProfileLoading(false);
      }
    };

    fetchUserProfile();
  }, [user?.id]);

  // Show loading state while checking maintenance mode or user profile
  if (maintenanceLoading || profileLoading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
          <span className="text-text-secondary">Loading...</span>
        </div>
      </div>
    );
  }

  // Check if maintenance mode is enabled
  if (isMaintenanceMode && maintenanceConfig?.enabled) {
    // Check if user has permission to bypass maintenance mode
    const allowedRoles = maintenanceConfig.allowed_roles || ['admin', 'owner'];
    const userRole = userProfile?.is_admin ? 'admin' : userProfile?.is_owner ? 'owner' : 'user';
    
    const canBypassMaintenance = isRoleAllowedDuringMaintenance(userRole, allowedRoles);
    
    if (!canBypassMaintenance) {
      return <Maintenance />;
    }
  }

  // Normal app rendering
  return <>{children}</>;
};

export default MaintenanceWrapper;
