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
  
  // Hide the completion widget completely if profile is 100% complete
  if (completionPercentage === 100) {
    return null;
  }
  
  // Helper function to get missing items for each section
  const getMissingItems = (sectionId: string) => {
    switch (sectionId) {
      case 'basic':
        const basicMissing = [];
        if (!profile.full_name || profile.full_name.trim() === '') basicMissing.push('Name');
        if (!profile.email || profile.email.trim() === '') basicMissing.push('Email');
        if (!profile.bio || profile.bio.trim() === '') basicMissing.push('Bio');
        if (!profile.department || profile.department.trim() === '') basicMissing.push('Department');
        return basicMissing;
      
      case 'academic':
        const academicMissing = [];
        if (!profile.starting_year) academicMissing.push('Start Year');
        if (!profile.ending_year) academicMissing.push('End Year');
        if (!profile.avatar_url || typeof profile.avatar_url !== 'string' || profile.avatar_url.trim() === '') {
          academicMissing.push('Profile Picture');
        }
        return academicMissing;
      
      case 'skills':
        const skillsMissing = [];
        if (!profile.skills || profile.skills.length === 0) skillsMissing.push('Skills');
        if (!profile.interests || profile.interests.length === 0) skillsMissing.push('Interests');
        return skillsMissing;
      
      case 'social':
        const socialMissing = [];
        if (!profile.social_links || profile.social_links.length === 0) socialMissing.push('Social Links');
        if (!profile.achievements || profile.achievements.length === 0) socialMissing.push('Achievements');
        return socialMissing;
      
      default:
        return [];
    }
  };

  const sections = [
    {
      id: 'basic',
      title: 'Basic Information',
      icon: <FaUser className="text-indigo-500" />,
      completed: !!(
        profile.full_name && profile.full_name.trim() !== '' &&
        profile.email && profile.email.trim() !== '' &&
        profile.bio && profile.bio.trim() !== '' &&
        profile.department && profile.department.trim() !== ''
      ),
      items: ['Name', 'Email', 'Bio', 'Department'],
      missingItems: getMissingItems('basic')
    },
    {
      id: 'academic',
      title: 'Academic Details',
      icon: <FaGraduationCap className="text-green-500" />,
      completed: !!(
        profile.starting_year && 
        profile.ending_year && 
        profile.avatar_url && 
        typeof profile.avatar_url === 'string' &&
        profile.avatar_url.trim() !== ''
      ),
      items: ['Start Year', 'End Year', 'Profile Picture'],
      missingItems: getMissingItems('academic')
    },
    {
      id: 'skills',
      title: 'Skills & Expertise',
      icon: <FaStar className="text-yellow-500" />,
      completed: !!(profile.skills && profile.skills.length > 0) && !!(profile.interests && profile.interests.length > 0),
      items: ['Programming Skills', 'Technical Skills', 'Interests'],
      missingItems: getMissingItems('skills')
    },
    {
      id: 'social',
      title: 'Social & Portfolio',
      icon: <FaGlobe className="text-purple-500" />,
      completed: !!(profile.social_links && profile.social_links.length > 0) && !!(profile.achievements && profile.achievements.length > 0),
      items: ['Social Links', 'Portfolio', 'Achievements'],
      missingItems: getMissingItems('social')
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
                {section.completed && (
                  <span className="ml-2 text-xs font-normal text-green-600 dark:text-green-400">
                    ✓ Complete
                  </span>
                )}
              </p>
              {section.completed ? (
                <p className="text-xs text-green-600 dark:text-green-400">
                  All information provided
                </p>
              ) : (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Missing: {section.missingItems.join(', ')}
                </p>
              )}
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
