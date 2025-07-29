import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiMessageSquare, 
  FiStar, 
  FiCalendar,
  FiUser,
  FiMail,
  FiCheckCircle,
  FiClock,
  FiX,
  FiSend,
  FiExternalLink
} from 'react-icons/fi';
import { FaBug, FaLightbulb, FaHeart } from 'react-icons/fa';
import Button from '../../components/ui/button';
import { supabase } from '../../lib/supabase';

interface Feedback {
  id: string;
  user_id: string;
  type: 'general' | 'bug' | 'feature' | 'appreciation';
  subject: string;
  message: string;
  rating: number | null;
  email: string | null;
  status: 'pending' | 'reviewed' | 'resolved' | 'closed';
  admin_response: string | null;
  admin_id: string | null;
  created_at: string;
  updated_at: string;
  profiles?: {
    full_name: string;
    email: string;
    avatar_url: string | null;
  };
}

const AdminFeedback: React.FC = () => {
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [filteredFeedback, setFilteredFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null);
  const [adminResponse, setAdminResponse] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [isSubmittingResponse, setIsSubmittingResponse] = useState(false);

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'pending', label: 'Pending' },
    { value: 'reviewed', label: 'Reviewed' },
    { value: 'resolved', label: 'Resolved' },
    { value: 'closed', label: 'Closed' }
  ];

  const typeOptions = [
    { value: 'all', label: 'All Types' },
    { value: 'general', label: 'General' },
    { value: 'bug', label: 'Bug Report' },
    { value: 'feature', label: 'Feature Request' },
    { value: 'appreciation', label: 'Appreciation' }
  ];

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'bug':
        return <FaBug className="text-red-500" />;
      case 'feature':
        return <FaLightbulb className="text-yellow-500" />;
      case 'appreciation':
        return <FaHeart className="text-pink-500" />;
      default:
        return <FiMessageSquare className="text-blue-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-200 dark:border-yellow-800';
      case 'reviewed':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-200 dark:border-blue-800';
      case 'resolved':
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-200 dark:border-green-800';
      case 'closed':
        return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/30 dark:text-gray-200 dark:border-gray-800';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/30 dark:text-gray-200 dark:border-gray-800';
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  useEffect(() => {
    filterFeedback();
  }, [feedback, statusFilter, typeFilter]);

  const fetchFeedback = async () => {
    try {
      const { data, error } = await supabase
        .from('feedback')
        .select(`
          *,
          profiles!feedback_user_id_fkey (
            full_name,
            email,
            avatar_url
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      setFeedback(data || []);
    } catch (error) {
      console.error('Error fetching feedback:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterFeedback = () => {
    let filtered = feedback;

    if (statusFilter !== 'all') {
      filtered = filtered.filter(item => item.status === statusFilter);
    }

    if (typeFilter !== 'all') {
      filtered = filtered.filter(item => item.type === typeFilter);
    }

    setFilteredFeedback(filtered);
  };

  const updateFeedbackStatus = async (id: string, status: string, response?: string) => {
    try {
      const updateData: any = { 
        status,
        updated_at: new Date().toISOString()
      };

      if (response) {
        updateData.admin_response = response;
        // Get current user ID for admin_id
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          updateData.admin_id = user.id;
        }
      }

      const { error } = await supabase
        .from('feedback')
        .update(updateData)
        .eq('id', id);

      if (error) {
        throw error;
      }

      // Update local state
      setFeedback(prev => prev.map(item => 
        item.id === id 
          ? { ...item, ...updateData }
          : item
      ));

      setSelectedFeedback(null);
      setAdminResponse('');
    } catch (error) {
      console.error('Error updating feedback:', error);
    }
  };

  const handleSubmitResponse = async () => {
    if (!selectedFeedback || !adminResponse.trim()) return;

    setIsSubmittingResponse(true);
    await updateFeedbackStatus(selectedFeedback.id, 'reviewed', adminResponse.trim());
    setIsSubmittingResponse(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div className="flex items-center gap-3">
            <div className="bg-indigo-100 dark:bg-indigo-900/30 p-3 rounded-lg">
              <FiMessageSquare className="text-indigo-600 dark:text-indigo-400 text-2xl" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Feedback Management
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Manage user feedback and support requests
              </p>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8"
        >
          {statusOptions.slice(1).map((status) => {
            const count = feedback.filter(item => item.status === status.value).length;
            return (
              <div key={status.value} className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{status.label}</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{count}</p>
                  </div>
                  <div className={`p-2 rounded-lg ${getStatusColor(status.value)}`}>
                    <FiClock />
                  </div>
                </div>
              </div>
            );
          })}
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 mb-8"
        >
          <div className="flex flex-wrap gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Type
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                {typeOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </motion.div>

        {/* Feedback List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {filteredFeedback.map((item) => (
            <motion.div
              key={item.id}
              whileHover={{ scale: 1.01 }}
              className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700 cursor-pointer"
              onClick={() => setSelectedFeedback(item)}
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  {getTypeIcon(item.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white truncate">
                      {item.subject}
                    </h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(item.status)}`}>
                      {item.status}
                    </span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                    {item.message}
                  </p>
                  <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-1">
                      <FiUser />
                      {item.profiles?.full_name || 'Anonymous'}
                    </div>
                    <div className="flex items-center gap-1">
                      <FiCalendar />
                      {new Date(item.created_at).toLocaleDateString()}
                    </div>
                    {item.rating && (
                      <div className="flex items-center gap-1">
                        <FiStar className="text-yellow-400" />
                        {item.rating}/5
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}

          {filteredFeedback.length === 0 && (
            <div className="text-center py-12">
              <FiMessageSquare className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-600 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No feedback found
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                No feedback matches your current filters.
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Feedback Detail Modal */}
      <AnimatePresence>
        {selectedFeedback && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedFeedback(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    {getTypeIcon(selectedFeedback.type)}
                    <div>
                      <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                        {selectedFeedback.subject}
                      </h2>
                      <p className="text-gray-600 dark:text-gray-400">
                        {selectedFeedback.profiles?.full_name || 'Anonymous'} • {new Date(selectedFeedback.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedFeedback(null)}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                  >
                    <FiX className="text-xl" />
                  </button>
                </div>

                {/* Content */}
                <div className="space-y-6">
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white mb-2">Message</h3>
                    <p className="text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                      {selectedFeedback.message}
                    </p>
                  </div>

                  {selectedFeedback.rating && (
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-white mb-2">Rating</h3>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <FiStar
                            key={star}
                            className={`text-lg ${
                              star <= selectedFeedback.rating!
                                ? 'text-yellow-400 fill-current'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                        <span className="ml-2 text-gray-600 dark:text-gray-400">
                          {selectedFeedback.rating}/5
                        </span>
                      </div>
                    </div>
                  )}

                  {selectedFeedback.email && (
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-white mb-2">Contact Email</h3>
                      <a
                        href={`mailto:${selectedFeedback.email}`}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                      >
                        <FiMail />
                        {selectedFeedback.email}
                        <FiExternalLink className="text-sm" />
                      </a>
                    </div>
                  )}

                  {selectedFeedback.admin_response && (
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-white mb-2">Admin Response</h3>
                      <p className="text-gray-700 dark:text-gray-300 bg-indigo-50 dark:bg-indigo-900/30 p-4 rounded-lg">
                        {selectedFeedback.admin_response}
                      </p>
                    </div>
                  )}

                  {/* Add Response */}
                  {selectedFeedback.status === 'pending' && (
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-white mb-2">Add Response</h3>
                      <textarea
                        value={adminResponse}
                        onChange={(e) => setAdminResponse(e.target.value)}
                        placeholder="Write a response to this feedback..."
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                    {selectedFeedback.status === 'pending' && (
                      <>
                        <Button
                          onClick={handleSubmitResponse}
                          disabled={!adminResponse.trim() || isSubmittingResponse}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2"
                        >
                          {isSubmittingResponse ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                          ) : (
                            <FiSend />
                          )}
                          Send Response
                        </Button>
                        <Button
                          onClick={() => updateFeedbackStatus(selectedFeedback.id, 'resolved')}
                          variant="secondary"
                          className="flex items-center gap-2"
                        >
                          <FiCheckCircle />
                          Mark as Resolved
                        </Button>
                      </>
                    )}
                    
                    {selectedFeedback.status !== 'closed' && (
                      <Button
                        onClick={() => updateFeedbackStatus(selectedFeedback.id, 'closed')}
                        variant="outline"
                        className="flex items-center gap-2"
                      >
                        <FiX />
                        Close
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminFeedback;
