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
import { User, Users, Loader2 } from 'lucide-react';
import { sanitizeInput, isValidEmail } from '../../utils/validation';
import { logger } from '../../utils/logger';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import ProfileCompletion from '../../components/ui/ProfileCompletion';
import { mergeProfileData, EnhancedProfileTableData } from '../../interface/enhancedProfile';
import NotificationsPanel from '../../components/NotificationsPanel';
import TeamDashboard from '../../components/TeamDashboard';
import VerificationBanner from '../../components/ui/VerificationBanner';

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

  // Memoized profile completion check - hide completion bar if profile is complete
  const shouldShowProfileCompletion = useMemo(() => {
    if (!profile) return true; // Show completion bar if no profile

    // Always show completion bar for now - let the ProfileCompletion component handle the logic
    return true;
  }, [profile]);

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





  const ConnectionStatus = () => (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${status === 'success' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200' :
      status === 'error' ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-200' :
        'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'
      }`}>
      {status === 'success' ? 'Connected' : status === 'error' ? 'Error' : 'Connecting...'}
    </span>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex justify-between items-center"
        >
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
              {profile?.full_name ? `Welcome, ${profile.full_name.split(' ')[0]}` : 'Student Dashboard'}
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {profile?.department || 'COMSATS University'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <NotificationsPanel />
            <ConnectionStatus />
          </div>
        </motion.div>

        {/* Banners */}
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

        {/* Only show ProfileCompletion when profile data is loaded and status is success */}
        {profile && status === 'success' && shouldShowProfileCompletion && (
          <ProfileCompletion profile={mergeProfileData(profile, enhancedProfile)} />
        )}
        {profile && <VerificationBanner profile={profile} />}

        {/* Profile Summary Card */}
        {status === 'success' && profile ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row items-center gap-6 p-6">
              {/* Avatar */}
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name}
                  className="w-20 h-20 rounded-full object-cover border-4 border-indigo-100 dark:border-indigo-900/40 shadow-md flex-shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 flex items-center justify-center flex-shrink-0">
                  <FaUserCircle className="text-indigo-500 dark:text-indigo-400 text-4xl" />
                </div>
              )}

              {/* Info */}
              <div className="flex-1 text-center sm:text-left min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white truncate">{profile.full_name}</h2>
                  <span className={`inline-flex items-center self-center sm:self-auto px-2 py-0.5 rounded-full text-xs font-medium ${profile?.is_verified
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                      : 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200'
                    }`}>
                    {profile?.is_verified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
                <p className="text-sm text-indigo-600 dark:text-indigo-400 mb-2">{profile.department || 'Department not set'}</p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-sm text-gray-600 dark:text-gray-400">
                  <span className="flex items-center gap-1.5">
                    <MdEmail className="text-gray-400 dark:text-gray-500" /> {profile.email}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <IoMdSchool className="text-gray-400 dark:text-gray-500" /> Semester {currentSemester}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MdCalendarToday className="text-gray-400 dark:text-gray-500" />
                    {profile.created_at ? `Since ${new Date(profile.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}` : 'N/A'}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {!isEditing ? (
                  <>
                    <button
                      onClick={handleEditClick}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                      <FiEdit className="w-4 h-4" /> Edit Profile
                    </button>
                    <button
                      onClick={() => navigate('/profile')}
                      className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg transition-colors"
                    >
                      Full Profile
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={handleCancelEdit}
                      className="flex items-center gap-2 px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 text-sm rounded-lg transition-colors"
                    >
                      <FiX className="w-4 h-4" /> Cancel
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={isSaving}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors"
                    >
                      <FiSave className="w-4 h-4" /> {isSaving ? 'Saving...' : 'Save'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Expandable Edit Form */}
            <AnimatePresence>
              {isEditing && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden border-t border-gray-200 dark:border-gray-700"
                >
                  <div className="p-6 md:p-8 bg-gray-50 dark:bg-gray-800/50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div className="flex flex-col items-center">
                          {profile?.avatar_url ? (
                            <img
                              src={profile?.avatar_url || "/default-avatar.png"}
                              alt={profile.full_name}
                              className="w-24 h-24 rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-lg mb-4"
                            />
                          ) : (
                            <div className="w-24 h-24 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mb-4">
                              <FaUserCircle className="text-indigo-500 dark:text-indigo-400 text-4xl" />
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
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : status === 'loading' ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-6"
          >
            {/* Profile Skeleton */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
              <div className="flex items-center gap-4 mb-4">
                <Skeleton circle height={64} width={64} />
                <div className="flex-1">
                  <Skeleton height={24} width="60%" className="mb-2" />
                  <Skeleton height={16} width="40%" />
                </div>
              </div>
              <Skeleton height={40} className="mb-3" />
              <div className="grid grid-cols-2 gap-4">
                <Skeleton height={60} />
                <Skeleton height={60} />
              </div>
            </div>
            
            {/* Quick Access & AI Tools Skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                {/* Quick Access Skeleton */}
                <div>
                  <Skeleton height={24} width={150} className="mb-3" />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
                        <Skeleton height={20} width="70%" className="mb-2" />
                        <Skeleton height={16} width="90%" />
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* AI Tools Skeleton */}
                <div>
                  <Skeleton height={24} width={120} className="mb-3" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
                        <div className="flex items-center gap-3 mb-2">
                          <Skeleton circle height={24} width={24} />
                          <Skeleton height={20} width="60%" />
                        </div>
                        <Skeleton height={16} width="85%" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Sidebar Skeleton */}
              <div className="space-y-6">
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
                  <Skeleton height={20} width="80%" className="mb-3" />
                  <div className="space-y-3">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <Skeleton circle height={16} width={16} />
                        <Skeleton height={16} width="70%" />
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
                  <Skeleton height={20} width="80%" className="mb-3" />
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <Skeleton circle height={16} width={16} />
                        <Skeleton height={16} width="70%" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}

        {/* Main Content: Two-Column Layout - only show when data is loaded */}
        {status === 'success' && profile && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Tools & Navigation */}
            <div className="lg:col-span-2 space-y-6">
              {/* Quick Access */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <FaCode className="text-indigo-500" /> Quick Access
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <button
                    onClick={() => navigate('/faculty-review')}
                    className="group bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-600 shadow-sm hover:shadow-md transition-all text-left"
                  >
                    <div className="bg-indigo-100 dark:bg-indigo-900/30 w-10 h-10 rounded-lg flex items-center justify-center mb-3">
                      <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Faculty Reviews</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Rate & review your teachers</p>
                  </button>

                  <button
                    onClick={() => navigate('/gpa-calculator')}
                    className="group bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-emerald-300 dark:hover:border-emerald-600 shadow-sm hover:shadow-md transition-all text-left"
                  >
                    <div className="bg-emerald-100 dark:bg-emerald-900/30 w-10 h-10 rounded-lg flex items-center justify-center mb-3">
                      <FaGraduationCap className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">GPA Calculator</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Calculate your semester GPA</p>
                  </button>

                  <button
                    onClick={() => navigate('/timetable-builder')}
                    className="group bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-purple-300 dark:hover:border-purple-600 shadow-sm hover:shadow-md transition-all text-left"
                  >
                    <div className="bg-purple-100 dark:bg-purple-900/30 w-10 h-10 rounded-lg flex items-center justify-center mb-3">
                      <MdCalendarToday className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">Timetable Builder</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Build your class schedule</p>
                  </button>
                </div>
              </motion.div>

              {/* AI Study Assistants */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
                  <FaRobot className="text-purple-500" /> AI Study Assistants
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                  AI tools recommended for COMSATS students
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {AI_TOOLS.map((tool, index) => (
                    <motion.a
                      key={index}
                      href={tool.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{ y: -3 }}
                      className="group block"
                    >
                      <div className={`${tool.bg} p-4 rounded-xl border border-gray-200 dark:border-gray-700 group-hover:border-indigo-300 dark:group-hover:border-indigo-500 transition-all h-full`}>
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 text-xl">
                            {tool.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              {tool.name}
                            </h3>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5 line-clamp-2">
                              {tool.description}
                            </p>
                            <span className="inline-flex items-center text-indigo-600 dark:text-indigo-400 text-xs font-medium mt-2">
                              Open <FiExternalLink className="ml-1 w-3 h-3" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.a>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Right Column - Academic & Account Details */}
            <div className="space-y-6">
              {/* Academic Details */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm"
              >
                <div className="p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white mb-4 uppercase tracking-wide">
                    <FaGraduationCap className="text-indigo-500" /> Academics
                  </h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500 dark:text-gray-400">Semester</span>
                      <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">{currentSemester}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500 dark:text-gray-400">Department</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">{profile?.department || 'Not Set'}</span>
                    </div>
                    <hr className="border-gray-100 dark:border-gray-700" />
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500 dark:text-gray-400">Start</span>
                      <span className="text-sm text-gray-900 dark:text-white">
                        {profile?.starting_year ? new Date(profile.starting_year).toLocaleDateString('en-US', { year: 'numeric', month: 'short' }) : 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500 dark:text-gray-400">End</span>
                      <span className="text-sm text-gray-900 dark:text-white">
                        {profile?.ending_year ? new Date(profile.ending_year).toLocaleDateString('en-US', { year: 'numeric', month: 'short' }) : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Bio */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm"
              >
                <div className="p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white mb-3 uppercase tracking-wide">
                    <MdPerson className="text-indigo-500" /> About
                  </h3>
                  <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line leading-relaxed">
                    {profile?.bio || 'No bio provided. Click "Edit Profile" to add one.'}
                  </p>
                </div>
              </motion.div>

              {/* Account Info */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm"
              >
                <div className="p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white mb-4 uppercase tracking-wide">
                    <User className="w-4 h-4 text-purple-500" /> Account
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500 dark:text-gray-400">Member Since</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {profile?.created_at ? new Date(profile.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500 dark:text-gray-400">Status</span>
                      <ConnectionStatus />
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}

        {/* Team Dashboard - Full Width */}
        {status === 'success' && profile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <TeamDashboard />
          </motion.div>
        )}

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