import React from 'react';
import { motion } from 'framer-motion';
import { FaCheckCircle, FaCircle, FaUser, FaGraduationCap, FaStar, FaGlobe } from 'react-icons/fa';
import { EnhancedProfile, calculateProfileCompletion } from '../../interface/enhancedProfile';

interface ProfileCompletionProps {
  profile: Partial<EnhancedProfile>;
  onSectionClick?: (section: string) => void;
  className?: string;
}

const ProfileCompletion: React.FC<ProfileCompletionProps> = ({ profile, onSectionClick, className }) => {
  const completionPercentage = calculateProfileCompletion(profile);
  
  // Don't show the completion widget if profile is 100% complete
  if (completionPercentage === 100) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-2xl p-6 border border-green-200 dark:border-green-800 ${className || ''}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <FaCheckCircle className="text-green-600 dark:text-green-400 text-2xl" />
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-green-800 dark:text-green-200 mb-1">
                🎉 Profile Complete!
              </h3>
              <p className="text-green-700 dark:text-green-300 text-sm">
                Your profile is fully optimized and ready to showcase your skills and achievements.
              </p>
            </div>
          </div>
          
          {/* Profile Stats */}
          <div className="hidden md:flex items-center gap-6 text-sm">
            <div className="text-center">
              <div className="font-semibold text-green-800 dark:text-green-200">
                {profile?.skills?.length || 0}
              </div>
              <div className="text-green-600 dark:text-green-400">Skills</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-green-800 dark:text-green-200">
                {profile?.achievements?.length || 0}
              </div>
              <div className="text-green-600 dark:text-green-400">Achievements</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-green-800 dark:text-green-200">
                {profile?.social_links?.length || 0}
              </div>
              <div className="text-green-600 dark:text-green-400">Links</div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }
  
  const sections = [
    {
      id: 'basic',
      title: 'Basic Information',
      icon: <FaUser className="text-indigo-500" />,
      completed: !!(profile.full_name && profile.email && profile.bio && profile.department),
      items: ['Name', 'Email', 'Bio', 'Department']
    },
    {
      id: 'academic',
      title: 'Academic Details',
      icon: <FaGraduationCap className="text-green-500" />,
      completed: !!(profile.starting_year && profile.ending_year && profile.avatar_url),
      items: ['Start Year', 'End Year', 'Profile Picture']
    },
    {
      id: 'skills',
      title: 'Skills & Expertise',
      icon: <FaStar className="text-yellow-500" />,
      completed: !!(profile.skills && profile.skills.length > 0) && !!(profile.interests && profile.interests.length > 0),
      items: ['Programming Skills', 'Technical Skills', 'Interests']
    },
    {
      id: 'social',
      title: 'Social & Portfolio',
      icon: <FaGlobe className="text-purple-500" />,
      completed: !!(profile.social_links && profile.social_links.length > 0) && !!(profile.achievements && profile.achievements.length > 0),
      items: ['Social Links', 'Portfolio', 'Achievements']
    }
  ];

  const completedSections = sections.filter(section => section.completed).length;

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 border border-gray-200 dark:border-gray-700 ${className || ''}`}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Profile Completion
        </h3>
        <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
          {completionPercentage}%
        </span>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
          <motion.div
            className="bg-gradient-to-r from-indigo-500 to-purple-500 h-3 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${completionPercentage}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
          <span>Incomplete</span>
          <span>Complete</span>
        </div>
      </div>

      {/* Section Progress */}
      <div className="space-y-3">
        {sections.map((section, index) => (
          <motion.div
            key={section.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer hover:shadow-md ${
              section.completed
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600 hover:border-indigo-300 dark:hover:border-indigo-500'
            }`}
            onClick={() => onSectionClick?.(section.id)}
          >
            <div className="flex-shrink-0">
              {section.completed ? (
                <FaCheckCircle className="text-green-500 text-xl" />
              ) : (
                <FaCircle className="text-gray-400 text-xl" />
              )}
            </div>
            
            <div className="flex-shrink-0">
              {section.icon}
            </div>
            
            <div className="flex-1 min-w-0">
              <p className={`font-medium ${
                section.completed 
                  ? 'text-green-700 dark:text-green-300' 
                  : 'text-gray-700 dark:text-gray-300'
              }`}>
                {section.title}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {section.items.join(' • ')}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Summary */}
      <div className="mt-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
              {completedSections} of {sections.length} sections completed
            </p>
            <p className="text-xs text-indigo-600 dark:text-indigo-400">
              {completionPercentage === 100 
                ? "🎉 Your profile is complete!" 
                : `Complete ${100 - completionPercentage}% more to unlock all features`
              }
            </p>
          </div>
          {completionPercentage === 100 && (
            <FaCheckCircle className="text-green-500 text-2xl" />
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileCompletion;
