import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Shield, 
  CheckCircle, 
  Clock, 
  XCircle, 
  AlertTriangle,
  ChevronRight
} from 'lucide-react';
import { Profile } from '../../interface/profile';

interface VerificationBannerProps {
  profile: Profile;
  className?: string;
}

const VerificationBanner: React.FC<VerificationBannerProps> = ({ 
  profile, 
  className = "" 
}) => {
  const navigate = useNavigate();

  // Don't show banner if user is already verified
  if (profile.is_verified) {
    return null;
  }

  // Determine verification status and appropriate messaging
  const getVerificationStatus = () => {
    if (profile.verification_status === 'pending') {
      return {
        status: 'pending',
        title: 'Verification Under Review',
        description: 'Your verification request is being reviewed by our team. You\'ll receive an update soon.',
        icon: Clock,
        iconColor: 'text-amber-500',
        bgColor: 'bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20',
        borderColor: 'border-amber-200 dark:border-amber-800',
        buttonText: 'View Status',
        buttonBg: 'bg-amber-600 hover:bg-amber-700',
        canClick: true
      };
    } else if (profile.verification_status === 'rejected') {
      return {
        status: 'rejected',
        title: 'Verification Needs Attention',
        description: 'Your verification was declined. Please review the feedback and resubmit with correct information.',
        icon: XCircle,
        iconColor: 'text-red-500',
        bgColor: 'bg-gradient-to-r from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20',
        borderColor: 'border-red-200 dark:border-red-800',
        buttonText: 'Resubmit',
        buttonBg: 'bg-red-600 hover:bg-red-700',
        canClick: true
      };
    } else {
      // No verification submitted
      return {
        status: 'unverified',
        title: 'Complete Your Profile Verification',
        description: 'Verify your student status to unlock all features including team creation, faculty reviews, and more.',
        icon: Shield,
        iconColor: 'text-indigo-500',
        bgColor: 'bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20',
        borderColor: 'border-indigo-200 dark:border-indigo-800',
        buttonText: 'Start Verification',
        buttonBg: 'bg-indigo-600 hover:bg-indigo-700',
        canClick: true
      };
    }
  };

  const verificationInfo = getVerificationStatus();
  const IconComponent = verificationInfo.icon;

  const handleClick = () => {
    if (verificationInfo.canClick) {
      navigate(`/profile/verification/${profile.id}`);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${verificationInfo.bgColor} ${verificationInfo.borderColor} border rounded-2xl p-6 shadow-lg ${className}`}
    >
      <div className="flex items-start gap-4">
        {/* Icon */}
        <div className="flex-shrink-0">
          <div className="bg-white dark:bg-gray-800 p-3 rounded-full shadow-md">
            <IconComponent className={`h-6 w-6 ${verificationInfo.iconColor}`} />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                {verificationInfo.title}
              </h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed mb-4">
                {verificationInfo.description}
              </p>

              {/* Features List for Unverified Users */}
              {verificationInfo.status === 'unverified' && (
                <div className="mb-4">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                    Unlock These Features:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'Team Management',
                      'Faculty Reviews',
                      'Study Groups',
                      'Resource Sharing'
                    ].map((feature, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-white/70 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300"
                      >
                        <CheckCircle className="h-3 w-3 mr-1 text-green-500" />
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Rejection Reason for Rejected Status */}
              {verificationInfo.status === 'rejected' && profile.verification_rejection_reason && (
                <div className="mb-4 p-3 bg-white/70 dark:bg-gray-800/70 rounded-lg">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                        Reason for Decline:
                      </p>
                      <p className="text-sm text-gray-800 dark:text-gray-200">
                        {profile.verification_rejection_reason}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleClick}
              className={`${verificationInfo.buttonBg} text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 shadow-md`}
            >
              <span>{verificationInfo.buttonText}</span>
              <ChevronRight className="h-4 w-4" />
            </motion.button>
          </div>
        </div>
      </div>

      {/* Progress Steps for New Users */}
      {verificationInfo.status === 'unverified' && (
        <div className="mt-6 pt-4 border-t border-white/30 dark:border-gray-700/30">
          <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-3">
            Quick Verification Process:
          </p>
          <div className="flex items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
            <div className="flex items-center gap-1">
              <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                1
              </div>
              <span>Upload Student Card</span>
            </div>
            <ChevronRight className="h-3 w-3" />
            <div className="flex items-center gap-1">
              <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                2
              </div>
              <span>Enter Details</span>
            </div>
            <ChevronRight className="h-3 w-3" />
            <div className="flex items-center gap-1">
              <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                3
              </div>
              <span>Get Verified</span>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default VerificationBanner;