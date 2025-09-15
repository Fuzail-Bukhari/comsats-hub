import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { Profile } from '../../interface/profile';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { calculateSemester } from '../../components/services/calculateSemester';
import { useAuth } from '../../components/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { FiEdit, FiSave, FiX, FiExternalLink } from 'react-icons/fi';
import { FaRobot, FaCode, FaBook, FaGraduationCap, FaUserCircle } from 'react-icons/fa';
import { IoMdSchool } from 'react-icons/io';
import { MdEmail, MdPerson, MdCalendarToday } from 'react-icons/md';
import { Settings, User, Users, MessageSquare } from 'lucide-react';
import { sanitizeInput, isValidEmail } from '../../utils/validation';
import { logger } from '../../utils/logger';
import ProfileCompletion from '../../components/ui/ProfileCompletion';
import { mergeProfileData, EnhancedProfileTableData } from '../../interface/enhancedProfile';
import NotificationsPanel from '../../components/NotificationsPanel';
import TeamDashboard from '../../components/TeamDashboard';

const AI_TOOLS = [
  {
    name: "Grok AI",
    description: "Advanced coding assistant for real-time programming help",
    url: "https://grok.com/chat",
    icon: <FaCode className="text-indigo-500" />,
    bg: "bg-indigo-50 dark:bg-indigo-900/20"
  },
  {
    name: "DeepSeek",
    description: "Intelligent study companion for personalized learning",
    url: "https://chat.deepseek.com/a/chat",
    icon: <FaBook className="text-emerald-500" />,
    bg: "bg-emerald-50 dark:bg-emerald-900/20"
  },
  {
    name: "ChatGPT",
    description: "General-purpose AI for research and writing",
    url: "https://chat.openai.com",
    icon: <FaRobot className="text-purple-500" />,
    bg: "bg-purple-50 dark:bg-purple-900/20"
  },
  {
    name: "Copilot",
    description: "AI pair programmer for code completion",
    url: "https://copilot.github.com",
    icon: <FaGraduationCap className="text-amber-500" />,
    bg: "bg-amber-50 dark:bg-amber-900/20"
  }
];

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
const validateFormData = (data: Partial<Profile>): FormErrors => {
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

// Form field component with validation - moved outside main component to prevent re-creation
const FormField = React.memo(({
  label,
  name,
  type = 'text',
  value,
  error,
  placeholder,
  as = 'input',
  rows,
  onChange
}: {
  label: string;
  name: keyof Profile;
  type?: string;
  value: string | number | undefined;
  error?: string;
  placeholder?: string;
  as?: 'input' | 'textarea';
  rows?: number;
  onChange: (name: keyof Profile, value: string | number) => void;
}) => {
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newValue = type === 'number' ? parseInt(e.target.value) || 0 : e.target.value;
    onChange(name, newValue);
  }, [name, type, onChange]);

  const Component = as;
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        {label}
      </label>
      <Component
        type={as === 'input' ? type : undefined}
        name={name}
        value={value || ''}
        onChange={handleChange}
        placeholder={placeholder}
        rows={rows}
        className={`w-full px-4 py-2 rounded-lg border ${error
            ? 'border-red-500 dark:border-red-400 focus:ring-red-500'
            : 'border-gray-300 dark:border-gray-600 focus:ring-indigo-500'
          } bg-transparent focus:ring-2 focus:border-transparent transition-colors`}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${name}-error` : undefined}
      />
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});

const UserDashboard = () => {
  const { handleError } = useOutletContext<{ handleError: (error: any) => Promise<void> }>();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [enhancedProfile, setEnhancedProfile] = useState<EnhancedProfileTableData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<Profile>>({});
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [showVerificationMessage, setShowVerificationMessage] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  // Memoized semester calculation
  const currentSemester = useMemo(() => {
    if (!profile?.starting_year || !profile?.ending_year) return 'N/A';
    return calculateSemester(profile.starting_year, profile.ending_year);
  }, [profile?.starting_year, profile?.ending_year]);

  // Handle form input changes with validation
  const handleInputChange = useCallback((field: keyof Profile, value: string | number) => {
    let sanitizedValue = value;
    
    if (typeof value === 'string') {
      // For certain fields, we want to preserve spaces and only remove dangerous characters
      if (field === 'full_name' || field === 'bio' || field === 'department') {
        // Remove only dangerous HTML characters but preserve spaces
        sanitizedValue = value.replace(/[<>]/g, '');
      } else {
        // For URLs and other fields, use full sanitization
        sanitizedValue = sanitizeInput(value);
      }
    }
    
    setFormData(prev => ({ ...prev, [field]: sanitizedValue }));
    
    // Clear specific field error when user starts typing
    setFormErrors(prev => {
      if (prev[field as keyof FormErrors]) {
        const newErrors = { ...prev };
        delete newErrors[field as keyof FormErrors];
        return newErrors;
      }
      return prev;
    });
  }, []);  // Handle date input changes
  const handleDateChange = useCallback((field: 'starting_year' | 'ending_year', value: string) => {
    const dateValue = value ? new Date(value + '-01').toISOString().split('T')[0] : undefined;
    setFormData(prev => ({ ...prev, [field]: dateValue }));
  }, []);

  // Handle entering edit mode
  const handleEditClick = useCallback(() => {
    if (profile) {
      setFormData(profile); // Ensure form data is current
      setFormErrors({}); // Clear any previous errors
    }
    setIsEditing(true);
  }, [profile]);

  // Handle canceling edit mode
  const handleCancelEdit = useCallback(() => {
    if (profile) {
      setFormData(profile); // Reset form data to original values
      setFormErrors({}); // Clear any errors
    }
    setIsEditing(false);
  }, [profile]);

  const fetchProfile = async () => {
    try {
      setStatus('loading');
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();

      if (authError || !authUser) {
        navigate('/login');
        throw new Error(authError?.message || 'Authentication required');
      }

      // Fetch basic profile data
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (profileError && profileError.code === 'PGRST116') {
        // Profile doesn't exist, create it
        console.log('Profile not found, creating new profile for user:', authUser.id);

        const { data: insertData, error: insertError } = await supabase
          .from('profiles')
          .insert([
            {
              id: authUser.id,
              email: authUser.email,
              full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || '',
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
        .eq('user_id', authUser.id)
        .maybeSingle();

      // Enhanced profile is optional, so we don't throw error if it doesn't exist
      if (enhancedError) {
        console.warn('Enhanced profile fetch warning:', enhancedError.message);
      }

      // Set enhanced profile
      setEnhancedProfile(enhancedData || null);
      setStatus('success');
    } catch (err: any) {
      setStatus('error');
      setError(err.message || 'Failed to load profile');
      await handleError(err);
    }
  };

  useEffect(() => { fetchProfile(); }, []);

  // Update formData when profile changes
  useEffect(() => {
    if (profile) {
      setFormData(profile);
    }
  }, [profile]);

  const handleSave = async () => {
    try {
      if (!user?.id) throw new Error('User not authenticated');

      // Validate form data
      const errors = validateFormData(formData);
      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }

      setIsSaving(true);
      setError('');

      // Sanitize all string inputs before saving - preserve internal spaces for text fields
      const sanitizedData = {
        ...formData,
        full_name: formData.full_name ? formData.full_name.replace(/[<>]/g, '').trim() : undefined,
        email: formData.email ? sanitizeInput(formData.email.toLowerCase()) : undefined,
        department: formData.department ? formData.department.replace(/[<>]/g, '').trim() : undefined,
        bio: formData.bio ? formData.bio.replace(/[<>]/g, '').trim() : undefined,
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

      // Success feedback could be added here

    } catch (err: any) {
      logger.error('Profile update failed', err);
      setError(err.message || 'Update failed. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle team management button click
  const handleTeamManagementClick = () => {
    if (!profile?.is_verified) {
      setShowVerificationMessage(true);
      // Hide the message after 3 seconds
      setTimeout(() => setShowVerificationMessage(false), 3000);
    } else {
      navigate('/team-management');
    }
  };



  const ConnectionStatus = () => (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${status === 'success' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200' :
      status === 'error' ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-200' :
        'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'
      }`}>
      {status === 'success' ? 'Connected' : status === 'error' ? 'Error' : 'Connecting...'}
    </span>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex justify-between items-center"
        >
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
              Student Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {profile?.department || 'COMSATS University'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <NotificationsPanel />
            <ConnectionStatus />
          </div>
        </motion.div>

        {/* Error Alert */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-rose-100 dark:bg-rose-900/30 text-rose-800 dark:text-rose-200 p-4 rounded-xl"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Profile Completion */}
        {profile && (
          <ProfileCompletion
            profile={mergeProfileData(profile, enhancedProfile)}
          />
        )}

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/profile')}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-600 transition-all duration-200 text-left"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-indigo-100 dark:bg-indigo-900/30 p-3 rounded-lg">
                <User className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Profile</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Manage your profile</p>
              </div>
            </div>
          </motion.button>

          <motion.button
            whileHover={{ scale: profile?.is_verified ? 1.02 : 1 }}
            whileTap={{ scale: profile?.is_verified ? 0.98 : 1 }}
            onClick={handleTeamManagementClick}
            disabled={!profile?.is_verified}
            className={`bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 transition-all duration-200 text-left relative ${profile?.is_verified
                ? 'hover:border-emerald-300 dark:hover:border-emerald-600 cursor-pointer'
                : 'opacity-60 cursor-not-allowed'
              }`}
          >
            <div className="flex items-center space-x-3">
              <div className={`p-3 rounded-lg ${profile?.is_verified
                  ? 'bg-emerald-100 dark:bg-emerald-900/30'
                  : 'bg-gray-100 dark:bg-gray-700'
                }`}>
                <Users className={`h-6 w-6 ${profile?.is_verified
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-gray-400'
                  }`} />
              </div>
              <div>
                <h3 className={`font-semibold ${profile?.is_verified
                    ? 'text-gray-900 dark:text-white'
                    : 'text-gray-500 dark:text-gray-400'
                  }`}>
                  Team Up
                  {!profile?.is_verified && <span className="text-xs ml-2 text-gray-400">(Verification Required)</span>}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Find teammates & create teams</p>
              </div>
            </div>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/settings')}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-600 transition-all duration-200 text-left"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-indigo-100 dark:bg-indigo-900/30 p-3 rounded-lg">
                <Settings className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Settings</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Adjust your preferences</p>
              </div>
            </div>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/feedback')}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:border-orange-300 dark:hover:border-orange-600 transition-all duration-200 text-left"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-orange-100 dark:bg-orange-900/30 p-3 rounded-lg">
                <MessageSquare className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Feedback</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Share your thoughts</p>
              </div>
            </div>
          </motion.button>
        </motion.div>

        {/* verify you profile msg and btn */}
        {profile ? (
          <AnimatePresence>
            {!profile?.is_verified && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                onClick={() => navigate(`/profile/verification/${profile.id}`)}
                className="bg-status-warning-bg text-status-warning-text p-4 rounded-xl underline leading-4 cursor-pointer"
              >
                Please verify your profile to access all features.
              </motion.div>
            )}
          </AnimatePresence>
        ) : (
          <>
          </>
        )}

        {/* Profile Section */}
        {profile ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-700"
          >
            <div className="p-6 md:p-8">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {isEditing ? 'Edit Profile' : 'My Profile'}
                </h2>
                {!isEditing ? (
                  <div className='flex items-center justify-end gap-2'>
                    <button
                      onClick={handleEditClick}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all"
                    >
                      <FiEdit /> Edit
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={handleCancelEdit}
                      className="flex items-center gap-2 px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-lg transition-all"
                    >
                      <FiX /> Cancel
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={isSaving}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-all"
                    >
                      <FiSave /> {isSaving ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                )}
              </div>

              {isEditing ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div className="flex flex-col items-center">
                      {profile?.avatar_url ? (
                        <img
                          src={profile?.avatar_url || "/default-avatar.png"}
                          alt={profile.full_name}
                          className="w-32 h-32 rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-lg mb-4"
                        />
                      ) : (
                        <div className="w-32 h-32 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mb-4">
                          <FaUserCircle className="text-indigo-500 dark:text-indigo-400 text-5xl" />
                        </div>
                      )}
                      <FormField
                        label="Avatar URL"
                        name="avatar_url"
                        value={formData.avatar_url}
                        error={formErrors.avatar_url}
                        placeholder="https://example.com/avatar.jpg"
                        onChange={handleInputChange}
                      />
                    </div>

                    <div className="space-y-4">
                      <FormField
                        label="Full Name"
                        name="full_name"
                        value={formData.full_name}
                        error={formErrors.full_name}
                        placeholder="Enter your full name"
                        onChange={handleInputChange}
                      />

                      <FormField
                        label="Email"
                        name="email"
                        type="email"
                        value={formData.email}
                        error={formErrors.email}
                        placeholder="your@email.com"
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        label="Department"
                        name="department"
                        value={formData.department}
                        error={formErrors.department}
                        placeholder="e.g., Computer Science"
                        onChange={handleInputChange}
                      />
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Current Semester</label>
                        <div className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                          {currentSemester}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Year</label>
                        <input
                          type="month"
                          name="starting_year"
                          value={formData.starting_year ? new Date(formData.starting_year).toISOString().slice(0, 7) : ''}
                          onChange={(e) => handleDateChange('starting_year', e.target.value)}
                          className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Year</label>
                        <input
                          type="month"
                          name="ending_year"
                          value={formData.ending_year ? new Date(formData.ending_year).toISOString().slice(0, 7) : ''}
                          onChange={(e) => handleDateChange('ending_year', e.target.value)}
                          className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        />
                      </div>
                    </div>

                    <FormField
                      label="Bio"
                      name="bio"
                      value={formData.bio}
                      error={formErrors.bio}
                      placeholder="Tell us about yourself... (max 500 characters)"
                      as="textarea"
                      rows={3}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {/* Profile Card */}
                  <div className="md:col-span-1">
                    <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-xl p-6 h-full flex flex-col items-center">
                      {profile.avatar_url ? (
                        <img
                          src={profile.avatar_url}
                          alt={profile.full_name}
                          className="w-32 h-32 rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-lg mb-6"
                        />
                      ) : (
                        <div className="w-32 h-32 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mb-6">
                          <FaUserCircle className="text-indigo-500 dark:text-indigo-400 text-5xl" />
                        </div>
                      )}

                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{profile.full_name}</h3>
                      <p className="text-indigo-600 dark:text-indigo-400 mb-4">{profile.department}</p>

                      <div className="w-full mt-auto space-y-3">
                        <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                          <MdEmail className="text-indigo-500 dark:text-indigo-400" />
                          <span>{profile.email}</span>
                        </div>
                        <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                          <IoMdSchool className="text-indigo-500 dark:text-indigo-400" />
                          <span>Semester {currentSemester}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Academic Info */}
                  <div className="md:col-span-2 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-white dark:bg-gray-700/50 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white mb-4">
                          <MdPerson className="text-indigo-500 dark:text-indigo-400" />
                          Personal Details
                        </h3>
                        <div className="space-y-3">
                          <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Full Name</p>
                            <p className="text-gray-900 dark:text-white">{profile.full_name}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Bio</p>
                            <p className="text-gray-900 dark:text-white whitespace-pre-line">
                              {profile.bio || 'No bio provided'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white dark:bg-gray-700/50 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                        <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white mb-4">
                          <MdCalendarToday className="text-indigo-500 dark:text-indigo-400" />
                          Academic Timeline
                        </h3>
                        <div className="space-y-3">
                          <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Start Year</p>
                            <p className="text-gray-900 dark:text-white">
                              {profile.starting_year ? new Date(profile.starting_year).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) : 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">End Year</p>
                            <p className="text-gray-900 dark:text-white">
                              {profile.ending_year ? new Date(profile.ending_year).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) : 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Current Semester</p>
                            <p className="text-indigo-600 dark:text-indigo-400 font-medium">
                              {currentSemester}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <div className="text-center py-12">
            <div className="inline-block p-4 bg-indigo-100 dark:bg-indigo-900/30 rounded-full mb-4">
              <FaUserCircle className="text-indigo-500 dark:text-indigo-400 text-4xl animate-pulse" />
            </div>
            <p className="text-gray-600 dark:text-gray-400">
              {status === 'loading' ? 'Loading your profile...' : 'Profile not available'}
            </p>
          </div>
        )}

        {/* AI Tools Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-700"
        >
          <div className="p-6 md:p-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              AI Study Assistants
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-2xl">
              Supercharge your learning with these powerful AI tools recommended for COMSATS students.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {AI_TOOLS.map((tool, index) => (
                <motion.a
                  key={index}
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -5 }}
                  className="group block"
                >
                  <div className={`${tool.bg} p-5 rounded-xl border border-gray-200 dark:border-gray-700 group-hover:border-indigo-300 dark:group-hover:border-indigo-500 transition-all h-full flex flex-col`}>
                    <div className="w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                      {tool.icon}
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {tool.name}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 flex-grow">
                      {tool.description}
                    </p>
                    <div className="flex items-center text-indigo-600 dark:text-indigo-400 text-sm font-medium">
                      Visit tool <FiExternalLink className="ml-1" />
                    </div>
                  </div>
                </motion.a>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Team Dashboard Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <TeamDashboard />
        </motion.div>

        {/* Feedback Widget */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-12"
        >
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-2xl border border-indigo-200 dark:border-indigo-800 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-indigo-100 dark:bg-indigo-900/30 p-3 rounded-lg">
                  <MessageSquare className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Help us improve ComsatsHub
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    Your feedback shapes our future features and improvements
                  </p>
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate('/feedback')}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center gap-2"
              >
                <MessageSquare className="h-4 w-4" />
                Give Feedback
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Verification Message Toast */}
        <AnimatePresence>
          {showVerificationMessage && (
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.9 }}
              onClick={() => {
                setShowVerificationMessage(false);
                navigate('/profile/verification');
              }}
              className="fixed bottom-4 right-4 bg-amber-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 max-w-sm cursor-pointer hover:bg-amber-600 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <div>
                  <p className="font-medium">Verification Required</p>
                  <p className="text-sm opacity-90">Click to verify your profile and access team features</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default UserDashboard;