import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../../components/AuthContext';
import { supabase } from '../../lib/supabase';
import { Profile as ProfileType } from '../../interface/profile';
import { EnhancedProfile, mergeProfileData, splitProfileData } from '../../interface/enhancedProfile';
import AdvancedProfile from '../../components/AdvancedProfile';
import ProfileCompletion from '../../components/ui/ProfileCompletion';
import { validateInput, sanitizeInput, isValidEmail } from '../../utils/validation';
import { logger } from '../../utils/logger';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { FiEdit, FiSave, FiX } from 'react-icons/fi';
import { FaUserCircle } from 'react-icons/fa';
import { IoMdSchool } from 'react-icons/io';
import { MdEmail, MdPerson, MdCalendarToday } from 'react-icons/md';
import { calculateSemester } from '../../components/services/calculateSemester';
import { useNavigate } from 'react-router-dom';

// Form validation interface
interface FormErrors {
  full_name?: string;
  email?: string;
  avatar_url?: string;
  department?: string;
  bio?: string;
}

// Validate URL format
const isValidURL = (url: string): boolean => {
  try {
    new URL(url);
    return url.startsWith('http://') || url.startsWith('https://');
  } catch {
    return false;
  }
};

// Validate form data
const validateFormData = (data: Partial<ProfileType>): FormErrors => {
  const errors: FormErrors = {};

  if (data.full_name && data.full_name.trim().length < 2) {
    errors.full_name = 'Full name must be at least 2 characters';
  }

  if (data.email && !isValidEmail(data.email)) {
    errors.email = 'Please enter a valid email address';
  }

  if (data.avatar_url && data.avatar_url.trim() && !isValidURL(data.avatar_url)) {
    errors.avatar_url = 'Please enter a valid URL';
  }

  if (data.bio && data.bio.length > 500) {
    errors.bio = 'Bio must be less than 500 characters';
  }

  return errors;
};

