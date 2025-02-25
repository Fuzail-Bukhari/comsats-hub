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

    // Prevent an admin from banning themselves
    if (action === 'toggleBan' && targetUser.id === currentUser.id) {
      alert("You cannot ban yourself!");
      return;
    }

    // Prevent an admin from banning another admin (unless owner)
    if (action === 'toggleBan' && targetUser.is_admin) {
      alert("Admins cannot ban other admins!");
      return;
    }

    // Prevent deleting users unless owner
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

    const newBanStatus = !user.banned; // Toggle banned status
    const { error } = await supabase.from('profiles').update({ banned: newBanStatus }).eq('id', userId);
    if (error) throw error;
  };

  const toggleAdminStatus = async (userId: string) => {
    const user = users.find(user => user.id === userId);
    if (!user) return;

    const newStatus = user.is_admin ? false : true;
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
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      {/* Search */}
      <div className="bg-white shadow sm:rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="max-w-xl">
            <label htmlFor="search" className="sr-only">
              Search users
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <User className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                name="search"
                id="search"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="Search by name or email"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Users List */}
      <div className="bg-white shadow sm:rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          {loading ? (
            <p>Loading users...</p>
          ) : filteredUsers.length === 0 ? (
            <p className="text-gray-500">No users found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead>
                  <tr>
                    <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Joined
                    </th>
                    <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Admin Status
                    </th>
                    <th className="px-6 py-3 bg-gray-50 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                              <User className="h-6 w-6 text-gray-500" />
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {user.full_name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-900">
                          <Mail className="h-4 w-4 mr-2 text-gray-400" />
                          {user.email}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Shield className={`h-4 w-4 mr-2 ${user.is_admin ? 'text-green-500' : 'text-gray-400'}`} />
                          <span className={`text-sm ${user.is_admin ? 'text-green-600' : 'text-gray-500'}`}>
                            {user.is_admin ? 'Admin' : 'User'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => confirmAction(user.id, 'toggleAdmin')}
                          className={`inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md ${user.is_admin
                            ? 'text-red-700 bg-red-100 hover:bg-red-200'
                            : 'text-green-700 bg-green-100 hover:bg-green-200'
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
                          className="inline-flex items-center px-3 py-1.5 ml-2 border border-transparent text-sm font-medium rounded-md text-yellow-700 bg-yellow-100 hover:bg-yellow-200"
                        >
                          <Lock className="h-4 w-4 mr-1" />
                          {user.banned ? 'Unban' : 'Ban'}
                        </button>
                        <button
                          onClick={() => confirmAction(user.id, 'delete')}
                          className="inline-flex items-center px-3 py-1.5 ml-2 border border-transparent text-sm font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200"
                        >
                          <Trash className="h-4 w-4 mr-1" />
                          Delete
                        </button>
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
        <div className="absolute top-0 inset-0 flex items-center justify-center bg-gray-800 bg-opacity-50">
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <p className="mb-4">
              Are you sure you want to {selectedUser?.action === 'toggleBan' ? (users.find(user => user.id === selectedUser.userId)?.banned ? 'unban' : 'ban') : selectedUser?.action} this user?
            </p>
            <div className="flex justify-center space-x-4">
              <button onClick={() => setShowDialog(false)} className="inline-flex items-center px-4 py-1.5 border border-transparent text-sm font-medium rounded-md h-fit w-fit mr-1 text-red-700 bg-red-100 hover:bg-red-200">Cancel</button>
              <button onClick={performAction} className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md h-fit w-fit mr-1 text-green-700 bg-green-100 hover:bg-green-200">Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
