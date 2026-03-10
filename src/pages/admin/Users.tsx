import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Mail, Shield, Lock, Trash,
  ChevronLeft, ChevronRight, Search,
  Check, X, AlertTriangle, Eye, Filter,
  CheckCircle, XCircle
} from 'lucide-react';
import { Profile } from '../../interface/profile'



const ITEMS_PER_PAGE = 10;

// Helper function to determine verification status and display
const getVerificationStatusDisplay = (user: Profile) => {
  // If user is verified (approved verification), show verified
  if (user.is_verified) {
    return {
      status: 'verified',
      label: 'Student Verified',
      bgColor: 'bg-green-100 dark:bg-green-900/30',
      textColor: 'text-green-800 dark:text-green-200',
      icon: CheckCircle
    };
  }
  
  // Check verification table status
  if (user.verification_status) {
    switch (user.verification_status) {
      case 'pending':
        return {
          status: 'pending',
          label: 'Student Pending',
          bgColor: 'bg-amber-100 dark:bg-amber-900/30',
          textColor: 'text-amber-800 dark:text-amber-200',
          icon: XCircle
        };
      case 'rejected':
        return {
          status: 'rejected',
          label: 'Student Rejected',
          bgColor: 'bg-red-100 dark:bg-red-900/30',
          textColor: 'text-red-800 dark:text-red-200',
          icon: XCircle
        };
      case 'approved':
        return {
          status: 'verified',
          label: 'Student Verified',
          bgColor: 'bg-green-100 dark:bg-green-900/30',
          textColor: 'text-green-800 dark:text-green-200',
          icon: CheckCircle
        };
      default:
        break;
    }
  }
  
  // No verification request submitted
  return {
    status: 'unverified',
    label: 'Student Unverified',
    bgColor: 'bg-gray-100 dark:bg-gray-900/30',
    textColor: 'text-gray-800 dark:text-gray-200',
    icon: XCircle
  };
};

