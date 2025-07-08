import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Profile } from '../../interface/profile';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiUsers, FiFileText, FiStar, FiUser, FiSettings,
  FiCheckCircle, FiXCircle, FiUserCheck, FiUserX, FiBookOpen,
  FiAlertCircle, FiExternalLink
} from 'react-icons/fi';
import DialogBox from '../../components/ui/DailogBox';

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
  profiles?: {
    full_name: string;
  };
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

const AdminDashboard = () => {
  const [adminProfile, setAdminProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState({
    users: 0,
    verifiedUsers: 0,
    unverifiedUsers: 0,
    faculties: 0,
    reviews: 0,
    papers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [pendingMaintenanceToggle, setPendingMaintenanceToggle] = useState<boolean | null>(null);
  const [dialogMessage, setDialogMessage] = useState('');
  const [maintenance, setMaintenance] = useState<MaintenanceConfig>({
    enabled: false,
    message: '',
    estimated_time: ''
  });
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [reviews, setReviews] = useState<PendingReview[]>([]);
  const [errors, setErrors] = useState({
    maintenance: '',
    action: ''
  });
  const [maintenanceForm, setMaintenanceForm] = useState<MaintenanceConfig>({
    enabled: false,
    message: '',
    estimated_time: ''
  });
  const [maintenanceStatus, setMaintenanceStatus] = useState<{
    saving: boolean;
    saved: boolean;
    hasChanges: boolean;
  }>({
    saving: false,
    saved: false,
    hasChanges: false
  });

  // Fetch all data on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        await Promise.all([
          fetchAdminProfile(),
          fetchStatistics(),
          fetchMaintenance(),
          fetchVerifications(),
          fetchReviews()
        ]);
      } catch (err) {
        console.error('Initialization error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const fetchAdminProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Authentication required');

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) throw error;
      setAdminProfile(data);
    } catch (err: any) {
      console.error('Profile error:', err);
      setErrors(prev => ({ ...prev, action: err.message }));
    }
  };

  const fetchStatistics = async () => {
    try {
      const [
        { count: users },
        { count: verifiedUsers },
        { count: unverifiedUsers },
        { count: faculties },
        { count: reviews },
        { count: papers }
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact' }),
        supabase.from('profiles').select('*', { count: 'exact' }).eq('is_verified', true),
        supabase.from('profiles').select('*', { count: 'exact' }).eq('is_verified', false),
        supabase.from('faculties').select('*', { count: 'exact' }),
        supabase.from('reviews').select('*', { count: 'exact' }).eq('status', 'approved'),
        supabase.from('papers').select('*', { count: 'exact' })
      ]);

      setStats({
        users: users || 0,
        verifiedUsers: verifiedUsers || 0,
        unverifiedUsers: unverifiedUsers || 0,
        faculties: faculties || 0,
        reviews: reviews || 0,
        papers: papers || 0
      });
    } catch (err: any) {
      console.error('Stats error:', err);
    }
  };

  const fetchMaintenance = async () => {
    try {
      const { data, error } = await supabase
        .from('website_config')
        .select('config_value, updated_at')
        .eq('config_key', 'is_maintenance_mode')
        .maybeSingle();

      if (error) throw error;

      setMaintenance(data?.config_value || {
        enabled: false,
        message: 'The website is currently under maintenance',
        estimated_time: '2 hours'
      });
      
      // Initialize form with current maintenance data
      const maintenanceData = data?.config_value || {
        enabled: false,
        message: 'The website is currently under maintenance',
        estimated_time: '2 hours'
      };
      setMaintenanceForm(maintenanceData);
    } catch (err: any) {
      console.error('Maintenance error:', err);
      setErrors(prev => ({ ...prev, maintenance: err.message }));
    }
  };

  const fetchVerifications = async () => {
    try {
      const { data, error } = await supabase
        .from('verifications')
        .select('*, profiles!verifications_user_id_fkey(full_name)')
        .eq('status', 'pending')
        .order('submitted_at', { ascending: false });

      if (error) throw error;

      const withUrls = await Promise.all(
        data.map(async (req: any) => {
          if (!req.student_card_path) return req;

          const { data: signedUrl } = await supabase.storage
            .from('student-cards')
            .createSignedUrl(req.student_card_path, 3600);

          return { ...req, student_card_url: signedUrl?.signedUrl };
        })
      );

      console.log('Fetched verifications:', withUrls);
      setVerifications(withUrls);
    } catch (err: any) {
      console.error('Verifications error:', err);
      setErrors(prev => ({ ...prev, action: err.message }));
    }
  };

  const fetchReviews = async () => {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('*, profiles(full_name), faculties(name)')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReviews(data);
    } catch (err: any) {
      console.error('Reviews error:', err);
      setErrors(prev => ({ ...prev, action: err.message }));
    }
  };

  const handleVerificationAction = async (id: number, action: 'approve' | 'reject') => {
    try {
      const rejectionReason = action === 'reject'
        ? prompt('Rejection reason (optional):') || undefined
        : undefined;

      await supabase
        .from('verifications')
        .update({
          status: action === 'approve' ? 'approved' : 'rejected',
          reviewed_at: new Date().toISOString(),
          reviewed_by: adminProfile?.id,
          rejection_reason: rejectionReason
        })
        .eq('id', id);

      if (action === 'approve') {
        const userId = verifications.find(v => v.id === id)?.user_id;
        if (userId) {
          await supabase
            .from('profiles')
            .update({ is_verified: true })
            .eq('id', userId);
        }
      }

      fetchVerifications();
      fetchStatistics();
    } catch (err: any) {
      console.error('Action error:', err);
      setErrors(prev => ({ ...prev, action: err.message }));
    }
  };

  const handleReviewAction = async (id: number, action: 'approve' | 'reject') => {
    try {
      const rejectionReason = action === 'reject'
        ? prompt('Rejection reason (optional):') || undefined
        : undefined;

      await supabase
        .from('reviews')
        .update({
          status: action === 'approve' ? 'approved' : 'rejected',
          updated_at: new Date().toISOString(),
          rejection_reason: rejectionReason
        })
        .eq('id', id);

      fetchReviews();
      fetchStatistics();
    } catch (err: any) {
      console.error('Action error:', err);
      setErrors(prev => ({ ...prev, action: err.message }));
    }
  };

  const updateMaintenance = async (newConfig: MaintenanceConfig) => {
    try {
      setMaintenanceStatus({ saving: true, saved: false, hasChanges: false });
      
      await supabase
        .from('website_config')
        .upsert({
          config_key: 'is_maintenance_mode',
          config_value: newConfig,
          updated_at: new Date().toISOString()
        }, { onConflict: 'config_key' });

      setMaintenance(newConfig);
      setMaintenanceForm(newConfig);
      setErrors(prev => ({ ...prev, maintenance: '' }));
      
      // Show success message
      setMaintenanceStatus({ saving: false, saved: true, hasChanges: false });
      
      // Hide success message after 3 seconds
      setTimeout(() => {
        setMaintenanceStatus(prev => ({ ...prev, saved: false }));
      }, 3000);
      
    } catch (err: any) {
      console.error('Maintenance update error:', err);
      setErrors(prev => ({ ...prev, maintenance: err.message }));
      setMaintenanceStatus({ saving: false, saved: false, hasChanges: false });
    }
  };

  const updateMaintenanceForm = (field: keyof MaintenanceConfig, value: string) => {
    setMaintenanceForm(prev => ({ ...prev, [field]: value }));
    setMaintenanceStatus(prev => ({ ...prev, hasChanges: true, saved: false }));
  };

  const saveMaintenanceSettings = () => {
    updateMaintenance(maintenanceForm);
  };

  const resetMaintenanceForm = () => {
    setMaintenanceForm(maintenance);
    setMaintenanceStatus({ saving: false, saved: false, hasChanges: false });
  };

  const handleMaintenanceToggle = (enabled: boolean) => {
    const message = enabled
      ? 'Are you sure you want to enable maintenance mode? This will prevent users from accessing the website.'
      : 'Are you sure you want to disable maintenance mode? This will allow users to access the website again.';
    
    setDialogMessage(message);
    setPendingMaintenanceToggle(enabled);
    setShowDialog(true);
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
    </div>
  );

  if (!adminProfile?.is_admin) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center p-6 max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-lg">
        <FiAlertCircle className="mx-auto h-12 w-12 text-rose-500" />
        <h2 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">Unauthorized Access</h2>
        <p className="mt-2 text-gray-600 dark:text-gray-300">
          You don't have permission to view this page. Please contact an administrator.
        </p>
      </div>
    </div>
  );

  function handleCancel(): void {
    setShowDialog(false);
    setPendingMaintenanceToggle(null);
  }
  
  function handleConfirm(): void {
    setShowDialog(false);
    if (pendingMaintenanceToggle !== null) {
      const newConfig = {
        ...maintenanceForm,
        enabled: pendingMaintenanceToggle
      };
      updateMaintenance(newConfig);
      setPendingMaintenanceToggle(null);
    }
  }
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
              Admin Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Welcome back, {adminProfile?.full_name || 'Admin'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
              <FiUser className="text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Admin</p>
              <p className="font-medium text-gray-900 dark:text-white">
                {adminProfile?.department || 'System Administrator'}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3  gap-6"
        >
          {[
            {
              icon: <FiUsers className="text-indigo-600 dark:text-indigo-400" />,
              value: stats.users,
              label: 'Total Users',
              bg: 'bg-indigo-50 dark:bg-indigo-900/20'
            },
            {
              icon: <FiUserCheck className="text-green-600 dark:text-green-400" />,
              value: stats.verifiedUsers,
              label: 'Verified Users',
              bg: 'bg-green-50 dark:bg-green-900/20'
            },
            {
              icon: <FiUserX className="text-orange-600 dark:text-orange-400" />,
              value: stats.unverifiedUsers,
              label: 'Unverified Users',
              bg: 'bg-orange-50 dark:bg-orange-900/20'
            },
            {
              icon: <FiBookOpen className="text-purple-600 dark:text-purple-400" />,
              value: stats.faculties,
              label: 'Faculties',
              bg: 'bg-purple-50 dark:bg-purple-900/20'
            },
            {
              icon: <FiStar className="text-amber-600 dark:text-amber-400" />,
              value: stats.reviews,
              label: 'Approved Reviews',
              bg: 'bg-amber-50 dark:bg-amber-900/20'
            },
            {
              icon: <FiFileText className="text-emerald-600 dark:text-emerald-400" />,
              value: stats.papers,
              label: 'Study Papers',
              bg: 'bg-emerald-50 dark:bg-emerald-900/20'
            }
          ].map((stat, index) => (
            <motion.div
              key={index}
              whileHover={{ y: -5 }}
              className={`${stat.bg} p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{stat.label}</p>
                </div>
                <div className="p-3 rounded-lg bg-white dark:bg-gray-800">
                  {stat.icon}
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Maintenance Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-700"
        >
          <div className="p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                <FiSettings className="text-indigo-600 dark:text-indigo-400" />
                Maintenance Mode
              </h2>
            </div>

            {errors.maintenance && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mb-6 p-4 rounded-lg bg-rose-100 dark:bg-rose-900/30 text-rose-800 dark:text-rose-200"
              >
                {errors.maintenance}
              </motion.div>
            )}

            {maintenanceStatus.saved && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-6 p-4 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 flex items-center gap-2"
              >
                <FiCheckCircle className="h-5 w-5" />
                Maintenance settings saved successfully!
              </motion.div>
            )}

            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Current Status</p>
                  <p className={`text-lg font-medium ${maintenance.enabled
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-gray-600 dark:text-gray-400'
                    }`}>
                    {maintenance.enabled ? 'Active' : 'Inactive'}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={maintenance.enabled}
                    onChange={(e) => handleMaintenanceToggle(e.target.checked)}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Maintenance Message
                </label>
                <textarea
                  value={maintenanceForm.message}
                  onChange={(e) => updateMaintenanceForm('message', e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="The website is currently under maintenance..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Estimated Downtime
                </label>
                <input
                  type="text"
                  value={maintenanceForm.estimated_time}
                  onChange={(e) => updateMaintenanceForm('estimated_time', e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., 2 hours"
                />
              </div>

              {/* Save buttons */}
              {maintenanceStatus.hasChanges && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-700"
                >
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
                    <FiAlertCircle className="h-5 w-5" />
                    <span className="text-sm font-medium">You have unsaved changes</span>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={resetMaintenanceForm}
                      disabled={maintenanceStatus.saving}
                      className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                      Discard
                    </button>
                    <button
                      onClick={saveMaintenanceSettings}
                      disabled={maintenanceStatus.saving}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {maintenanceStatus.saving ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Saving...
                        </>
                      ) : (
                        <>
                          <FiCheckCircle className="h-4 w-4" />
                          Save Changes
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Verification Requests */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-700"
        >
          <div className="p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                <FiUser className="text-indigo-600 dark:text-indigo-400" />
                Verification Requests
                {verifications.length > 0 && (
                  <span className="px-2 py-1 text-xs font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-200 rounded-full">
                    {verifications.length} pending
                  </span>
                )}
              </h2>
            </div>

            {errors.action && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mb-6 p-4 rounded-lg bg-rose-100 dark:bg-rose-900/30 text-rose-800 dark:text-rose-200"
              >
                {errors.action}
              </motion.div>
            )}

            {verifications.length === 0 ? (
              <div className="text-center py-8">
                <FiCheckCircle className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-4 text-gray-600 dark:text-gray-400">
                  No pending verification requests
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {verifications.map((request) => (
                  <motion.div
                    key={request.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-5 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-white">
                          {request.profiles?.full_name || 'Unknown User'}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Submitted: {new Date(request.submitted_at).toLocaleString()}
                        </p>
                      </div>
                      <span className="px-2 py-1 text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 rounded-full">
                        Pending
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Registration #</p>
                        <p className="font-medium">{request.registration_number}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Phone</p>
                        <p className="font-medium">{request.phone_number}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Student Card</p>
                        {request.student_card_url ? (
                          <a
                            href={request.student_card_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            View <FiExternalLink className="ml-1" />
                          </a>
                        ) : (
                          <span className="text-rose-500">Not available</span>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => handleVerificationAction(request.id, 'reject')}
                        className="flex items-center gap-2 px-4 py-2 bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 hover:bg-rose-200 dark:hover:bg-rose-800/50 rounded-lg transition-all"
                      >
                        <FiXCircle /> Reject
                      </button>
                      <button
                        onClick={() => handleVerificationAction(request.id, 'approve')}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-800/50 rounded-lg transition-all"
                      >
                        <FiCheckCircle /> Approve
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Pending Reviews */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-700"
        >
          <div className="p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                <FiStar className="text-amber-600 dark:text-amber-400" />
                Pending Reviews
                {reviews.length > 0 && (
                  <span className="px-2 py-1 text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 rounded-full">
                    {reviews.length} pending
                  </span>
                )}
              </h2>
            </div>

            {reviews.length === 0 ? (
              <div className="text-center py-8">
                <FiCheckCircle className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-4 text-gray-600 dark:text-gray-400">
                  No pending faculty reviews
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <motion.div
                    key={review.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-5 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-white">
                          {review.user_full_name || 'Anonymous'}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {review.faculty_name} • {new Date(review.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex">
                          {[...Array(5)].map((_, i) => (
                            <FiStar
                              key={i}
                              className={`${i < review.rating ? 'text-amber-400 fill-current' : 'text-gray-300 dark:text-gray-600'}`}
                            />
                          ))}
                        </div>
                        <span className="px-2 py-1 text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 rounded-full">
                          Pending
                        </span>
                      </div>
                    </div>

                    <div className="mb-4">
                      <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line">
                        {review.comment}
                      </p>
                    </div>

                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => handleReviewAction(review.id, 'reject')}
                        className="flex items-center gap-2 px-4 py-2 bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 hover:bg-rose-200 dark:hover:bg-rose-800/50 rounded-lg transition-all"
                      >
                        <FiXCircle /> Reject
                      </button>
                      <button
                        onClick={() => handleReviewAction(review.id, 'approve')}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-800/50 rounded-lg transition-all"
                      >
                        <FiCheckCircle /> Approve
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {showDialog && (
          <DialogBox
            handleCancel={handleCancel}
            handleConfirm={handleConfirm}
            title="Maintenance Mode Confirmation"
            msg={dialogMessage}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminDashboard;
