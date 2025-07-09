import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { Profile } from '../../interface/profile';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { calculateSemester } from '../../components/services/calculateSemester';
import { useAuthStore } from '../../stores/authStore';
import { motion, AnimatePresence } from 'framer-motion';
import { FiEdit, FiSave, FiX, FiExternalLink } from 'react-icons/fi';
import { FaRobot, FaCode, FaBook, FaGraduationCap, FaUserCircle } from 'react-icons/fa';
import { IoMdSchool } from 'react-icons/io';
import { MdEmail, MdPerson, MdCalendarToday } from 'react-icons/md';
import { Mail, Settings, User } from 'lucide-react';
import { sanitizeInput, isValidEmail } from '../../utils/validation';
import { logger } from '../../utils/logger';
import ProfileCompletion from '../../components/ui/ProfileCompletion';
import { EnhancedProfile, mergeProfileData } from '../../interface/enhancedProfile';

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

const UserDashboard = () => {
  const { handleError } = useOutletContext<{ handleError: (error: any) => Promise<void> }>();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<Profile>>({});
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [darkMode, setDarkMode] = useState(localStorage.getItem("theme") === "dark");
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Memoized semester calculation
  const currentSemester = useMemo(() => {
    if (!profile?.starting_year || !profile?.ending_year) return 'N/A';
    return calculateSemester(profile.starting_year, profile.ending_year);
  }, [profile?.starting_year, profile?.ending_year]);

  // Handle form input changes with validation
  const handleInputChange = useCallback((field: keyof Profile, value: string | number) => {
    const sanitizedValue = typeof value === 'string' ? sanitizeInput(value) : value;
    
    setFormData(prev => ({ ...prev, [field]: sanitizedValue }));
    
    // Clear specific field error when user starts typing
    if (formErrors[field as keyof FormErrors]) {
      setFormErrors(prev => ({ ...prev, [field]: undefined }));
    }
  }, [formErrors]);

  const fetchProfile = async () => {
    try {
      setStatus('loading');
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();

      if (authError || !authUser) {
        navigate('/login');
        throw new Error(authError?.message || 'Authentication required');
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (error) throw error;

      setProfile(data);
      setFormData(data);
      setStatus('success');
    } catch (err: any) {
      setStatus('error');
      setError(err.message || 'Failed to load profile');
      await handleError(err);
    }
  };

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  useEffect(() => { fetchProfile(); }, []);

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
      
      // Success feedback could be added here
      
    } catch (err: any) {
      logger.error('Profile update failed', err);
      setError(err.message || 'Update failed. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Form field component with validation
  const FormField = ({ 
    label, 
    name, 
    type = 'text', 
    value, 
    error, 
    placeholder,
    as = 'input',
    rows 
  }: {
    label: string;
    name: keyof Profile;
    type?: string;
    value: string | number | undefined;
    error?: string;
    placeholder?: string;
    as?: 'input' | 'textarea';
    rows?: number;
  }) => {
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
          onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => 
            handleInputChange(name, type === 'number' ? parseInt(e.target.value) || 0 : e.target.value)
          }
          placeholder={placeholder}
          rows={rows}
          className={`w-full px-4 py-2 rounded-lg border ${
            error 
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
          <ConnectionStatus />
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
            profile={mergeProfileData(profile, null)}
          />
        )}

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/inbox')}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-600 transition-all duration-200 text-left"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-indigo-100 dark:bg-indigo-900/30 p-3 rounded-lg">
                <Mail className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Inbox</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Check your messages</p>
              </div>
            </div>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/profile')}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:border-emerald-300 dark:hover:border-emerald-600 transition-all duration-200 text-left"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-emerald-100 dark:bg-emerald-900/30 p-3 rounded-lg">
                <User className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Profile</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Edit your profile</p>
              </div>
            </div>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/settings')}
            className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:border-amber-300 dark:hover:border-amber-600 transition-all duration-200 text-left"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-amber-100 dark:bg-amber-900/30 p-3 rounded-lg">
                <Settings className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Settings</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Manage preferences</p>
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
                onClick={() => navigate('/profile/verification')}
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
                    <label htmlFor="theme" className="cursor-pointer shrink-0 flex items-center gap-2">
                      <span className="hidden sm:inline text-sm text-gray-600 dark:text-gray-400">
                        {darkMode ? "Dark" : "Light"}
                      </span>
                      <input
                        id="theme"
                        type="checkbox"
                        checked={darkMode}
                        onChange={() => setDarkMode(!darkMode)}
                        className="sr-only"
                        aria-label={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
                      />
                      <div 
                        className="w-10 h-6 bg-gray-300 dark:bg-gray-700 rounded-full p-1 transition-colors focus-within:ring-2 focus-within:ring-indigo-500"
                        role="switch"
                        aria-checked={darkMode}
                      >
                        <div className={`w-4 h-4 bg-white rounded-full transition-transform ${darkMode ? "translate-x-4" : ""}`} />
                      </div>
                    </label>
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all"
                    >
                      <FiEdit /> Edit
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setIsEditing(false)}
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
                      <input
                        type="text"
                        name="avatar_url"
                        value={formData.avatar_url || ''}
                        onChange={(e) => handleInputChange('avatar_url', e.target.value)}
                        placeholder="https://example.com/avatar.jpg"
                        className={`w-full px-4 py-2 rounded-lg border ${
                          formErrors.avatar_url 
                            ? 'border-red-500 dark:border-red-400' 
                            : 'border-gray-300 dark:border-gray-600'
                        } bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent`}
                        aria-invalid={formErrors.avatar_url ? 'true' : 'false'}
                      />
                      {formErrors.avatar_url && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
                          {formErrors.avatar_url}
                        </p>
                      )}
                    </div>

                    <div className="space-y-4">
                      <FormField
                        label="Full Name"
                        name="full_name"
                        value={formData.full_name}
                        error={formErrors.full_name}
                        placeholder="Enter your full name"
                      />

                      <FormField
                        label="Email"
                        name="email"
                        type="email"
                        value={formData.email}
                        error={formErrors.email}
                        placeholder="your@email.com"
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
                          onChange={(e) => setFormData({ ...formData, starting_year: e.target.value ? new Date(e.target.value + '-01').toISOString().split('T')[0] : undefined })}
                          className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Year</label>
                        <input
                          type="month"
                          name="ending_year"
                          value={formData.ending_year ? new Date(formData.ending_year).toISOString().slice(0, 7) : ''}
                          onChange={(e) => setFormData({ ...formData, ending_year: e.target.value ? new Date(e.target.value + '-01').toISOString().split('T')[0] : undefined })}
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
      </div>
    </div>
  );
};

export default UserDashboard;