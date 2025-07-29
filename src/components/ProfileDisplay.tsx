import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { FaUserCircle } from 'react-icons/fa';
import { IoMdSchool } from 'react-icons/io';
import { MdEmail, MdPerson, MdCalendarToday } from 'react-icons/md';
import { calculateSemester } from './services/calculateSemester';
import { Profile } from '../interface/profile';

interface ProfileDisplayProps {
  profile: Profile;
}

const ProfileDisplay: React.FC<ProfileDisplayProps> = ({ profile }) => {
  // Memoized semester calculation
  const currentSemester = useMemo(() => {
    if (!profile?.starting_year || !profile?.ending_year) return 'N/A';
    return calculateSemester(profile.starting_year, profile.ending_year);
  }, [profile?.starting_year, profile?.ending_year]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.2 }}
      className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-700"
    >
      <div className="p-6 md:p-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Profile Overview
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Profile Card */}
          <div className="md:col-span-1">
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-xl p-6 h-full flex flex-col items-center">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name}
                  className="w-32 h-32 rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-lg mb-6"
                />
              ) : (
                <div className="w-32 h-32 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mb-6">
                  <FaUserCircle className="text-indigo-500 dark:text-indigo-400 text-5xl" />
                </div>
              )}

              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{profile.full_name}</h3>
              <p className="text-indigo-600 dark:text-indigo-400 mb-4">{profile.department}</p>

              <div className="w-full mt-auto space-y-3">
                <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                  <MdEmail className="text-indigo-500 dark:text-indigo-400" />
                  <span className="text-sm">{profile.email}</span>
                </div>
                <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                  <IoMdSchool className="text-indigo-500 dark:text-indigo-400" />
                  <span className="text-sm">Semester {currentSemester}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Academic Info */}
          <div className="md:col-span-2 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-gray-700/50 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  <MdPerson className="text-indigo-500 dark:text-indigo-400" />
                  Personal Details
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Full Name</p>
                    <p className="text-gray-900 dark:text-white">{profile.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Bio</p>
                    <p className="text-gray-900 dark:text-white whitespace-pre-line">
                      {profile.bio || 'No bio provided'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-700/50 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  <MdCalendarToday className="text-indigo-500 dark:text-indigo-400" />
                  Academic Timeline
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Start Year</p>
                    <p className="text-gray-900 dark:text-white">
                      {profile.starting_year ? new Date(profile.starting_year).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">End Year</p>
                    <p className="text-gray-900 dark:text-white">
                      {profile.ending_year ? new Date(profile.ending_year).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Current Semester</p>
                    <p className="text-indigo-600 dark:text-indigo-400 font-medium">
                      {currentSemester}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ProfileDisplay;
