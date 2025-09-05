import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiMessageSquare, 
  FiStar, 
  FiSend, 
  FiCheckCircle, 
  FiAlertCircle,
  FiHeart,
  FiZap
} from 'react-icons/fi';
import { FaBug, FaLightbulb } from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import Button from '../../components/ui/button';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthContext';

interface FeedbackData {
  type: 'general' | 'bug' | 'feature' | 'appreciation';
  subject: string;
  message: string;
  rating: number;
  email?: string;
}

const Feedback: React.FC = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState<FeedbackData>({
    type: 'general',
    subject: '',
    message: '',
    rating: 0,
    email: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const feedbackTypes = [
    {
      id: 'general' as const,
      label: 'General Feedback',
      icon: <FiMessageSquare />,
      description: 'Share your thoughts about the platform',
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-50 dark:bg-blue-900/20'
    },
    {
      id: 'bug' as const,
      label: 'Bug Report',
      icon: <FaBug />,
      description: 'Report issues or problems you encountered',
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-50 dark:bg-red-900/20'
    },
    {
      id: 'feature' as const,
      label: 'Feature Request',
      icon: <FaLightbulb />,
      description: 'Suggest new features or improvements',
      color: 'text-yellow-600 dark:text-yellow-400',
      bg: 'bg-yellow-50 dark:bg-yellow-900/20'
    },
    {
      id: 'appreciation' as const,
      label: 'Appreciation',
      icon: <FiHeart />,
      description: 'Show love for features you enjoy',
      color: 'text-pink-600 dark:text-pink-400',
      bg: 'bg-pink-50 dark:bg-pink-900/20'
    }
  ];

  const handleInputChange = (field: keyof FeedbackData, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleRatingClick = (rating: number) => {
    setFormData(prev => ({
      ...prev,
      rating
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.subject.trim() || !formData.message.trim()) {
      setSubmitStatus('error');
      setErrorMessage('Please fill in all required fields');
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');

    try {
      const { error } = await supabase
        .from('feedback')
        .insert([
          {
            user_id: user?.id,
            type: formData.type,
            subject: formData.subject.trim(),
            message: formData.message.trim(),
            rating: formData.rating || null,
            email: formData.email?.trim() || null,
            created_at: new Date().toISOString()
          }
        ]);

      if (error) {
        throw error;
      }

      setSubmitStatus('success');
      setFormData({
        type: 'general',
        subject: '',
        message: '',
        rating: 0,
        email: ''
      });
      
      toast.success('Feedback submitted successfully! Thank you for helping us improve.');
      
      // Auto-hide success message after 5 seconds
      setTimeout(() => {
        setSubmitStatus('idle');
      }, 5000);

    } catch (error: any) {
      console.error('Error submitting feedback:', error);
      setSubmitStatus('error');
      setErrorMessage(error.message || 'Failed to submit feedback. Please try again.');
      toast.error(error.message || 'Failed to submit feedback. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="bg-indigo-100 dark:bg-indigo-900/30 p-3 rounded-lg">
              <FiMessageSquare className="text-indigo-600 dark:text-indigo-400 text-2xl" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
              Share Your Feedback
            </h1>
          </div>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Your input helps us improve ComsatsHub for everyone. Whether it's a bug report, 
            feature request, or general feedback, we'd love to hear from you!
          </p>
        </motion.div>

        {/* Success/Error Messages */}
        <AnimatePresence>
          {submitStatus === 'success' && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-8 p-4 bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg"
            >
              <div className="flex items-center gap-3">
                <FiCheckCircle className="text-green-600 dark:text-green-400 text-xl" />
                <div>
                  <h3 className="font-medium text-green-800 dark:text-green-200">
                    Feedback Submitted Successfully!
                  </h3>
                  <p className="text-green-700 dark:text-green-300 text-sm">
                    Thank you for your feedback. We'll review it and get back to you if needed.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {submitStatus === 'error' && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-8 p-4 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg"
            >
              <div className="flex items-center gap-3">
                <FiAlertCircle className="text-red-600 dark:text-red-400 text-xl" />
                <div>
                  <h3 className="font-medium text-red-800 dark:text-red-200">
                    Error Submitting Feedback
                  </h3>
                  <p className="text-red-700 dark:text-red-300 text-sm">
                    {errorMessage}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Feedback Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden"
        >
          <div className="p-8">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Feedback Type Selection */}
              <div>
                <label className="block text-lg font-medium text-gray-900 dark:text-white mb-4">
                  What type of feedback is this?
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {feedbackTypes.map((type) => (
                    <motion.button
                      key={type.id}
                      type="button"
                      onClick={() => handleInputChange('type', type.id)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`p-4 rounded-lg border-2 transition-all text-left ${
                        formData.type === type.id
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                          : 'border-gray-200 dark:border-gray-600 hover:border-indigo-300 dark:hover:border-indigo-500'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${type.bg}`}>
                          {React.cloneElement(type.icon, { 
                            className: `text-lg ${type.color}` 
                          })}
                        </div>
                        <div>
                          <h3 className="font-medium text-gray-900 dark:text-white">
                            {type.label}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            {type.description}
                          </p>
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Subject <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => handleInputChange('subject', e.target.value)}
                  placeholder="Brief summary of your feedback"
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                  required
                />
              </div>

              {/* Rating (optional) */}
              <div>
                <label className="block text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Overall Rating (Optional)
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => handleRatingClick(star)}
                      className="transition-colors"
                    >
                      <FiStar
                        className={`text-2xl ${
                          star <= formData.rating
                            ? 'text-yellow-400 fill-current'
                            : 'text-gray-300 dark:text-gray-600'
                        }`}
                      />
                    </button>
                  ))}
                  {formData.rating > 0 && (
                    <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">
                      {formData.rating}/5 stars
                    </span>
                  )}
                </div>
              </div>

              {/* Message */}
              <div>
                <label className="block text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Your Feedback <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.message}
                  onChange={(e) => handleInputChange('message', e.target.value)}
                  placeholder="Please provide detailed feedback. The more specific you are, the better we can help!"
                  rows={6}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 resize-vertical"
                  required
                />
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {formData.message.length}/1000 characters
                </p>
              </div>

              {/* Contact Email (optional) */}
              <div>
                <label className="block text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Contact Email (Optional)
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="your.email@example.com"
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                />
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Leave this blank if you prefer anonymous feedback
                </p>
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <Button
                  type="submit"
                  disabled={isSubmitting || !formData.subject.trim() || !formData.message.trim()}
                  className="w-full sm:w-auto px-8 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <FiSend className="text-lg" />
                      Submit Feedback
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </motion.div>

        {/* Additional Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <div className="text-center p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-lg w-fit mx-auto mb-4">
              <FiZap className="text-blue-600 dark:text-blue-400 text-xl" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Quick Response</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              We review all feedback within 24-48 hours and respond to urgent issues immediately.
            </p>
          </div>

          <div className="text-center p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-lg w-fit mx-auto mb-4">
              <FiCheckCircle className="text-green-600 dark:text-green-400 text-xl" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Your Privacy</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Your feedback is confidential and used solely for improving our platform.
            </p>
          </div>

          <div className="text-center p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <div className="bg-purple-100 dark:bg-purple-900/30 p-3 rounded-lg w-fit mx-auto mb-4">
              <FiHeart className="text-purple-600 dark:text-purple-400 text-xl" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Community Driven</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Every piece of feedback helps us build a better experience for all COMSATS students.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Feedback;
