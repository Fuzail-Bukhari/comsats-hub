import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { User } from '../../interface/user';
import { FaUser, FaUsers, FaFileAlt, FaStar, FaWrench, FaCheckCircle, FaIdCard, FaTimesCircle } from 'react-icons/fa';
import { calculateSemester } from '../../components/services/calculateSemester';
import { handleImportData } from '../../components/services/handleImportData';
import ImportButton from '../../components/ImportButton';

interface MaintenanceConfig {
  enabled: boolean;
  message: string;
  estimated_time: string;
  updated_at?: string;
}

interface VerificationRequest {
  id: number;
  user_id: string;
  student_card_path: string | null;
  registration_number: string;
  phone_number: string;
  status: 'pending' | 'approved' | 'rejected';
  submitted_at: string;
  rejection_reason?: string;
  user_full_name?: string;
  student_card_url?: string;
}

interface PendingReview {
  id: number;
  user_id: string;
  faculty_id: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  user_full_name?: string;
  faculty_name?: string;
  rejection_reason?: string;
}

interface RawVerificationRequest {
  id: number;
  user_id: string;
  student_card_path: string | null;
  registration_number: string;
  phone_number: string;
  status: 'pending' | 'approved' | 'rejected';
  submitted_at: string;
  rejection_reason?: string;
  profiles?: {
    full_name?: string;
  };
}

interface RawPendingReview {
  id: number;
  user_id: string;
  faculty_id: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  profiles?: {
    full_name?: string;
  };
  faculties?: {
    name?: string;
  };
  rejection_reason?: string;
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
  const [verificationRequests, setVerificationRequests] = useState<VerificationRequest[]>([]);
  const [pendingReviews, setPendingReviews] = useState<PendingReview[]>([]);
  const [actionError, setActionError] = useState<string>('');

  useEffect(() => {
    fetchAdminProfile();
    fetchStats();
    fetchMaintenanceMode();
    fetchVerificationRequests();
    fetchPendingReviews();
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

      const { data: reviews, error: reviewError } = await supabase.from('reviews').select('id').eq('status', 'approved');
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

  const fetchVerificationRequests = async () => {
    try {
      const { data, error } = await supabase
        .from('verifications')
        .select('*, profiles:profiles!user_id(full_name)')
        .eq('status', 'pending')
        .order('submitted_at', { ascending: false });

      if (error) {
        console.error('Error fetching verification requests:', error);
        setActionError('Failed to fetch verification requests: ' + error.message);
        return;
      }

      const requestsWithSignedUrls = await Promise.all(
        (data || []).map(async (req: RawVerificationRequest): Promise<VerificationRequest> => {
          if (!req.student_card_path) {
            return {
              id: req.id,
              user_id: req.user_id,
              student_card_path: null,
              student_card_url: undefined,
              registration_number: req.registration_number,
              phone_number: req.phone_number,
              status: req.status,
              submitted_at: req.submitted_at,
              rejection_reason: req.rejection_reason,
              user_full_name: req.profiles?.full_name,
            };
          }

          const { data: signedUrlData, error: signedUrlError } = await supabase.storage
            .from('student-cards')
            .createSignedUrl(req.student_card_path, 60 * 60); // URL valid for 1 hour

          if (signedUrlError) {
            console.error('Error generating signed URL for student card:', signedUrlError);
            return {
              id: req.id,
              user_id: req.user_id,
              student_card_path: req.student_card_path,
              student_card_url: undefined,
              registration_number: req.registration_number,
              phone_number: req.phone_number,
              status: req.status,
              submitted_at: req.submitted_at,
              rejection_reason: req.rejection_reason,
              user_full_name: req.profiles?.full_name,
            };
          }

          return {
            id: req.id,
            user_id: req.user_id,
            student_card_path: req.student_card_path,
            student_card_url: signedUrlData.signedUrl,
            registration_number: req.registration_number,
            phone_number: req.phone_number,
            status: req.status,
            submitted_at: req.submitted_at,
            rejection_reason: req.rejection_reason,
            user_full_name: req.profiles?.full_name,
          };
        })
      );

      setVerificationRequests(requestsWithSignedUrls);
    } catch (err: any) {
      console.error('Unexpected error fetching verification requests:', err);
      setActionError('Unexpected error: ' + err.message);
    }
  };

  const fetchPendingReviews = async () => {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('*, profiles:profiles!user_id(full_name), faculties:faculties!faculty_id(name)')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching pending reviews:', error);
        setActionError('Failed to fetch pending reviews: ' + error.message);
        return;
      }

      const pendingReviewsData = (data || []).map((req: RawPendingReview): PendingReview => ({
        id: req.id,
        user_id: req.user_id,
        faculty_id: req.faculty_id,
        rating: req.rating,
        comment: req.comment,
        status: req.status,
        created_at: req.created_at,
        user_full_name: req.profiles?.full_name,
        faculty_name: req.faculties?.name,
        rejection_reason: req.rejection_reason,
      }));

      setPendingReviews(pendingReviewsData);
    } catch (err: any) {
      console.error('Unexpected error fetching pending reviews:', err);
      setActionError('Unexpected error: ' + err.message);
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

  const handleVerificationAction = async (requestId: number, action: 'approve' | 'reject', rejectionReason?: string) => {
    try {
      const updates = {
        status: action === 'approve' ? 'approved' : 'rejected',
        reviewed_at: new Date().toISOString(),
        reviewed_by: adminProfile?.id,
        rejection_reason: action === 'reject' ? rejectionReason : null,
      };

      const { error } = await supabase
        .from('verifications')
        .update(updates)
        .eq('id', requestId);

      if (error) {
        console.error('Error updating verification request:', error);
        setActionError('Failed to update verification request: ' + error.message);
        return;
      }

      if (action === 'approve') {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ is_verified: true })
          .eq('id', verificationRequests.find((req) => req.id === requestId)?.user_id);

        if (profileError) {
          console.error('Error updating profile verification status:', profileError);
          setActionError('Failed to update profile verification status: ' + profileError.message);
          return;
        }
      }

      alert(`Verification request ${action === 'approve' ? 'approved' : 'rejected'} successfully!`);
      fetchVerificationRequests();
    } catch (err: any) {
      console.error('Unexpected error updating verification request:', err);
      setActionError('Unexpected error: ' + err.message);
    }
  };

