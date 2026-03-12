import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../components/AuthContext';
import { supabase } from '../../lib/supabase';
import { Profile as ProfileType } from '../../interface/profile';
import { EnhancedProfile, mergeProfileData, splitProfileData } from '../../interface/enhancedProfile';
import AdvancedProfile from '../../components/AdvancedProfile';
import ProfileCompletion from '../../components/ui/ProfileCompletion';
import { validateInput } from '../../utils/validation';
import { logger } from '../../utils/logger';
import { motion, AnimatePresence } from 'framer-motion';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { AlertCircle, CheckCircle } from 'lucide-react';

import { IoMdSchool } from 'react-icons/io';
import { MdEmail, MdPerson, MdCalendarToday } from 'react-icons/md';
import AvatarUpload, { uploadAvatarFile } from '../../components/ui/AvatarUpload';
import { calculateSemester } from '../../components/services/calculateSemester';
import { useNavigate } from 'react-router-dom';

const Profile: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileType | null>(null);
  const [enhancedProfile, setEnhancedProfile] = useState<EnhancedProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);


  // Memoized semester calculation
  const currentSemester = useMemo(() => {
    if (!profile?.starting_year || !profile?.ending_year) return 'N/A';
    return calculateSemester(profile.starting_year, profile.ending_year);
  }, [profile?.starting_year, profile?.ending_year]);



  useEffect(() => {
    if (user?.id) {
      fetchProfile();
    }
  }, [user?.id]);

  const fetchProfile = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      let currentProfileData = null;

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
          currentProfileData = insertData;
          setProfile(insertData);
        }
      } else if (profileError) {
        throw profileError;
      } else if (profileData) {
        currentProfileData = profileData;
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

      // Merge basic and enhanced profile data
      const mergedProfile = mergeProfileData(currentProfileData, enhancedData);
      setEnhancedProfile(mergedProfile);

      setLoading(false);
    } catch (err) {
      logger.error('Failed to fetch profile:', err);
      setError('Failed to load profile data');
      setLoading(false);
    }
  };



  const handleProfileUpdate = async (updatedProfile: Partial<EnhancedProfile>) => {
    if (!user?.id || !profile || !enhancedProfile) return;

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      // Upload pending avatar if user selected one
      let avatarUrl: string | undefined;
      if (pendingAvatarFile) {
        avatarUrl = await uploadAvatarFile(user.id, pendingAvatarFile, profile?.avatar_url);
        setPendingAvatarFile(null);
      }

      const mergedProfile: EnhancedProfile = {
        ...enhancedProfile,
        ...updatedProfile,
        ...(avatarUrl && { avatar_url: avatarUrl }),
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

  // if (loading) {
  //   return (
  //     <motion.div 
  //       initial={{ opacity: 0 }}
  //       animate={{ opacity: 1 }}
  //       className="flex items-center justify-center min-h-[50vh]"
  //     >
  //       <motion.div
  //         animate={{ rotate: 360 }}
  //         transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
  //         className="flex flex-col items-center gap-4"
  //       >
  //         <Loader2 className="h-12 w-12 text-accent" />
  //         <p className="text-text-secondary">Loading your profile...</p>
  //       </motion.div>
  //     </motion.div>
  //   );
  // }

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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
        >
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
              Profile Settings
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage your personal information and preferences
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className={`h-2.5 w-2.5 rounded-full ${saving ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`}></div>
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {saving ? 'Saving...' : 'Saved'}
              </span>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 text-sm bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-lg transition-colors shadow-sm"
            >
              Back to Dashboard
            </button>
          </div>
        </motion.div>

        {/* Status Messages */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-xl p-4 flex items-start gap-3"
            >
              <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-rose-800 dark:text-rose-200">Error</p>
                <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>
              </div>
            </motion.div>
          )}
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 flex items-start gap-3"
            >
              <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-emerald-800 dark:text-emerald-200">Success</p>
                <p className="text-sm text-emerald-700 dark:text-emerald-300">{success}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Profile Completion - only show when enhancedProfile is fully loaded */}
        {enhancedProfile && !loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
            <ProfileCompletion profile={enhancedProfile} />
          </motion.div>
        )}

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Sidebar - Profile Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 }}
            className="lg:col-span-1 space-y-6"
          >
            {loading || !profile ? (
              /* Profile Sidebar Skeleton */
              <>
                {/* Profile Info Card Skeleton */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
                  {/* Cover gradient */}
                  <div className="h-24 bg-gradient-to-r from-indigo-500 to-purple-600 relative">
                    <div className="absolute -bottom-12 left-1/2 -translate-x-1/2">
                      <Skeleton circle height={96} width={96} className="bg-gray-300 border-4 border-white dark:border-gray-800" />
                    </div>
                  </div>

                  <div className="pt-14 pb-6 px-6 text-center">
                    <Skeleton height={28} width="60%" className="mb-1 mx-auto bg-gray-300" />
                    <Skeleton height={16} width="50%" className="mb-3 mx-auto bg-gray-300" />
                    <Skeleton count={2} height={14} className="mb-1 bg-gray-300" />
                  </div>

                  <div className="border-t border-gray-100 dark:border-gray-700 px-6 py-4 space-y-3">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <Skeleton circle height={16} width={16} className='bg-gray-300'/>
                        <Skeleton height={16} width="70%" className='bg-gray-300' />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Stats Card Skeleton */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-5">
                  <Skeleton height={16} width={120} className="mb-4 bg-gray-300" />
                  <div className="grid grid-cols-2 gap-3">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 text-center">
                        <Skeleton height={32} width={40} className="mb-1 mx-auto bg-gray-300" />
                        <Skeleton height={12} width="60%" className="mx-auto bg-gray-300" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Account Info Skeleton */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-5">
                  <Skeleton height={16} width={80} className="mb-3" />
                  <div className="space-y-2.5">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="flex justify-between">
                        <Skeleton height={14} width="40%" className='bg-gray-300'/>
                        <Skeleton height={14} width="30%" className='bg-gray-300' />
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              /* Actual Profile Content */
              <>
                {/* Profile Info Card */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
                  {/* Cover gradient */}
                  <div className="h-24 bg-gradient-to-r from-indigo-500 to-purple-600 relative">
                    <div className="absolute -bottom-12 left-1/2 -translate-x-1/2">
                      <AvatarUpload
                        currentUrl={profile?.avatar_url}
                        name={profile?.full_name}
                        size="md"
                        onSelect={(file) => setPendingAvatarFile(file)}
                      />
                    </div>
                  </div>

                  <div className="pt-14 pb-6 px-6 text-center">
                    <div className="flex items-center justify-center gap-2 mb-1">
                      <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                        {profile?.full_name || 'Student'}
                      </h2>
                      {profile?.is_verified && (
                        <CheckCircle className="h-5 w-5 text-indigo-500 fill-indigo-100" />
                      )}
                    </div>
                    <p className="text-sm text-indigo-600 dark:text-indigo-400 font-medium">
                      {profile?.department || 'Department not set'}
                    </p>
                    {profile?.bio && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 whitespace-pre-line leading-relaxed">
                        {profile.bio}
                      </p>
                    )}
                  </div>

                  {/* Info rows */}
                  <div className="border-t border-gray-100 dark:border-gray-700 px-6 py-4 space-y-3">
                    <div className="flex items-center gap-3 text-sm">
                      <MdEmail className="text-gray-400 w-4 h-4 flex-shrink-0" />
                      <span className="text-gray-700 dark:text-gray-300 truncate">{profile?.email}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <IoMdSchool className="text-gray-400 w-4 h-4 flex-shrink-0" />
                      <span className="text-gray-700 dark:text-gray-300">Semester {currentSemester}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <MdCalendarToday className="text-gray-400 w-4 h-4 flex-shrink-0" />
                      <span className="text-gray-700 dark:text-gray-300">
                        {profile?.starting_year
                          ? `${new Date(profile.starting_year).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} — ${profile.ending_year ? new Date(profile.ending_year).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Present'}`
                          : 'Timeline not set'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <MdPerson className="text-gray-400 w-4 h-4 flex-shrink-0" />
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${profile?.is_verified
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                          : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                        }`}>
                        {profile?.is_verified ? 'Verified' : 'Unverified'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Stats Card */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-5">
                  <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-4">
                    Profile Summary
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-3 text-center">
                      <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                        {enhancedProfile?.skills?.length || 0}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Skills</p>
                    </div>
                    <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-3 text-center">
                      <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                        {enhancedProfile?.achievements?.length || 0}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Achievements</p>
                    </div>
                    <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-3 text-center">
                      <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                        {enhancedProfile?.social_links?.length || 0}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Links</p>
                    </div>
                    <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-3 text-center">
                      <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                        {enhancedProfile?.interests?.length || 0}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Interests</p>
                    </div>
                  </div>
                </div>

                {/* Account Info */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-5">
                  <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                    Account
                  </h3>
                  <div className="space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Member since</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {profile?.created_at ? new Date(profile.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Last updated</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {profile?.updated_at ? new Date(profile.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => fetchProfile()}
                    className="w-full mt-4 px-4 py-2 text-sm bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors"
                  >
                    Refresh Data
                  </button>
                </div>
              </>
            )}
          </motion.div>

          {/* Right Column - Advanced Profile - only render when enhancedProfile is available */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2"
          >
            {!loading && enhancedProfile ?
              (
                <AdvancedProfile
                  profile={enhancedProfile}
                  onUpdate={handleProfileUpdate}
                  saving={saving}
                />
              ) : 
              (
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
                  {/* Advanced Profile Skeleton */}
                  <div className="p-6">
                    {/* Tabs Skeleton */}
                    <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
                      <div className="flex space-x-8">
                        {[...Array(4)].map((_, i) => (
                          <div key={i} className="flex items-center gap-2 pb-3">
                            <Skeleton height={20} width={80} className='bg-gray-300'/>
                            <Skeleton circle height={20} width={20} className='bg-gray-300'/>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Content Skeleton */}
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <Skeleton height={28} width={200} className='bg-gray-300'/>
                        <Skeleton height={36} width={120} className='bg-gray-300'/>
                      </div>

                      {/* Cards Grid Skeleton */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[...Array(6)].map((_, i) => (
                          <div key={i} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 border border-gray-200 dark:border-gray-600">
                            <div className="flex items-center justify-between mb-2">
                              <Skeleton height={18} width="70%" className='bg-gray-300'/>
                              <Skeleton height={16} width={40} className='bg-gray-300'/>
                            </div>
                            <Skeleton height={14} width="90%" className="mb-2" />
                            <div className="flex justify-between items-center">
                              <Skeleton height={8} width="60%" className='bg-gray-300'/>
                              <Skeleton height={24} width={60} className='bg-gray-300'/>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Profile;