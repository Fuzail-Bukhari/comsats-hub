import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { User } from '../../interface/user';
import { FaUser, FaUsers, FaFileAlt, FaStar } from 'react-icons/fa';
import { calculateSemester } from '../../components/services/calculateSemester';

const AdminDashboard: React.FC = () => {
  const [adminProfile, setAdminProfile] = useState<User | null>(null);
  const [userCount, setUserCount] = useState<number>(0);
  const [reviewCount, setReviewCount] = useState<number>(0);
  const [paperCount, setPaperCount] = useState<number>(0);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<User | null>(null);
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminProfile();
    fetchStats();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data, error } = await supabase.from('profiles').select('*'); // Example fetch
        if (error) throw error;
        setData(data);
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    };

    if (adminProfile?.is_admin) {
      fetchData();
    }
  }, [adminProfile]);

  const fetchAdminProfile = async () => {
    try {
      const { data: user, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.user.id)
        .single();

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      setAdminProfile(data);
      setFormData(data);
    } catch (err: any) {
      console.error('Error fetching admin profile:', err);
    }
  };

  const fetchStats = async () => {
    try {
      const { data: users, error: userError } = await supabase
        .from('profiles')
        .select('id');
      if (userError) throw userError;
      setUserCount(users.length);

      const { data: reviews, error: reviewError } = await supabase
        .from('reviews')
        .select('id');
      if (reviewError) throw reviewError;
      setReviewCount(reviews.length);

      const { data: papers, error: paperError } = await supabase
        .from('papers')
        .select('id');
      if (paperError) throw paperError;
      setPaperCount(papers.length);
    } catch (err: any) {
      console.error('Error fetching stats:', err);
    }
  };

  const handleEditClick = () => {
    setIsEditing(true);
  };

  const handleCancelClick = () => {
    setIsEditing(false);
    setFormData(adminProfile);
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
      const { data, error } = await supabase
        .from('profiles')
        .update({
          ...formData,
          starting_year: formData?.starting_year ? new Date(formData.starting_year).toISOString() : null,
          ending_year: formData?.ending_year ? new Date(formData.ending_year).toISOString() : null,
        })
        .eq('id', adminProfile?.id);

      if (error) {
        console.error('Supabase update error:', error);
        throw error;
      }

      if (data) {
        setAdminProfile(data[0]);
      }
      setIsEditing(false);
      fetchAdminProfile();
    } catch (err: any) {
      console.error('Error saving profile:', err);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (!adminProfile?.is_admin) return <div>Unauthorized</div>;

  return (
    <div className="min-h-screen bg-primaryBg py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <h1 className="text-3xl font-bold text-textPrimary">Admin Dashboard</h1>

        {adminProfile && (
          <div className="bg-secondaryBg shadow-lg rounded-2xl p-6">
            <h2 className="text-2xl font-semibold text-textPrimary mb-6">Admin Profile</h2>
            <div className="flex items-center space-x-6">
              {adminProfile.avatar_url ? (
                <img
                  src={adminProfile.avatar_url}
                  alt={adminProfile.full_name}
                  className="w-20 h-20 rounded-full object-cover border-4 border-primaryBg shadow-md"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-tertiaryBg flex items-center justify-center">
                  <FaUser className="text-accentColor text-3xl" />
                </div>
              )}
              <div>
                <p className="text-xl font-bold text-textPrimary">{adminProfile.full_name}</p>
                <p className="text-sm text-textSecondary">{adminProfile.email}</p>
              </div>
            </div>
          </div>
        )}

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
                    className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:border-accentColor focus:ring-2 focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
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
                    className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:border-accentColor focus:ring-2 focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-textSecondary mb-2">Department</label>
                  <input
                    type="text"
                    name="department"
                    value={formData?.department || ''}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:border-accentColor focus:ring-2 focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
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
                      className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:border-accentColor focus:ring-2 focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-textSecondary mb-2">End Year</label>
                    <input
                      type="month"
                      name="ending_year"
                      value={formData?.ending_year || ''}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:border-accentColor focus:ring-2 focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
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
                    className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:border-accentColor focus:ring-2 focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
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
              {adminProfile?.avatar_url ? (
                <img
                  src={adminProfile.avatar_url}
                  alt={adminProfile.full_name}
                  className="w-32 h-32 rounded-full object-cover border-4 border-primaryBg shadow-lg"
                />
              ) : (
                <div className="w-32 h-32 rounded-full bg-tertiaryBg flex items-center justify-center">
                  <FaUser className="text-accentColor text-4xl" />
                </div>
              )}
              <button
                onClick={handleEditClick}
                className="mt-6 px-6 py-2 rounded-full bg-accentColor text-textTertiary hover:bg-blue-700 transition duration-200"
              >
                Edit Profile
              </button>
            </div>

            <div className="md:col-span-2 space-y-6">
              <div className="bg-tertiaryBg rounded-xl p-6 shadow-md">
                <h3 className="text-xl font-semibold text-textPrimary mb-4">Academic Information</h3>
                <dl className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-sm font-medium text-textSecondary">Current Semester</dt>
                    <dd className="mt-1 text-lg font-bold text-accentColor">
                      {calculateSemester(adminProfile?.starting_year?.toString() || null, adminProfile?.ending_year?.toString() || null)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-textSecondary">Department</dt>
                    <dd className="mt-1 text-lg text-textPrimary">{adminProfile?.department || 'N/A'}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-textSecondary">Start Year</dt>
                    <dd className="mt-1 text-textPrimary">{adminProfile?.starting_year || 'N/A'}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-textSecondary">End Year</dt>
                    <dd className="mt-1 text-textPrimary">{adminProfile?.ending_year || 'N/A'}</dd>
                  </div>
                </dl>
              </div>

              <div className="bg-tertiaryBg rounded-xl p-6 shadow-md">
                <h3 className="text-xl font-semibold text-textPrimary mb-4">Personal Details</h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-textSecondary">Full Name</p>
                    <p className="text-textPrimary font-medium">{adminProfile?.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-textSecondary">Bio</p>
                    <p className="text-textPrimary whitespace-pre-line">{adminProfile?.bio || 'No bio provided'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-secondaryBg shadow-lg rounded-2xl p-6 hover:shadow-xl transition-shadow duration-200">
            <div className="flex items-center space-x-4">
              <FaUsers className="text-accentColor text-4xl" />
              <div>
                <p className="text-3xl font-bold text-textPrimary">{userCount}</p>
                <p className="text-sm text-textSecondary">Users</p>
              </div>
            </div>
          </div>
          <div className="bg-secondaryBg shadow-lg rounded-2xl p-6 hover:shadow-xl transition-shadow duration-200">
            <div className="flex items-center space-x-4">
              <FaStar className="text-accentColor text-4xl" />
              <div>
                <p className="text-3xl font-bold text-textPrimary">{reviewCount}</p>
                <p className="text-sm text-textSecondary">Reviews</p>
              </div>
            </div>
          </div>
          <div className="bg-secondaryBg shadow-lg rounded-2xl p-6 hover:shadow-xl transition-shadow duration-200">
            <div className="flex items-center space-x-4">
              <FaFileAlt className="text-accentColor text-4xl" />
              <div>
                <p className="text-3xl font-bold text-textPrimary">{paperCount}</p>
                <p className="text-sm text-textSecondary">Papers</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;