const Profile: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileType | null>(null);
  const [enhancedProfile, setEnhancedProfile] = useState<EnhancedProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<ProfileType>>({});
  const [formErrors, setFormErrors] = useState<FormErrors>({});

  // Memoized semester calculation
  const currentSemester = useMemo(() => {
    if (!profile?.starting_year || !profile?.ending_year) return 'N/A';
    return calculateSemester(profile.starting_year, profile.ending_year);
  }, [profile?.starting_year, profile?.ending_year]);

  // Handle form input changes with validation
  const handleInputChange = useCallback((field: keyof ProfileType, value: string | number) => {
    const sanitizedValue = typeof value === 'string' ? sanitizeInput(value) : value;
    
    setFormData(prev => ({ ...prev, [field]: sanitizedValue }));
    
    // Clear specific field error when user starts typing
    if (formErrors[field as keyof FormErrors]) {
      setFormErrors(prev => ({ ...prev, [field]: undefined }));
    }
  }, [formErrors]);

  useEffect(() => {
    if (user?.id) {
      fetchProfile();
    }
  }, [user?.id]);

  useEffect(() => {
    if (profile) {
      fetchEnhancedProfile();
    }
  }, [profile]);

  const fetchProfile = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError && profileError.code === 'PGRST116') {
        // Profile doesn't exist, create it
        console.log('Profile not found, creating new profile for user:', user.id);
        
        const { data: insertData, error: insertError } = await supabase
          .from('profiles')
          .insert([
            {
              id: user.id,
              email: user.email,
              full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || '',
              is_admin: false,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
          ])
          .select('*')
          .single();

        if (insertError) {
          console.error('Error creating profile:', insertError);
          throw insertError;
        }

        if (insertData) {
          console.log('Profile created successfully:', insertData);
          setProfile(insertData);
        }
      } else if (profileError) {
        throw profileError;
      } else if (profileData) {
        setProfile(profileData);
      }
      
      // Fetch enhanced profile data - use maybeSingle() instead of single() to handle missing records gracefully
      const { data: enhancedData, error: enhancedError } = await supabase
        .from('enhanced_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      // Enhanced profile is optional, so we don't throw error if it doesn't exist
      if (enhancedError) {
        console.warn('Enhanced profile fetch warning:', enhancedError.message);
      }

      // setProfile is already handled above based on whether profile was found or created
      setEnhancedProfile(enhancedData || null);
      if (profile) {
        setFormData(profile);
      }
      setLoading(false);
    } catch (err) {
      logger.error('Failed to fetch profile:', err);
      setError('Failed to load profile data');
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      if (!user?.id) throw new Error('User not authenticated');

      // Validate form data
      const errors = validateFormData(formData);
      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }

      setSaving(true);
      setError(null);

      // Sanitize all string inputs before saving
      const sanitizedData = {
        ...formData,
        full_name: formData.full_name ? sanitizeInput(formData.full_name) : undefined,
        email: formData.email ? sanitizeInput(formData.email.toLowerCase()) : undefined,
        department: formData.department ? sanitizeInput(formData.department) : undefined,
        bio: formData.bio ? sanitizeInput(formData.bio) : undefined,
        avatar_url: formData.avatar_url ? formData.avatar_url.trim() : undefined,
      };

      const { data, error } = await supabase
        .from('profiles')
        .update(sanitizedData)
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);
      setIsEditing(false);
      setFormErrors({});
      setSuccess('Profile updated successfully!');
      setTimeout(() => setSuccess(null), 3000);
      
    } catch (err: any) {
      logger.error('Profile update failed', err);
      setError(err.message || 'Update failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const fetchEnhancedProfile = async () => {
    if (!profile || !user?.id) return;

    try {
      setError(null);

      const { data: enhancedData, error: enhancedError } = await supabase
        .from('enhanced_profiles')
        .select('*')
        .eq('user_id', profile.id)
        .maybeSingle();

      if (enhancedError) {
        console.warn('Enhanced profile fetch warning:', enhancedError.message);
      }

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
    if (!user?.id || !profile || !enhancedProfile) return;

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const mergedProfile: EnhancedProfile = {
        ...enhancedProfile,
        ...updatedProfile,
        id: enhancedProfile.id,
      };

      const validation = validateInput(mergedProfile.full_name, 'name');
      if (!validation.isValid) {
        setError(validation.message);
        return;
      }

      const { profileData, enhancedProfileData } = splitProfileData(mergedProfile);

      const { error: profileError } = await supabase
        .from('profiles')
        .update(profileData)
        .eq('id', profile.id);

      if (profileError) throw profileError;

      const { error: enhancedError } = await supabase
        .from('enhanced_profiles')
        .upsert(enhancedProfileData, {
          onConflict: 'user_id'
        });

      if (enhancedError) throw enhancedError;

      setEnhancedProfile(mergedProfile);
      setSuccess('Profile updated successfully!');
      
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
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex items-center justify-center min-h-[50vh]"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="flex flex-col items-center gap-4"
        >
          <Loader2 className="h-12 w-12 text-accent" />
          <p className="text-text-secondary">Loading your profile...</p>
        </motion.div>
      </motion.div>
    );
  }

  if (!user) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center py-12"
      >
        <div className="bg-status-error-bg/30 p-6 rounded-full inline-block mb-6">
          <AlertCircle className="h-12 w-12 text-status-error-text mx-auto" />
        </div>
        <h3 className="text-xl font-semibold text-text-primary mb-2">
          Authentication Required
        </h3>
        <p className="text-text-secondary max-w-md mx-auto mb-6">
          Please log in to view your profile information
        </p>
        <button
          onClick={() => window.location.href = '/login'}
          className="px-6 py-3 bg-accent hover:bg-accent-hover text-text-tertiary rounded-lg shadow-sm hover:shadow-accent transition-all"
        >
          Go to Login
        </button>
      </motion.div>
    );
  }

  if (!enhancedProfile && !loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center py-12"
      >
        <div className="bg-status-error-bg/30 p-6 rounded-full inline-block mb-6">
          <AlertCircle className="h-12 w-12 text-status-error-text mx-auto" />
        </div>
        <h3 className="text-xl font-semibold text-text-primary mb-2">
          Profile Unavailable
        </h3>
        <p className="text-text-secondary max-w-md mx-auto mb-6">
          We couldn't load your profile data. Please try again.
        </p>
        <div className="flex justify-center gap-4">
          <button
            onClick={() => fetchProfile()}
            className="px-6 py-3 bg-accent hover:bg-accent-hover text-text-tertiary rounded-lg shadow-sm hover:shadow-accent transition-all"
          >
            Try Again
          </button>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-bg-tertiary hover:bg-bg-quaternary text-text-primary rounded-lg transition-all"
          >
            Refresh Page
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header Section */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-r from-accent/5 to-accent/10 rounded-2xl p-6 border border-bg-tertiary shadow-sm"
      >
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text-primary mb-1">
              Profile Settings
            </h1>
            <p className="text-text-secondary">
              Manage your personal information and account preferences
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className={`h-3 w-3 rounded-full ${
              saving ? 'bg-amber-500' : 'bg-emerald-500'
            }`}></div>
            <span className="text-sm text-text-secondary">
              {saving ? 'Saving changes...' : 'All changes saved'}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Status Messages */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-status-error-bg border-l-4 border-status-error-text rounded-lg p-4 flex items-start gap-3 shadow-md"
          >
            <AlertCircle className="h-5 w-5 text-status-error-text flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-status-error-text">Error</h3>
              <p className="text-status-error-text/90">{error}</p>
            </div>
          </motion.div>
        )}

        {success && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-status-success-bg border-l-4 border-status-success-text rounded-lg p-4 flex items-start gap-3 shadow-md"
          >
            <CheckCircle className="h-5 w-5 text-status-success-text flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-status-success-text">Success</h3>
              <p className="text-status-success-text/90">{success}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Profile Completion */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <ProfileCompletion profile={enhancedProfile!} />
      </motion.div>

      {/* Advanced Profile Component */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-bg-primary rounded-2xl border border-bg-tertiary shadow-sm overflow-hidden"
      >
        <AdvancedProfile 
          profile={enhancedProfile!} 
          onUpdate={handleProfileUpdate}
          saving={saving}
        />
      </motion.div>

      {/* Footer Actions */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex flex-col sm:flex-row justify-between gap-4 pt-4 border-t border-bg-tertiary"
      >
        <div className="text-sm text-text-secondary">
          Last updated: {new Date(profile?.updated_at || profile?.created_at || '').toLocaleString()}
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => fetchProfile()}
            className="px-4 py-2 text-sm bg-bg-tertiary hover:bg-bg-quaternary text-text-primary rounded-lg transition-all"
          >
            Refresh Data
          </button>
          <button
            onClick={() => window.location.href = '/dashboard'}
            className="px-4 py-2 text-sm bg-accent/10 hover:bg-accent/20 text-accent rounded-lg transition-all"
          >
            Back to Dashboard
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default Profile;