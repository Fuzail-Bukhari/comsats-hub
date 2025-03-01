import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { User } from '../../interface/user';
import { FaUser, FaUsers, FaFileAlt, FaStar, FaWrench } from 'react-icons/fa';
import { calculateSemester } from '../../components/services/calculateSemester';

interface MaintenanceConfig {
  enabled: boolean;
  message: string;
  estimated_time: string;
  updated_at?: string;
}

const AdminDashboard: React.FC = () => {
  const [adminProfile, setAdminProfile] = useState<User | null>(null);
  const [userCount, setUserCount] = useState<number>(0);
  const [reviewCount, setReviewCount] = useState<number>(0);
  const [paperCount, setPaperCount] = useState<number>(0);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<User | null>(null);
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [maintenanceConfig, setMaintenanceConfig] = useState<MaintenanceConfig | null>(null);
  const [maintenanceUpdatedAt, setMaintenanceUpdatedAt] = useState<string | null>(null);
  const [isEditingMaintenance, setIsEditingMaintenance] = useState(false);
  const [maintenanceForm, setMaintenanceForm] = useState<MaintenanceConfig>({
    enabled: false,
    message: '',
    estimated_time: '',
  });
  const [maintenanceError, setMaintenanceError] = useState<string>('');

  useEffect(() => {
    fetchAdminProfile();
    fetchStats();
    fetchMaintenanceMode();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data, error } = await supabase.from('profiles').select('*');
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
      const { data: users, error: userError } = await supabase.from('profiles').select('id');
      if (userError) throw userError;
      setUserCount(users.length);

      const { data: reviews, error: reviewError } = await supabase.from('reviews').select('id');
      if (reviewError) throw reviewError;
      setReviewCount(reviews.length);

      const { data: papers, error: paperError } = await supabase.from('papers').select('id');
      if (paperError) throw paperError;
      setPaperCount(papers.length);
    } catch (err: any) {
      console.error('Error fetching stats:', err);
    }
  };

  const fetchMaintenanceMode = async () => {
    try {
      const { data, error } = await supabase
        .from('website_config')
        .select('config_value, updated_at')
        .eq('config_key', 'is_maintenance_mode')
        .maybeSingle();

      if (error) {
        console.error('Error fetching maintenance mode:', error);
        setMaintenanceError('Failed to fetch maintenance mode: ' + error.message);
        return;
      }

      if (data?.config_value) {
        setMaintenanceConfig({
          enabled: data.config_value.enabled,
          message: data.config_value.message,
          estimated_time: data.config_value.estimated_time,
        });
        setMaintenanceForm({
          enabled: data.config_value.enabled,
          message: data.config_value.message,
          estimated_time: data.config_value.estimated_time,
        });
        setMaintenanceUpdatedAt(data.updated_at || null);
      } else {
        setMaintenanceConfig({
          enabled: false,
          message: 'The website is currently under maintenance. Please check back later.',
          estimated_time: '2 hours',
        });
        setMaintenanceForm({
          enabled: false,
          message: 'The website is currently under maintenance. Please check back later.',
          estimated_time: '2 hours',
        });
        setMaintenanceUpdatedAt(null);
      }
    } catch (err: any) {
      console.error('Unexpected error fetching maintenance mode:', err);
      setMaintenanceError('Unexpected error fetching maintenance mode: ' + err.message);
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

  const handleEditMaintenanceClick = () => {
    setIsEditingMaintenance(true);
  };

  const handleCancelMaintenanceClick = () => {
    setIsEditingMaintenance(false);
    setMaintenanceForm(maintenanceConfig || { enabled: false, message: '', estimated_time: '' });
  };

  const handleMaintenanceInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    if (name === 'enabled') {
      setMaintenanceForm((prev) => ({
        ...prev,
        enabled: (e.target as HTMLInputElement).checked,
      }));
    } else {
      setMaintenanceForm((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSaveMaintenanceClick = async () => {
    try {
      const { error } = await supabase
        .from('website_config')
        .upsert(
          {
            config_key: 'is_maintenance_mode',
            config_value: maintenanceForm,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'config_key' }
        );

      if (error) {
        console.error('Supabase update error:', error);
        setMaintenanceError('Failed to update maintenance mode: ' + error.message);
        return;
      }

      setMaintenanceConfig(maintenanceForm);
      setMaintenanceUpdatedAt(new Date().toISOString());
      setIsEditingMaintenance(false);
      setMaintenanceError('');
      alert('Maintenance mode updated successfully!');
    } catch (err: any) {
      console.error('Error saving maintenance mode:', err);
      setMaintenanceError('Error saving maintenance mode: ' + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-primaryBg py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <h1 className="text-3xl font-bold text-textPrimary mb-4 md:mb-0">Admin Dashboard</h1>
          <div className="flex items-center space-x-4">
            <div className="h-10 w-10 rounded-full bg-tertiaryBg flex items-center justify-center">
              <FaUser className="text-accentColor text-xl" />
            </div>
            <div>
              <p className="text-sm text-textSecondary">Logged in as</p>
              <p className="font-medium text-textPrimary">{adminProfile?.full_name}</p>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <div className="bg-secondaryBg rounded-xl p-6 flex items-center space-x-4 hover:transform hover:scale-[1.02] transition-all">
            <div className="p-3 rounded-lg bg-tertiaryBg">
              <FaUsers className="text-accentColor text-2xl" />
            </div>
            <div>
              <p className="text-3xl font-bold text-textPrimary">{userCount}</p>
              <p className="text-sm text-textSecondary">Total Users</p>
            </div>
          </div>
          <div className="bg-secondaryBg rounded-xl p-6 flex items-center space-x-4 hover:transform hover:scale-[1.02] transition-all">
            <div className="p-3 rounded-lg bg-tertiaryBg">
              <FaStar className="text-accentColor text-2xl" />
            </div>
            <div>
              <p className="text-3xl font-bold text-textPrimary">{reviewCount}</p>
              <p className="text-sm text-textSecondary">Faculty Reviews</p>
            </div>
          </div>
          <div className="bg-secondaryBg rounded-xl p-6 flex items-center space-x-4 hover:transform hover:scale-[1.02] transition-all">
            <div className="p-3 rounded-lg bg-tertiaryBg">
              <FaFileAlt className="text-accentColor text-2xl" />
            </div>
            <div>
              <p className="text-3xl font-bold text-textPrimary">{paperCount}</p>
              <p className="text-sm text-textSecondary">Study Papers</p>
            </div>
          </div>
        </div>

        {/* Profile Section */}
        <div className="bg-secondaryBg rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-textPrimary">Admin Profile</h2>
            <button
              onClick={isEditing ? handleCancelClick : handleEditClick}
              className="px-4 py-2 rounded-lg font-medium bg-tertiaryBg text-textPrimary hover:bg-quaternaryBg transition-colors"
            >
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>

          {isEditing ? (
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
              <div className="flex justify-end md:col-span-2 space-x-4 pt-6">
                <button
                  onClick={handleSaveClick}
                  className="px-6 py-2 rounded-lg font-medium bg-accentColor text-textTertiary hover:bg-accentColorHover transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="md:col-span-1 flex flex-col items-center space-y-4">
                {adminProfile?.avatar_url ? (
                  <img
                    src={adminProfile.avatar_url}
                    alt={adminProfile.full_name}
                    className="w-32 h-32 rounded-full object-cover border-4 border-primaryBg"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full bg-tertiaryBg flex items-center justify-center">
                    <FaUser className="text-accentColor text-4xl" />
                  </div>
                )}
              </div>

              <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-tertiaryBg rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-textPrimary mb-4">Academic Info</h3>
                  <dl className="space-y-3">
                    <div>
                      <dt className="text-sm text-textSecondary">Current Semester</dt>
                      <dd className="text-textPrimary font-medium">
                        {calculateSemester(adminProfile?.starting_year?.toString() || null, adminProfile?.ending_year?.toString() || null)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-textSecondary">Department</dt>
                      <dd className="text-textPrimary">{adminProfile?.department || 'N/A'}</dd>
                    </div>
                  </dl>
                </div>

                <div className="bg-tertiaryBg rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-textPrimary mb-4">Timeline</h3>
                  <dl className="space-y-3">
                    <div>
                      <dt className="text-sm text-textSecondary">Start Year</dt>
                      <dd className="text-textPrimary">{adminProfile?.starting_year || 'N/A'}</dd>
                    </div>
                    <div>
                      <dt className="text-sm text-textSecondary">End Year</dt>
                      <dd className="text-textPrimary">{adminProfile?.ending_year || 'N/A'}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Maintenance Section */}
        <div className="bg-secondaryBg rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-textPrimary flex items-center gap-2">
              <FaWrench className="text-accentColor" />
              Maintenance Mode
            </h2>
            <button
              onClick={isEditingMaintenance ? handleCancelMaintenanceClick : handleEditMaintenanceClick}
              className="px-4 py-2 rounded-lg font-medium bg-tertiaryBg text-textPrimary hover:bg-quaternaryBg transition-colors"
            >
              {isEditingMaintenance ? 'Cancel' : 'Edit Settings'}
            </button>
          </div>

          {maintenanceError && (
            <div className="mb-6 p-4 rounded-lg bg-errorBg text-errorText">
              {maintenanceError}
            </div>
          )}

          {isEditingMaintenance ? (
            <div className="space-y-6">
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="maintenance-enabled"
                  name="enabled"
                  checked={maintenanceForm.enabled}
                  onChange={handleMaintenanceInputChange}
                  className="h-5 w-5 text-accentColor rounded focus:ring-accentColor border-quaternaryBg"
                />
                <label htmlFor="maintenance-enabled" className="text-sm font-medium text-textPrimary">
                  Enable Maintenance Mode
                </label>
              </div>
              <div>
                <label htmlFor="maintenance-message" className="block text-sm font-medium text-textPrimary mb-2">
                  Custom Message
                </label>
                <textarea
                  id="maintenance-message"
                  name="message"
                  value={maintenanceForm.message}
                  onChange={handleMaintenanceInputChange}
                  rows={4}
                  className="w-full px-4 py-2 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary focus:ring-2 focus:ring-accentColor transition-colors"
                  placeholder="Enter maintenance message..."
                />
              </div>
              <div>
                <label htmlFor="maintenance-estimated-time" className="block text-sm font-medium text-textPrimary mb-2">
                  Estimated Downtime
                </label>
                <input
                  type="text"
                  id="maintenance-estimated-time"
                  name="estimated_time"
                  value={maintenanceForm.estimated_time}
                  onChange={handleMaintenanceInputChange}
                  className="w-full px-4 py-2 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary focus:ring-2 focus:ring-accentColor transition-colors"
                  placeholder="e.g., 2 hours"
                />
                <p className="mt-1 text-sm text-textSecondary">
                  Enter the estimated downtime duration (e.g., "2 hours", "30 minutes").
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={handleSaveMaintenanceClick}
                  className="px-6 py-2 rounded-lg font-medium bg-accentColor text-textTertiary hover:bg-accentColorHover transition-colors"
                >
                  Save Settings
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-tertiaryBg rounded-lg">
                <div>
                  <p className="text-sm text-textSecondary">Current Status</p>
                  <p className={`text-lg font-medium ${maintenanceConfig?.enabled ? 'text-successText' : 'text-errorText'}`}>
                    {maintenanceConfig?.enabled ? 'Active' : 'Inactive'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-textSecondary">Last Updated</p>
                  <p className="text-textPrimary">
                    {maintenanceUpdatedAt ? new Date(maintenanceUpdatedAt).toLocaleString() : 'N/A'}
                  </p>
                </div>
              </div>
              <div className="p-4 bg-tertiaryBg rounded-lg">
                <p className="text-sm text-textSecondary mb-2">Display Message</p>
                <p className="text-textPrimary whitespace-pre-line">
                  {maintenanceConfig?.message || 'No custom message set'}
                </p>
              </div>
              <div className="p-4 bg-tertiaryBg rounded-lg">
                <p className="text-sm text-textSecondary mb-2">Estimated Downtime</p>
                <p className="text-textPrimary">
                  {maintenanceConfig?.estimated_time || 'Not specified'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;