const AdminUsers = () => {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [activeSearchTerm, setActiveSearchTerm] = useState('');
  const [totalUsers, setTotalUsers] = useState(0);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [actionDialog, setActionDialog] = useState<{
    show: boolean;
    action: string;
    label: string;
  } | null>(null);

  // Filter states
  const [filters, setFilters] = useState({
    verified: 'all', // 'all', 'verified', 'unverified' - refers to STUDENT verification
    admin: 'all', // 'all', 'admin', 'user'
    banned: 'all', // 'all', 'banned', 'active'
    owner: 'all' // 'all', 'owner', 'regular'
  });
  const [showFilters, setShowFilters] = useState(false);

  const [viewUserModal, setViewUserModal] = useState<{
    show: boolean;
    user: Profile | null;
  }>({ show: false, user: null });

  // Admin actions visibility state
  const [showAdminActions, setShowAdminActions] = useState(false);

  const handleSearch = () => {
    setActiveSearchTerm(searchTerm);
    setCurrentPage(1);
  };

  useEffect(() => {
    fetchUsers();
  }, [currentPage, activeSearchTerm, filters]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      
      // First, get users with basic info
      let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });

      if (searchTerm) {
        query = query.or(`email.ilike.%${searchTerm}%,full_name.ilike.%${searchTerm}%`);
      }

      // Apply filters
      if (filters.verified !== 'all') {
        if (filters.verified === 'verified') {
          query = query.eq('is_verified', true);
        } else {
          // For 'unverified', we want users who are either not verified OR have pending/rejected verification
          query = query.eq('is_verified', false);
        }
      }
      if (filters.admin !== 'all') {
        query = query.eq('is_admin', filters.admin === 'admin');
      }
      if (filters.banned !== 'all') {
        query = query.eq('banned', filters.banned === 'banned');
      }
      if (filters.owner !== 'all') {
        query = query.eq('is_owner', filters.owner === 'owner');
      }

      const { data: users, error: usersError, count } = await query
        .range((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE - 1);

      if (usersError) throw usersError;

      // Separately fetch verification data for these users
      let transformedUsers = users || [];
      if (users && users.length > 0) {
        const userIds = users.map(user => user.id);
        const { data: verifications, error: verificationsError } = await supabase
          .from('verifications')
          .select('user_id, status, rejection_reason')
          .in('user_id', userIds);

        if (verificationsError) {
          console.error('Error fetching verifications:', verificationsError);
          // Continue without verification data rather than failing completely
        }

        // Map verification data to users
        transformedUsers = users.map(user => {
          const verification = verifications?.find(v => v.user_id === user.id);
          return {
            ...user,
            verification_status: verification?.status || null,
            verification_rejection_reason: verification?.rejection_reason || null
          };
        });
      }
      
      setUsers(transformedUsers);
      setTotalUsers(count || 0);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectUser = (userId: string) => {
    setSelectedUsers(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === users.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(users.map(user => user.id));
    }
  };

  const resetFilters = () => {
    setFilters({
      verified: 'all',
      admin: 'all',
      banned: 'all',
      owner: 'all'
    });
    setCurrentPage(1);
  };

  const hasActiveFilters = () => {
    return Object.values(filters).some(filter => filter !== 'all');
  };

  const viewUser = (user: Profile) => {
    setViewUserModal({ show: true, user });
  };

  const showActionDialog = (action: string, label: string) => {
    if (selectedUsers.length === 0) {
      setError('Please select at least one user');
      return;
    }
    setActionDialog({ show: true, action, label });
  };

  const performAction = async () => {
    if (!actionDialog) return;

    try {
      for (const userId of selectedUsers) {
        switch (actionDialog.action) {
          case 'delete':
            await supabase.from('profiles').delete().eq('id', userId);
            break;
          case 'toggleBan':
            const user = users.find(u => u.id === userId);
            await supabase.from('profiles').update({ banned: !user?.banned }).eq('id', userId);
            break;
          case 'toggleAdmin':
            const userAdmin = users.find(u => u.id === userId);
            await supabase.from('profiles').update({ is_admin: !userAdmin?.is_admin }).eq('id', userId);
            break;
        }
      }
      await fetchUsers();
      setSelectedUsers([]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionDialog(null);
    }
  };

  // Function to find and create missing profiles for verified users
  const createMissingProfiles = async () => {
    try {
      setLoading(true);
      setError(null);

      // Use the new database function to create missing profiles
      const { data, error } = await supabase.rpc('create_missing_profiles_for_verified_users');

      if (error) {
        throw new Error(`Failed to create missing profiles: ${error.message}`);
      }

      console.log('Profile creation result:', data);
      setError(data.message || 'Profile creation completed');
      await fetchUsers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Function to diagnose profile issues using database functions
  const diagnoseProfileIssues = async () => {
    try {
      setLoading(true);

      // Get profile statistics
      const { data: stats, error: statsError } = await supabase.rpc('get_profile_stats');

      if (statsError) {
        throw new Error(`Failed to get profile stats: ${statsError.message}`);
      }

      // Check auth/profile consistency
      const { data: consistency, error: consistencyError } = await supabase.rpc('check_auth_profile_consistency');

      if (consistencyError) {
        throw new Error(`Failed to check consistency: ${consistencyError.message}`);
      }

      console.log('=== PROFILE DIAGNOSIS ===');
      console.log('Profile Statistics:', stats);
      console.log('Auth/Profile Consistency:', consistency);

      const message = `Diagnosis complete. Found ${consistency.missing_profiles_count} users missing profiles. ${consistency.recommendations}`;
      setError(message);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Function to check trigger status
  const checkTriggerStatus = async () => {
    try {
      setLoading(true);

      const { data: status, error: statusError } = await supabase.rpc('check_profile_trigger_status');

      if (statusError) {
        throw new Error(`Failed to check trigger status: ${statusError.message}`);
      }

      console.log('=== TRIGGER STATUS ===');
      console.log('Trigger Status:', status);

      const message = `Trigger Status: ${status.status}. ${status.recommendation}`;
      setError(message);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Function to preview profiles for unverified emails
  const previewUnverifiedProfiles = async () => {
    try {
      setLoading(true);

      const { data: preview, error: previewError } = await supabase.rpc('preview_profiles_for_unverified_emails');

      if (previewError) {
        throw new Error(`Failed to preview unverified profiles: ${previewError.message}`);
      }

      console.log('=== UNVERIFIED PROFILES PREVIEW ===');
      console.log('Preview Data:', preview);

      const message = `${preview.warning} Check console for details.`;
      setError(message);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Function to remove profiles for unverified emails
  const removeUnverifiedProfiles = async () => {
    try {
      setLoading(true);
      setError(null);

      // First get preview to show user what will be removed
      const { data: preview, error: previewError } = await supabase.rpc('preview_profiles_for_unverified_emails');

      if (previewError) {
        throw new Error(`Failed to preview: ${previewError.message}`);
      }

      if (preview.profiles_to_remove_count === 0) {
        setError('No profiles found for users with unverified emails.');
        return;
      }

      // Confirm before deletion
      const confirmed = window.confirm(
        `WARNING: This will permanently delete ${preview.profiles_to_remove_count} profiles for users with unverified emails. This action cannot be undone. Are you sure?`
      );

      if (!confirmed) {
        setError('Operation cancelled by user.');
        return;
      }

      // Proceed with removal
      const { data, error } = await supabase.rpc('remove_profiles_for_unverified_emails');

      if (error) {
        throw new Error(`Failed to remove profiles: ${error.message}`);
      }

      console.log('Profile removal result:', data);
      setError(data.message || 'Profile removal completed');
      await fetchUsers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(totalUsers / ITEMS_PER_PAGE);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
              User Management
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Manage all system users and permissions
            </p>
          </div>

          {/* Toggle Admin Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setShowAdminActions(!showAdminActions)}
              className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 font-medium ${showAdminActions
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300'
                }`}
            >
              <Shield className="h-5 w-5" />
              {showAdminActions ? 'Hide Admin Tools' : 'Show Admin Tools'}
            </button>
          </div>
        </motion.div>

        {/* Admin Actions - Conditionally Rendered */}
        <AnimatePresence>
          {showAdminActions && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700"
              >
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Administrative Tools
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Use these tools to manage user profiles and diagnose system issues
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={createMissingProfiles}
                    disabled={loading}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-lg transition-colors flex items-center gap-2 font-medium"
                  >
                    <CheckCircle className="h-5 w-5" />
                    {loading ? 'Processing...' : 'Create Missing Profiles'}
                  </button>
                  <button
                    onClick={previewUnverifiedProfiles}
                    disabled={loading}
                    className="px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white rounded-lg transition-colors flex items-center gap-2 font-medium"
                  >
                    <Eye className="h-5 w-5" />
                    {loading ? 'Processing...' : 'Preview Unverified'}
                  </button>
                  <button
                    onClick={removeUnverifiedProfiles}
                    disabled={loading}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg transition-colors flex items-center gap-2 font-medium"
                  >
                    <Trash className="h-5 w-5" />
                    {loading ? 'Processing...' : 'Remove Unverified'}
                  </button>
                  <button
                    onClick={diagnoseProfileIssues}
                    disabled={loading}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center gap-2 font-medium"
                  >
                    <AlertTriangle className="h-5 w-5" />
                    {loading ? 'Processing...' : 'Diagnose Profile Issues'}
                  </button>
                  <button
                    onClick={checkTriggerStatus}
                    disabled={loading}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white rounded-lg transition-colors flex items-center gap-2 font-medium"
                  >
                    <Eye className="h-5 w-5" />
                    {loading ? 'Processing...' : 'Check Trigger Status'}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search and Filter Section */}
        <motion.div
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div></div>

          <div className="flex gap-3 max-w-md w-full">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search users..."
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-4 py-2 rounded-lg border transition-colors flex items-center gap-2 ${hasActiveFilters()
                ? 'border-indigo-300 dark:border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300'
                : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                }`}
            >
              <Filter className="h-5 w-5" />
              Filters
              {hasActiveFilters() && (
                <span className="ml-1 bg-indigo-600 dark:bg-indigo-400 text-white dark:text-indigo-900 text-xs rounded-full px-2 py-0.5">
                  {Object.values(filters).filter(f => f !== 'all').length}
                </span>
              )}
            </button>
          </div>
        </motion.div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-4 rounded-lg bg-rose-100 dark:bg-rose-900/30 text-rose-800 dark:text-rose-200 flex items-start gap-3"
            >
              <AlertTriangle className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Error</p>
                <p>{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="ml-auto text-rose-500 hover:text-rose-700"
              >
                <X className="h-5 w-5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filter Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Filters</h3>
                  <button
                    onClick={resetFilters}
                    className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
                  >
                    Reset All
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Student Verification Status
                    </label>
                    <select
                      value={filters.verified}
                      onChange={(e) => setFilters({ ...filters, verified: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      <option value="all">All Users</option>
                      <option value="verified">Student Verified Only</option>
                      <option value="unverified">Student Unverified/Pending/Rejected</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Admin Status
                    </label>
                    <select
                      value={filters.admin}
                      onChange={(e) => setFilters({ ...filters, admin: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      <option value="all">All Users</option>
                      <option value="admin">Admins Only</option>
                      <option value="user">Regular Users</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Ban Status
                    </label>
                    <select
                      value={filters.banned}
                      onChange={(e) => setFilters({ ...filters, banned: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      <option value="all">All Users</option>
                      <option value="active">Active Users</option>
                      <option value="banned">Banned Users</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Owner Status
                    </label>
                    <select
                      value={filters.owner}
                      onChange={(e) => setFilters({ ...filters, owner: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      <option value="all">All Users</option>
                      <option value="owner">Owners Only</option>
                      <option value="regular">Regular Users</option>
                    </select>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bulk Actions */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className={`flex flex-wrap gap-3 transition-all duration-300 ${selectedUsers.length > 0 ? 'opacity-100 h-auto' : 'opacity-0 h-0 overflow-hidden'}`}
        >
          <button
            onClick={() => showActionDialog('toggleAdmin', 'Update Admin Status')}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 dark:hover:bg-indigo-800/50 rounded-lg transition-colors"
          >
            <Shield className="h-5 w-5" />
            Toggle Admin
          </button>
          <button
            onClick={() => showActionDialog('toggleBan', 'Update Ban Status')}
            className="flex items-center gap-2 px-4 py-2 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-800/50 rounded-lg transition-colors"
          >
            <Lock className="h-5 w-5" />
            Toggle Ban
          </button>
          <button
            onClick={() => showActionDialog('delete', 'Delete Users')}
            className="flex items-center gap-2 px-4 py-2 bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 hover:bg-rose-200 dark:hover:bg-rose-800/50 rounded-lg transition-colors"
          >
            <Trash className="h-5 w-5" />
            Delete Selected
          </button>
        </motion.div>

        {/* Users Table */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-700"
        >
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={selectedUsers.length === users.length && users.length > 0}
                      onChange={handleSelectAll}
                      className="rounded border-gray-300 dark:border-gray-600 text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500 dark:focus:ring-indigo-400 bg-white dark:bg-gray-800"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Joined</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {users.map((user) => (
                  <motion.tr
                    key={user.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    whileHover={{ backgroundColor: 'rgba(243, 244, 246, 0.5)' }}
                    className="bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(user.id)}
                        onChange={() => handleSelectUser(user.id)}
                        className="rounded border-gray-300 dark:border-gray-600 text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500 dark:focus:ring-indigo-400 bg-white dark:bg-gray-800"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center overflow-hidden">
                          {user.avatar_url ? (
                            <img
                              src={user.avatar_url}
                              alt={user.full_name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-5 w-5 text-gray-400" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {user.full_name || 'No name'}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            {user.is_owner && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200">
                                Owner
                              </span>
                            )}
{(() => {
                              const verificationDisplay = getVerificationStatusDisplay(user);
                              const IconComponent = verificationDisplay.icon;
                              return (
                                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${verificationDisplay.bgColor} ${verificationDisplay.textColor}`}>
                                  <IconComponent className="mr-1 h-3 w-3" />
                                  {verificationDisplay.label}
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                        <Mail className="h-4 w-4 flex-shrink-0" />
                        {user.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-wrap gap-2">
                        {user.is_admin && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-200">
                            <Shield className="mr-1 h-3 w-3" />
                            Admin
                          </span>
                        )}
                        {user.banned && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-rose-100 dark:bg-rose-900/30 text-rose-800 dark:text-rose-200">
                            <Lock className="mr-1 h-3 w-3" />
                            Banned
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(user.created_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => viewUser(user)}
                        className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
                      >
                        <Eye className="h-5 w-5" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>

            {/* Loading/Empty States */}
            {loading && (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-indigo-500"></div>
              </div>
            )}
            {!loading && users.length === 0 && (
              <div className="text-center py-12">
                <User className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-4 text-gray-600 dark:text-gray-400">
                  No users found
                </p>
              </div>
            )}
          </div>

          {/* Pagination */}
          <div className="px-6 py-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{' '}
              {Math.min(currentPage * ITEMS_PER_PAGE, totalUsers)} of {totalUsers} users
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-md border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50 disabled:opacity-50 transition-colors"
              >
                <ChevronLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-md border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50 disabled:opacity-50 transition-colors"
              >
                <ChevronRight className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Action Confirmation Dialog */}
      <AnimatePresence>
        {actionDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-md w-full p-6 border border-gray-200 dark:border-gray-700"
            >
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                Confirm {actionDialog.label}
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Are you sure you want to {actionDialog.label.toLowerCase()} for {selectedUsers.length} selected user(s)?
                This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setActionDialog(null)}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={performAction}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center gap-2"
                >
                  <Check className="h-5 w-5" />
                  Confirm
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* View User Modal */}
      <AnimatePresence>
        {viewUserModal.show && viewUserModal.user && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    User Details
                  </h3>
                  <button
                    onClick={() => setViewUserModal({ show: false, user: null })}
                    className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                <div className="space-y-6">
                  {/* User Avatar and Basic Info */}
                  <div className="flex items-center gap-4">
                    <div className="h-20 w-20 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center overflow-hidden">
                      {viewUserModal.user.avatar_url ? (
                        <img
                          src={viewUserModal.user.avatar_url}
                          alt={viewUserModal.user.full_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-10 w-10 text-gray-400" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {viewUserModal.user.full_name || 'No name provided'}
                      </h4>
                      <p className="text-gray-600 dark:text-gray-400">
                        {viewUserModal.user.email}
                      </p>
                    </div>
                  </div>

                  {/* User Info Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                      <h5 className="font-medium text-gray-900 dark:text-white mb-2">User ID</h5>
                      <p className="text-sm text-gray-600 dark:text-gray-400 font-mono">
                        {viewUserModal.user.id}
                      </p>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                      <h5 className="font-medium text-gray-900 dark:text-white mb-2">Account Created</h5>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {formatDate(viewUserModal.user.created_at)}
                      </p>
                    </div>
                  </div>

                  {/* Status Badges */}
                  <div>
                    <h5 className="font-medium text-gray-900 dark:text-white mb-3">Account Status</h5>
                    <div className="flex flex-wrap gap-2">
{(() => {
                        const verificationDisplay = getVerificationStatusDisplay(viewUserModal.user);
                        const IconComponent = verificationDisplay.icon;
                        return (
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${verificationDisplay.bgColor} ${verificationDisplay.textColor}`}>
                            <IconComponent className="mr-2 h-4 w-4" />
                            {verificationDisplay.label}
                          </span>
                        );
                      })()}

                      {viewUserModal.user.is_owner && (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200">
                          <Shield className="mr-2 h-4 w-4" />
                          Owner
                        </span>
                      )}

                      {viewUserModal.user.is_admin && (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-200">
                          <Shield className="mr-2 h-4 w-4" />
                          Admin
                        </span>
                      )}

                      {viewUserModal.user.banned && (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-rose-100 dark:bg-rose-900/30 text-rose-800 dark:text-rose-200">
                          <Lock className="mr-2 h-4 w-4" />
                          Banned
                        </span>
                      )}

                      {!viewUserModal.user.is_admin && !viewUserModal.user.is_owner && !viewUserModal.user.banned && (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200">
                          <User className="mr-2 h-4 w-4" />
                          Regular User
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Verification Details */}
                  {viewUserModal.user.verification_status === 'rejected' && viewUserModal.user.verification_rejection_reason && (
                    <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
                      <h5 className="font-medium text-red-900 dark:text-red-200 mb-2">Verification Rejection Reason</h5>
                      <p className="text-sm text-red-700 dark:text-red-300">
                        {viewUserModal.user.verification_rejection_reason}
                      </p>
                    </div>
                  )}

                  {/* Contact Information */}
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                    <h5 className="font-medium text-gray-900 dark:text-white mb-3">Contact Information</h5>
                    <div className="flex items-center gap-3">
                      <Mail className="h-5 w-5 text-gray-400 flex-shrink-0" />
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {viewUserModal.user.email}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => setViewUserModal({ show: false, user: null })}
                    className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminUsers;