import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { supabase } from '../../lib/supabase';
import { EnhancedProfile, mergeProfileData, splitProfileData } from '../../interface/enhancedProfile';
import AdvancedProfile from '../../components/AdvancedProfile';
import ProfileCompletion from '../../components/ui/ProfileCompletion';
import { validateInput } from '../../utils/validation';
import { logger } from '../../utils/logger';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle } from 'lucide-react';

const Profile: React.FC = () => {
  const { profile, session } = useAuthStore();
  const [enhancedProfile, setEnhancedProfile] = useState<EnhancedProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      fetchEnhancedProfile();
    }
  }, [profile]);

  const fetchEnhancedProfile = async () => {
    if (!profile || !session) return;

    try {
      setLoading(true);
      setError(null);

      // Fetch enhanced profile data
      const { data: enhancedData, error: enhancedError } = await supabase
        .from('enhanced_profiles')
        .select('*')
        .eq('user_id', profile.id)
        .single();

      if (enhancedError && enhancedError.code !== 'PGRST116') {
        throw enhancedError;
      }

      // Use the utility function to merge profile and enhanced data
      const mergedProfile = mergeProfileData(profile, enhancedData);
      setEnhancedProfile(mergedProfile);
    } catch (err) {
      logger.error('Failed to fetch enhanced profile:', err);
      setError('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async (updatedProfile: Partial<EnhancedProfile>) => {
    if (!session || !profile || !enhancedProfile) return;

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      // Merge the updated fields with the current enhancedProfile
      const mergedProfile: EnhancedProfile = {
        ...enhancedProfile,
        ...updatedProfile,
        id: enhancedProfile.id, // Ensure id is always present
      };

      // Validate the updated profile
      const validation = validateInput(mergedProfile.full_name, 'name');
      if (!validation.isValid) {
        setError(validation.message);
        return;
      }

      // Split the data for the two tables
      const { profileData, enhancedProfileData } = splitProfileData(mergedProfile);

      // Update basic profile table
      const { error: profileError } = await supabase
        .from('profiles')
        .update(profileData)
        .eq('id', profile.id);

      if (profileError) throw profileError;

      // Update enhanced profile table
      const { error: enhancedError } = await supabase
        .from('enhanced_profiles')
        .upsert(enhancedProfileData, {
          onConflict: 'user_id'
        });

      if (enhancedError) throw enhancedError;

      setEnhancedProfile(mergedProfile);
      setSuccess('Profile updated successfully!');
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);

      logger.info('Profile updated successfully');
    } catch (err) {
      logger.error('Failed to update profile:', err);
      setError('Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
      </div>
    );
  }

  if (!enhancedProfile) {
    return (
      <div className="text-center py-8">
        <AlertCircle className="mx-auto h-12 w-12 text-status-error-text mb-4" />
        <p className="text-text-secondary">Unable to load profile data</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="bg-bg-secondary rounded-xl p-6 border border-bg-tertiary">
        <h1 className="text-3xl font-bold text-text-primary mb-2">Profile</h1>
        <p className="text-text-secondary">
          Manage your profile information and preferences
        </p>
      </div>

      {/* Status Messages */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-status-error-bg border border-status-error-border rounded-lg p-4 flex items-center space-x-3"
        >
          <AlertCircle className="h-5 w-5 text-status-error-text flex-shrink-0" />
          <p className="text-status-error-text">{error}</p>
        </motion.div>
      )}

      {success && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-status-success-bg border border-status-success-border rounded-lg p-4 flex items-center space-x-3"
        >
          <CheckCircle className="h-5 w-5 text-status-success-text flex-shrink-0" />
          <p className="text-status-success-text">{success}</p>
        </motion.div>
      )}

      {/* Profile Completion */}
      <ProfileCompletion profile={enhancedProfile} />

      {/* Advanced Profile Component */}
      <AdvancedProfile 
        profile={enhancedProfile} 
        onUpdate={handleProfileUpdate}
        saving={saving}
      />
    </div>
  );
};

export default Profile;
