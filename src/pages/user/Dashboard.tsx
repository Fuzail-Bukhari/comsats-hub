import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { User } from '../../interface/user';
import { FaUser } from 'react-icons/fa';
import { useNavigate, useOutletContext } from 'react-router-dom'; // Add this for navigation
import { calculateSemester } from '../../components/services/calculateSemester';
import { useAuthStore } from '../../stores/authStore'; // Import useAuthStore for user ID
import { FaRobot, FaCode, FaBook, FaGraduationCap } from 'react-icons/fa';
import { motion } from 'framer-motion';

const aiTools = [
  {
    name: "Grok AI",
    description: "Advanced coding assistant for real-time programming help and code optimization",
    url: "https://grok.com/chat",
    icon: <FaCode className="text-2xl" />,
    color: "bg-blue-100"
  },
  {
    name: "DeepSeek",
    description: "Intelligent study companion for personalized learning paths and knowledge deepening",
    url: "https://chat.deepseek.com/a/chat",
    icon: <FaBook className="text-2xl" />,
    color: "bg-green-100"
  },
  {
    name: "ChatGPT",
    description: "General-purpose AI for research, writing assistance, and problem solving",
    url: "https://chat.openai.com",
    icon: <FaRobot className="text-2xl" />,
    color: "bg-purple-100"
  },
  {
    name: "Copilot",
    description: "AI pair programmer for code completion and software development assistance",
    url: "https://copilot.github.com",
    icon: <FaGraduationCap className="text-2xl" />,
    color: "bg-yellow-100"
  }
];