  const handleReviewAction = async (reviewId: number, action: 'approve' | 'reject', rejectionReason?: string) => {
    try {
      const updates = {
        status: action === 'approve' ? 'approved' : 'rejected',
        rejection_reason: action === 'reject' ? rejectionReason : null,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('reviews')
        .update(updates)
        .eq('id', reviewId);

      if (error) {
        console.error('Error updating review:', error);
        setActionError('Failed to update review: ' + error.message);
        return;
      }

      alert(`Review ${action === 'approve' ? 'approved' : 'rejected'} successfully!`);
      fetchPendingReviews();
      fetchStats(); // Update review count
    } catch (err: any) {
      console.error('Unexpected error updating review:', err);
      setActionError('Unexpected error: ' + err.message);
    }
  };

  if (loading) return <div className="text-center text-gray-500">Loading...</div>;
  if (!adminProfile?.is_admin) return <div className="text-center text-red-500">Unauthorized</div>;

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

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <div className="bg-secondaryBg rounded-xl p-6 flex items-center space-x-4 hover:transform hover:scale-[1.02] transition-all shadow-lg">
            <div className="p-3 rounded-lg bg-tertiaryBg">
              <FaUsers className="text-accentColor text-2xl" />
            </div>
            <div>
              <p className="text-3xl font-bold text-textPrimary">{userCount}</p>
              <p className="text-sm text-textSecondary">Total Users</p>
            </div>
          </div>
          <div className="bg-secondaryBg rounded-xl p-6 flex items-center space-x-4 hover:transform hover:scale-[1.02] transition-all shadow-lg">
            <div className="p-3 rounded-lg bg-tertiaryBg">
              <FaStar className="text-accentColor text-2xl" />
            </div>
            <div>
              <p className="text-3xl font-bold text-textPrimary">{reviewCount}</p>
              <p className="text-sm text-textSecondary">Faculty Reviews</p>
            </div>
          </div>
          <div className="bg-secondaryBg rounded-xl p-6 flex items-center space-x-4 hover:transform hover:scale-[1.02] transition-all shadow-lg">
            <div className="p-3 rounded-lg bg-tertiaryBg">
              <FaFileAlt className="text-accentColor text-2xl" />
            </div>
            <div>
              <p className="text-3xl font-bold text-textPrimary">{paperCount}</p>
              <p className="text-sm text-textSecondary">Study Papers</p>
            </div>
          </div>
        </div>

        {/* Admin Profile Section */}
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
                  className="px-6 py-2 rounded-lg font-medium bg-accentColor text-textTertiary hover:bg-blue-700 transition-colors"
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
                    className="w-32 h-32 rounded-full object-cover border-4 border-tertiaryBg"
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

        {/* Maintenance Mode Section */}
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
            <div className="mb-6 p-4 rounded-lg bg-quaternaryBg border border-accentColor text-accentColor">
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
                <label htmlFor="maintenance-enabled" className="text-sm font-medium text-textSecondary">
                  Enable Maintenance Mode
                </label>
              </div>
              <div>
                <label htmlFor="maintenance-message" className="block text-sm font-medium text-textSecondary mb-2">
                  Custom Message
                </label>
                <textarea
                  id="maintenance-message"
                  name="message"
                  value={maintenanceForm.message}
                  onChange={handleMaintenanceInputChange}
                  rows={4}
                  className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:border-accentColor focus:ring-2 focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
                  placeholder="Enter maintenance message..."
                />
              </div>
              <div>
                <label htmlFor="maintenance-estimated-time" className="block text-sm font-medium text-textSecondary mb-2">
                  Estimated Downtime
                </label>
                <input
                  type="text"
                  id="maintenance-estimated-time"
                  name="estimated_time"
                  value={maintenanceForm.estimated_time}
                  onChange={handleMaintenanceInputChange}
                  className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:border-accentColor focus:ring-2 focus:ring-accentColor transition duration-200 bg-primaryBg text-textPrimary"
                  placeholder="e.g., 2 hours"
                />
                <p className="mt-1 text-sm text-textSecondary">
                  Enter the estimated downtime duration (e.g., "2 hours", "30 minutes").
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={handleSaveMaintenanceClick}
                  className="px-6 py-2 rounded-lg font-medium bg-accentColor text-textTertiary hover:bg-blue-700 transition-colors"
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
                  <p className={`text-lg font-medium ${maintenanceConfig?.enabled ? 'text-green-600' : 'text-red-600'}`}>
                    {maintenanceConfig?.enabled ? 'Active' : 'Inactive'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-textSecondary">Last Updated</p>
                  <p className="text-textPrimary">{maintenanceUpdatedAt ? new Date(maintenanceUpdatedAt).toLocaleString() : 'N/A'}</p>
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

        {/* Profile Verification Requests Section */}
        <div className="bg-secondaryBg rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-textPrimary flex items-center gap-2">
              <FaIdCard className="text-accentColor" />
              Profile Verification Requests
            </h2>
          </div>

          {actionError && (
            <div className="mb-6 p-4 rounded-lg bg-quaternaryBg border border-accentColor text-accentColor">
              {actionError}
            </div>
          )}

          {verificationRequests.length === 0 ? (
            <p className="text-center text-textSecondary">No pending verification requests.</p>
          ) : (
            <div className="space-y-6">
              {verificationRequests.map((request) => (
                <div key={request.id} className="p-6 bg-tertiaryBg rounded-lg">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <p className="text-lg font-medium text-textPrimary">{request.user_full_name}</p>
                      <p className="text-sm text-textSecondary">Submitted: {new Date(request.submitted_at).toLocaleString()}</p>
                    </div>
                    <div>{request.status === 'pending' && <span className="text-yellow-600">Pending</span>}</div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-textSecondary mb-2">Student Card</p>
                      {request.student_card_url ? (
                        <a
                          href={request.student_card_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accentColor hover:text-blue-700 underline"
                        >
                          View Student Card
                        </a>
                      ) : (
                        <p className="text-red-500">Unable to load student card image (file may be missing).</p>
                      )}
                    </div>
                    <div>
                      <p className="text-sm text-textSecondary mb-2">Registration Number</p>
                      <p className="text-textPrimary">{request.registration_number}</p>
                    </div>
                    <div>
                      <p className="text-sm text-textSecondary mb-2">Phone Number</p>
                      <p className="text-textPrimary">{request.phone_number}</p>
                    </div>
                  </div>
                  <div className="flex justify-end space-x-4 mt-6">
                    <button
                      onClick={() => {
                        const reason = prompt('Enter rejection reason (optional):');
                        handleVerificationAction(request.id, 'reject', reason || undefined);
                      }}
                      className="px-4 py-2 rounded-lg font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
                    >
                      <FaTimesCircle className="inline mr-2" />
                      Reject
                    </button>
                    <button
                      onClick={() => handleVerificationAction(request.id, 'approve')}
                      className="px-4 py-2 rounded-lg font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
                    >
                      <FaCheckCircle className="inline mr-2" />
                      Approve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Faculty Reviews Section */}
        <div className="bg-secondaryBg rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-textPrimary flex items-center gap-2">
              <FaStar className="text-accentColor" />
              Pending Faculty Reviews
            </h2>
          </div>

          {actionError && (
            <div className="mb-6 p-4 rounded-lg bg-quaternaryBg border border-accentColor text-accentColor">
              {actionError}
            </div>
          )}

          {pendingReviews.length === 0 ? (
            <p className="text-center text-textSecondary">No pending faculty reviews.</p>
          ) : (
            <div className="space-y-6">
              {pendingReviews.map((review) => (
                <div key={review.id} className="p-6 bg-tertiaryBg rounded-lg">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <p className="text-lg font-medium text-textPrimary">{review.user_full_name}</p>
                      <p className="text-sm text-textSecondary">Faculty: {review.faculty_name}</p>
                      <p className="text-sm text-textSecondary">Submitted: {new Date(review.created_at).toLocaleString()}</p>
                    </div>
                    <div><span className="text-yellow-600">Pending</span></div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-textSecondary mb-2">Rating</p>
                      <p className="text-textPrimary">{review.rating} / 5</p>
                    </div>
                    <div>
                      <p className="text-sm text-textSecondary mb-2">Comment</p>
                      <p className="text-textPrimary">{review.comment}</p>
                    </div>
                  </div>
                  <div className="flex justify-end space-x-4 mt-6">
                    <button
                      onClick={() => {
                        const reason = prompt('Enter rejection reason (optional):');
                        handleReviewAction(review.id, 'reject', reason || undefined);
                      }}
                      className="px-4 py-2 rounded-lg font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
                    >
                      <FaTimesCircle className="inline mr-2" />
                      Reject
                    </button>
                    <button
                      onClick={() => handleReviewAction(review.id, 'approve')}
                      className="px-4 py-2 rounded-lg font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
                    >
                      <FaCheckCircle className="inline mr-2" />
                      Approve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;