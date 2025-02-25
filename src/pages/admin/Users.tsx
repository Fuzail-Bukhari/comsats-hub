import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { User, Mail, Shield, CheckCircle, XCircle, Trash, Lock } from 'lucide-react';

interface Profile {
  id: string;
  email: string;
  full_name: string;
  is_admin: boolean;
  is_owner: boolean;
  banned: boolean;
  created_at: string;
}

const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<{ userId: string; action: string } | null>(null);

  useEffect(() => {
    fetchUsers();
    fetchCurrentUser();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const { data: user, error } = await supabase.auth.getUser();
      if (error) throw error;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.user?.id)
        .single();

      if (profileError) throw profileError;
      setCurrentUser(profile);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const confirmAction = (userId: string, action: string) => {
    if (!currentUser) return;

    const targetUser = users.find(user => user.id === userId);
    if (!targetUser) return;

    if (action === 'toggleBan' && targetUser.id === currentUser.id) {
      alert("You cannot ban yourself!");
      return;
    }

    if (action === 'toggleBan' && targetUser.is_admin) {
      alert("Admins cannot ban other admins!");
      return;
    }

    if (action === 'delete' && !currentUser.is_owner) {
      alert("Only the owner can delete users!");
      return;
    }

    setSelectedUser({ userId, action });
    setShowDialog(true);
  };

  const performAction = async () => {
    if (!selectedUser) return;
    const { userId, action } = selectedUser;
    setShowDialog(false);

    try {
      if (action === 'delete') {
        await deleteUser(userId);
      } else if (action === 'toggleBan') {
        await toggleBanStatus(userId);
      } else if (action === 'toggleAdmin') {
        await toggleAdminStatus(userId);
      }
      setTimeout(() => {
        fetchUsers();
      }, 500);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deleteUser = async (userId: string) => {
    const { error } = await supabase.from('profiles').delete().eq('id', userId);
    if (error) throw error;
  };

  const toggleBanStatus = async (userId: string) => {
    const user = users.find(user => user.id === userId);
    if (!user) return;

    const newBanStatus = !user.banned;
    const { error } = await supabase.from('profiles').update({ banned: newBanStatus }).eq('id', userId);
    if (error) throw error;
  };

  const toggleAdminStatus = async (userId: string) => {
    const user = users.find(user => user.id === userId);
    if (!user) return;

    const newStatus = !user.is_admin;
    const { error } = await supabase.from('profiles').update({ is_admin: newStatus }).eq('id', userId);
    if (error) throw error;
  };

  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    return (
      user.email.toLowerCase().includes(searchLower) ||
      user.full_name.toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="space-y-8">
      <div className="sm:flex sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-textPrimary">Manage Users</h1>
      </div>

      {error && (
        <div className="bg-errorBg border border-errorBg text-errorText px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      {/* Search */}
      <div className="bg-primaryBg shadow sm:rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="max-w-xl">
            <label htmlFor="search" className="sr-only">
              Search users
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <User className="h-5 w-5 text-textSecondary" />
              </div>
              <input
                type="text"
                name="search"
                id="search"
                className="block w-full pl-10 pr-3 py-2 border border-tertiaryBg rounded-md leading-5 bg-primaryBg placeholder-textSecondary focus:outline-none focus:placeholder-textMidGray focus:ring-1 focus:ring-accentColor focus:border-accentColor sm:text-sm"
                placeholder="Search by name or email"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Users List */}
      <div className="bg-primaryBg shadow sm:rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          {loading ? (
            <p className="text-textLoader">Loading users...</p>
          ) : filteredUsers.length === 0 ? (
            <p className="text-textSecondary">No users found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-secondaryBg">
                <thead>
                  <tr>
                    <th className="px-6 py-3 bg-primaryBg text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 bg-primaryBg text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 bg-primaryBg text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                      Joined
                    </th>
                    <th className="px-6 py-3 bg-primaryBg text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                      Admin Status
                    </th>
                    <th className="px-6 py-3 bg-primaryBg text-right text-xs font-medium text-textSecondary uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-primaryBg divide-y divide-secondaryBg">
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 sm:h-8 sm:w-8">
                            <div className="h-10 w-10 sm:h-8 sm:w-8 rounded-full bg-secondaryBg flex items-center justify-center">
                              <User className="h-6 w-6 sm:h-5 sm:w-5 text-textSecondary" />
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-textPrimary">
                              {user.full_name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm text-textPrimary">
                          <Mail className="h-4 w-4 mr-2 text-textSecondary" />
                          {user.email}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-textSecondary">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Shield className={`h-4 w-4 mr-2 ${user.is_admin ? 'text-successText' : 'text-textSecondary'}`} />
                          <span className={`text-sm ${user.is_admin ? 'text-successText' : 'text-textSecondary'}`}>
                            {user.is_admin ? 'Admin' : 'User'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex flex-col space-y-2 sm:flex-row sm:space-x-2 sm:space-y-0">
                          <button
                            onClick={() => confirmAction(user.id, 'toggleAdmin')}
                            className={`inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md ${user.is_admin
                              ? 'text-errorText bg-errorBg hover:bg-errorHoverBg'
                              : 'text-successText bg-successBg hover:bg-successHoverBg'
                              }`}
                          >
                            {user.is_admin ? (
                              <>
                                <XCircle className="h-4 w-4 mr-1" />
                                Remove Admin
                              </>
                            ) : (
                              <>
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Make Admin
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => confirmAction(user.id, 'toggleBan')}
                            className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-warningText bg-warningBg hover:bg-warningHoverBg"
                          >
                            <Lock className="h-4 w-4 mr-1" />
                            {user.banned ? 'Unban' : 'Ban'}
                          </button>
                          <button
                            onClick={() => confirmAction(user.id, 'delete')}
                            className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-errorText bg-errorBg hover:bg-errorHoverBg"
                          >
                            <Trash className="h-4 w-4 mr-1" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showDialog && (
        <div className="fixed inset-0 flex items-center justify-center bg-quaternaryBg bg-opacity-50">
          <div className="bg-primaryBg p-6 rounded-lg shadow-lg">
            <p className="mb-4 text-textPrimary">
              Are you sure you want to {selectedUser?.action === 'toggleBan' ? (users.find(user => user.id === selectedUser.userId)?.banned ? 'unban' : 'ban') : selectedUser?.action} this user?
            </p>
            <div className="flex justify-center space-x-4">
              <button
                onClick={() => setShowDialog(false)}
                className="inline-flex items-center px-4 py-1.5 border border-transparent text-sm font-medium rounded-md text-errorText bg-errorBg hover:bg-errorHoverBg"
              >
                Cancel
              </button>
              <button
                onClick={performAction}
                className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-successText bg-successBg hover:bg-successHoverBg"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;