const UserDashboard: React.FC = () => {
  const { handleError } = useOutletContext<{ handleError: (error: any) => Promise<void> }>();
  const [connectionStatus, setConnectionStatus] = useState<'testing' | 'success' | 'error'>('testing');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [profile, setProfile] = useState<User | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<User | null>(null);
  const navigate = useNavigate();
  const { user } = useAuthStore(); // Get the authenticated user from authStore

  // Define userId from the authenticated user
  const userId = user?.id; // Use the user ID from authStore

  const fetchUserProfile = async () => {
    try {
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
      if (authError) {
        await handleError(authError);
        navigate('/login');
        return;
      }
      if (!authUser) {
        setErrorMessage('Please log in to view your dashboard.');
        navigate('/login');
        return;
      }

      // console.log('Fetching profile for user ID:', authUser.id);

      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url, starting_year, ending_year, department, bio, email, is_admin, is_owner, banned, created_at')
        .eq('id', authUser.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') { // No rows found
          console.warn('Profile not found for user:', authUser.id);
          setErrorMessage('Profile not found. Please complete your profile.');
          setConnectionStatus('error');
          setProfile(null); // Ensure profile is null if not found
          return;
        }
        throw error;
      }

      setProfile(data);
      setFormData(data);
      setConnectionStatus('success');
    } catch (err: any) {
      console.error('Error fetching profile:', err.message || err);
      setConnectionStatus('error');
      setErrorMessage(err.message || 'An unexpected error occurred.');
      await handleError(err);
    }
  };

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const handleEditClick = () => {
    setIsEditing(true);
  };

  const handleCancelClick = () => {
    setIsEditing(false);
    setFormData(profile);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData!,
      [name]: value,
    }));
  };

  const handleSaveClick = async () => {
    try {
      if (!formData || !userId) {
        setErrorMessage('User data or ID missing.');
        console.error('Missing formData or userId:', { formData, userId });
        return;
      }

      // console.log('Updating profile for user:', userId, 'with data:', formData);

      const { data, error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          avatar_url: formData.avatar_url,
          starting_year: formData.starting_year ? new Date(formData.starting_year).toISOString() : null,
          ending_year: formData.ending_year ? new Date(formData.ending_year).toISOString() : null,
          department: formData.department,
          bio: formData.bio,
          email: formData.email, // Update email if allowed, ensure RLS permits
        })
        .eq('id', userId)
        .select(); // Ensure to select the updated data

      if (error) {
        console.error('Supabase update error:', error);
        setErrorMessage('Failed to save profile: ' + error.message);
        return;
      }

      // console.log('Profile updated successfully:', data);

      setProfile(formData); // Update local state
      setIsEditing(false);
      setConnectionStatus('success');
      setErrorMessage('');
    } catch (err: any) {
      console.error('Error saving profile:', err);
      setErrorMessage(err.message || 'An unexpected error occurred.');
    }
  };

  return (
    <div className="min-h-screen bg-primaryBg py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-textPrimary">Student Dashboard</h1>
          <div className={`px-3 py-1 rounded-full text-sm ${connectionStatus === 'success' ? 'bg-green-100 text-green-800' :
            connectionStatus === 'error' ? 'bg-red-100 text-red-800' :
              'bg-yellow-100 text-yellow-800'
            }`}>
            {connectionStatus === 'success' && 'Connected'}
            {connectionStatus === 'error' && 'Connection Error'}
            {connectionStatus === 'testing' && 'Connecting...'}
          </div>
        </div>

        {errorMessage && (
          <div className="bg-red-100 text-red-800 p-4 rounded-lg">
            {errorMessage}
          </div>
        )}

        {profile ? (
          <div className="bg-secondaryBg shadow-xl rounded-2xl p-6">
            <h2 className="text-2xl font-semibold text-textPrimary mb-6 border-b border-quaternaryBg pb-4">
              {isEditing ? 'Edit Profile' : 'My Profile'}
            </h2>

            {isEditing ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-textSecondary mb-2">Avatar URL</label>
                      <input
                        type="text"
                        name="avatar_url"
                        value={formData?.avatar_url || ''}
                        onChange={handleInputChange}
                        className="mt-1 pl-2 block w-full rounded-lg border-quaternaryBg shadow-sm focus:border-accentColor focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
                        placeholder="https://example.com/avatar.jpg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-textSecondary mb-2">Full Name</label>
                      <input
                        type="text"
                        name="full_name"
                        value={formData?.full_name || ''}
                        onChange={handleInputChange}
                        className="mt-1 pl-2 block w-full rounded-lg border-quaternaryBg shadow-sm focus:border-accentColor focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-textSecondary mb-2">Department</label>
                      <input
                        type="text"
                        name="department"
                        value={formData?.department || ''}
                        onChange={handleInputChange}
                        className="mt-1 pl-2 block w-full rounded-lg border-quaternaryBg shadow-sm focus:border-accentColor focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-textSecondary mb-2">Start Year</label>
                        <input
                          type="month"
                          name="starting_year"
                          value={formData?.starting_year || ''}
                          onChange={handleInputChange}
                          className="mt-1 pl-2 block w-full rounded-lg border-quaternaryBg shadow-sm focus:border-accentColor focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-textSecondary mb-2">End Year</label>
                        <input
                          type="month"
                          name="ending_year"
                          value={formData?.ending_year || ''}
                          onChange={handleInputChange}
                          className="mt-1 pl-2 block w-full rounded-lg border-quaternaryBg shadow-sm focus:border-accentColor focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-textSecondary mb-2">Bio</label>
                      <textarea
                        name="bio"
                        value={formData?.bio || ''}
                        onChange={handleInputChange}
                        rows={4}
                        className="mt-1 pl-2 block w-full rounded-lg border-quaternaryBg shadow-sm focus:border-accentColor focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
                        placeholder="Tell us about yourself..."
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-4 border-t border-quaternaryBg pt-6">
                  <button
                    onClick={handleCancelClick}
                    className="px-6 py-2 rounded-lg font-medium bg-tertiaryBg text-textPrimary hover:bg-quaternaryBg transition duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveClick}
                    className="px-6 py-2 rounded-lg font-medium bg-accentColor text-textTertiary hover:bg-blue-700 transition duration-200"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-1 flex flex-col items-center">
                  {profile.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.full_name}
                      className="w-32 h-32 rounded-full object-cover border-4 border-primaryBg shadow-lg"
                    />) : (
                    <div className="w-32 h-32 rounded-full bg-tertiaryBg flex items-center justify-center">
                      <FaUser className="text-accentColor text-xl" />
                    </div>
                  )}
                  <button
                    onClick={handleEditClick}
                    className="mt-6 px-6 py-2 rounded-full bg-accentColor text-textTertiary hover:bg-blue-700 transition duration-200"
                  >
                    Edit Profile
                  </button>
                </div>

                <div className="md:col-span-2 space-y-4">
                  <div className="bg-tertiaryBg rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-textPrimary mb-4">Academic Information</h3>
                    <dl className="grid grid-cols-2 gap-4">
                      <div>
                        <dt className="text-sm font-medium text-textSecondary">Current Semester</dt>
                        <dd className="mt-1 text-lg font-medium text-accentColor">
                          {calculateSemester(profile.starting_year?.toString() || null, profile.ending_year?.toString() || null)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-textSecondary">Department</dt>
                        <dd className="mt-1 text-lg text-textPrimary">{profile.department || 'N/A'}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-textSecondary">Start Year</dt>
                        <dd className="mt-1 text-textPrimary">{profile.starting_year || 'N/A'}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-textSecondary">End Year</dt>
                        <dd className="mt-1 text-textPrimary">{profile.ending_year || 'N/A'}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="bg-tertiaryBg rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-textPrimary mb-4">Personal Details</h3>
                    <div className="space-y-2">
                      <div>
                        <p className="text-sm font-medium text-textSecondary">Full Name</p>
                        <p className="text-textPrimary">{profile.full_name}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-textSecondary">Email</p>
                        <p className="text-textPrimary">{profile.email}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-textSecondary">Bio</p>
                        <p className="text-textPrimary whitespace-pre-line">{profile.bio || 'No bio provided'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center text-textPrimary animate-pulse">
            {connectionStatus === 'testing' ? 'Loading profile...' : 'No profile data available.'}
          </div>
        )}

        {/* AI Tools Section */}
        {profile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-secondaryBg rounded-2xl p-6 shadow-xl border border-quaternaryBg"
          >
            <h2 className="text-2xl font-semibold text-textPrimary mb-6">AI Study Tools</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {aiTools.map((tool, index) => (
                <a
                  key={index}
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-primaryBg p-5 rounded-xl border border-quaternaryBg hover:border-accentColorActive transition-all"
                >
                  <div className={`${tool.color} w-fit p-3 rounded-lg mb-4 transition-colors`}>
                    {React.cloneElement(tool.icon, { className: "text-xl" })}
                  </div>
                  <h3 className="text-lg font-semibold text-textPrimary mb-2 group-hover:text-accentColor transition-colors">
                    {tool.name}
                  </h3>
                  <p className="text-sm text-textSecondary leading-relaxed">
                    {tool.description}
                  </p>
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default UserDashboard;