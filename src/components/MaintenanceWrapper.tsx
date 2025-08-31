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
          .single();

        if (error) {
          if (error.code === 'PGRST116') {
            // Profile doesn't exist, create it
            console.log('Profile not found, creating one...');
            const { error: createError } = await supabase
              .from('profiles')
              .insert({
                id: user.id,
                email: user.email!,
                full_name: user.user_metadata?.full_name || 
                          user.user_metadata?.name || 
                          user.email!.split('@')[0],
                is_admin: false,
                is_owner: false,
                banned: false,
                is_verified: false, // This is for student verification, not email verification
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              });

            if (!createError) {
              // Profile created successfully, set default values
              setUserProfile({ is_admin: false, is_owner: false });
            } else {
              console.error('Error creating profile:', createError);
            }
          } else {
            console.error('Error fetching user profile:', error);
          }
        } else {
          setUserProfile(data);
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
