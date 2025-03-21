import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { User, Mail, Shield, Lock, Trash, ChevronLeft, ChevronRight, Search } from 'lucide-react';

interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string;
  is_admin: boolean;
  is_owner: boolean;
  banned: boolean;
  created_at: string;
}

const ITEMS_PER_PAGE = 10;

const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [showDialog, setShowDialog] = useState(false);
  const [selectedAction, setSelectedAction] = useState<{ action: string; label: string } | null>(null);

  useEffect(() => {
    fetchUsers();
    fetchCurrentUser();
  }, [currentPage, searchTerm]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });

      if (searchTerm) {
        query = query
          .or(`email.ilike.%${searchTerm}%,full_name.ilike.%${searchTerm}%`)
      }

      const { data, error, count } = await query
        .range((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE - 1);

      if (error) throw error;
      setUsers(data || []);
      console.log(data);
      
      setTotalUsers(count || 0);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.user?.id)
        .single();

      return profile;
    } catch (err: any) {
      setError(err.message);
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

  const confirmAction = async (action: string, label: string) => {
    if (selectedUsers.length === 0) {
      alert("Please select at least one user!");
      return;
    }
    setSelectedAction({ action, label });
    setShowDialog(true);
  };

  const performAction = async () => {
    if (!selectedAction) return;

    try {
      for (const userId of selectedUsers) {
        switch (selectedAction.action) {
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
      setShowDialog(false);
    }
  };

  const totalPages = Math.ceil(totalUsers / ITEMS_PER_PAGE);

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header and Search */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <h1 className="text-2xl font-bold text-textPrimary">User Management</h1>
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3 top-3 h-5 w-5 text-textSecondary" />
          <input
            type="text"
            placeholder="Search users..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-secondaryBg bg-primaryBg text-textPrimary placeholder-textSecondary focus:outline-none focus:ring-2 focus:ring-accentColor"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* Bulk Actions */}
      <div className={`flex flex-wrap gap-3 transition-opacity ${selectedUsers.length > 0 ? 'opacity-100' : 'opacity-0'}`}>
        <button
          onClick={() => confirmAction('toggleAdmin', 'Update Admin Status')}
          className="px-4 py-2 bg-successBg text-successText rounded-md hover:bg-successHoverBg transition-colors flex items-center gap-2"
        >
          <Shield className="h-5 w-5" />
          Toggle Admin
        </button>
        <button
          onClick={() => confirmAction('toggleBan', 'Update Ban Status')}
          className="px-4 py-2 bg-warningBg text-warningText rounded-md hover:bg-warningHoverBg transition-colors flex items-center gap-2"
        >
          <Lock className="h-5 w-5" />
          Toggle Ban
        </button>
        <button
          onClick={() => confirmAction('delete', 'Delete Users')}
          className="px-4 py-2 bg-errorBg text-errorText rounded-md hover:bg-errorHoverBg transition-colors flex items-center gap-2"
        >
          <Trash className="h-5 w-5" />
          Delete Selected
        </button>
      </div>

      {/* Users Table */}
      <div className="rounded-lg border border-secondaryBg overflow-hidden">
        <table className="w-full">
          <thead className="bg-secondaryBg">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-textSecondary">
                <input
                  type="checkbox"
                  checked={selectedUsers.length === users.length && users.length > 0}
                  onChange={handleSelectAll}
                  className="rounded border-secondaryBg text-accentColor focus:ring-accentColor"
                />
              </th>
              <th className="px-4 py-3 text-left text-sm font-medium text-textSecondary">User</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-textSecondary">Email</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-textSecondary">Status</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-textSecondary">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-secondaryBg">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-secondaryBg/20 transition-colors">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedUsers.includes(user.id)}
                    onChange={() => handleSelectUser(user.id)}
                    className="rounded border-secondaryBg text-accentColor focus:ring-accentColor"
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 aspect-square rounded-full bg-tertiaryBg flex items-center justify-center">
                      {user.avatar_url ? (
                        <img
                          src={user.avatar_url}
                          alt={user.full_name}
                          className="rounded-full aspect-square"
                        />
                      ) : (
                        <User className="w-5 h-5 text-textSecondary" />
                      )}
                    </div>
                    <div>
                      <p className="text-textPrimary font-medium">{user.full_name}</p>
                      {user.is_owner && (
                        <span className="text-xs px-2 py-1 bg-accentColor/10 text-accentColor rounded-full">
                          Owner
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-textPrimary">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-textSecondary" />
                    {user.email}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {user.is_admin && (
                      <span className="px-2 py-1 bg-successBg/20 text-successText text-sm rounded-full flex items-center gap-1">
                        <Shield className="w-4 h-4" />
                        Admin
                      </span>
                    )}
                    {user.banned && (
                      <span className="px-2 py-1 bg-errorBg/20 text-errorText text-sm rounded-full flex items-center gap-1">
                        <Lock className="w-4 h-4" />
                        Banned
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-textSecondary text-sm">
                  {new Date(user.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Loading/Empty States */}
        {loading && (
          <div className="p-6 text-center text-textLoader">
            Loading users...
          </div>
        )}
        {!loading && users.length === 0 && (
          <div className="p-6 text-center text-textSecondary">
            No users found
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-4 py-3 border-t border-secondaryBg">
        <p className="text-sm text-textSecondary">
          Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{' '}
          {Math.min(currentPage * ITEMS_PER_PAGE, totalUsers)} of {totalUsers} users
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-md border border-secondaryBg hover:bg-secondaryBg disabled:opacity-50"
          >
            <ChevronLeft className="w-5 h-5 text-textPrimary" />
          </button>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-2 rounded-md border border-secondaryBg hover:bg-secondaryBg disabled:opacity-50"
          >
            <ChevronRight className="w-5 h-5 text-textPrimary" />
          </button>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showDialog && selectedAction && (
        <div className="fixed inset-0 bg-quaternaryBg/50 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-primaryBg p-6 rounded-lg max-w-md w-full mx-4 border border-secondaryBg">
            <h3 className="text-lg font-medium text-textPrimary mb-4">
              Confirm {selectedAction.label}
            </h3>
            <p className="text-textSecondary mb-6">
              Are you sure you want to {selectedAction.label.toLowerCase()} for {selectedUsers.length} selected users?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDialog(false)}
                className="px-4 py-2 text-textSecondary hover:bg-secondaryBg rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={performAction}
                className="px-4 py-2 bg-accentColor text-textTertiary rounded-md hover:bg-accentColorHover transition-colors"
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