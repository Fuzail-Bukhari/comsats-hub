import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { EnhancedProfile, Skill, Achievement, SocialLink, splitProfileData } from '../interface/enhancedProfile';
import { 
  FaPlus, 
  FaTimes,
  FaGithub, 
  FaLinkedin, 
  FaTwitter, 
  FaInstagram, 
  FaFacebook,
  FaGlobe,
  FaCheck,
  FaSave,
  FaCode,
  FaPalette,
  FaLanguage,
  FaDesktop,
  FaTools,
  FaStar,
  FaTrophy,
  FaGraduationCap,
  FaProjectDiagram,
  FaAward,
  FaLink
} from 'react-icons/fa';
import { logger } from '../utils/logger';

interface AdvancedProfileProps {
  profile: Partial<EnhancedProfile>;
  onUpdate: (updatedProfile: Partial<EnhancedProfile>) => void;
  saving?: boolean;
}

const AdvancedProfile: React.FC<AdvancedProfileProps> = ({ profile, onUpdate }) => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('skills');
  const [skills, setSkills] = useState<Skill[]>(profile.skills || []);
  const [achievements, setAchievements] = useState<Achievement[]>(profile.achievements || []);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(profile.social_links || []);
  const [interests, setInterests] = useState<string[]>(profile.interests || []);
  const [saving, setSaving] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalType, setModalType] = useState<'skill' | 'achievement' | 'social' | 'interest'>('skill');

  // Skill form state
  const [skillForm, setSkillForm] = useState({
    name: '',
    level: 'beginner' as Skill['level'],
    category: 'programming' as Skill['category']
  });

  // Achievement form state
  const [achievementForm, setAchievementForm] = useState({
    title: '',
    description: '',
    date: '',
    type: 'certification' as Achievement['type']
  });

  // Social link form state
  const [socialLinkForm, setSocialLinkForm] = useState({
    platform: '',
    url: '',
    verified: false
  });

  // Interest form state
  const [newInterest, setNewInterest] = useState('');

  // Save profile changes
  const saveProfile = async () => {
    setSaving(true);
    try {
      const updatedProfile = {
        ...profile,
        skills,
        achievements,
        social_links: socialLinks,
        interests,
      };

      // Ensure we have required fields for splitProfileData
      if (!updatedProfile.id || !updatedProfile.email || !updatedProfile.created_at || !updatedProfile.updated_at) {
        throw new Error('Missing required profile fields');
      }

      // Use the utility function to split profile data
      const { profileData, enhancedProfileData } = splitProfileData(updatedProfile as EnhancedProfile);

      // Update basic profile data in profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .update(profileData)
        .eq('id', user?.id);

      if (profileError) throw profileError;

      // Update enhanced profile data in enhanced_profiles table
      const { error: enhancedError } = await supabase
        .from('enhanced_profiles')
        .upsert(enhancedProfileData, {
          onConflict: 'user_id'
        });

      if (enhancedError) throw enhancedError;

      onUpdate(updatedProfile);
    } catch (err) {
      logger.error('Error saving profile:', err);
    } finally {
      setSaving(false);
    }
  };

  // Add skill
  const addSkill = () => {
    if (!skillForm.name.trim()) return;

    const newSkill: Skill = {
      id: Date.now().toString(),
      name: skillForm.name.trim(),
      level: skillForm.level,
      category: skillForm.category
    };

    setSkills([...skills, newSkill]);
    setSkillForm({ name: '', level: 'beginner', category: 'programming' });
    setShowAddModal(false);
  };

  // Add achievement
  const addAchievement = () => {
    if (!achievementForm.title.trim() || !achievementForm.description.trim()) return;

    const newAchievement: Achievement = {
      id: Date.now().toString(),
      title: achievementForm.title.trim(),
      description: achievementForm.description.trim(),
      date: achievementForm.date,
      type: achievementForm.type
    };

    setAchievements([...achievements, newAchievement]);
    setAchievementForm({ title: '', description: '', date: '', type: 'certification' });
    setShowAddModal(false);
  };

  // Add social link
  const addSocialLink = () => {
    if (!socialLinkForm.platform.trim() || !socialLinkForm.url.trim()) return;

    const newSocialLink: SocialLink = {
      id: Date.now().toString(),
      platform: socialLinkForm.platform.trim(),
      url: socialLinkForm.url.trim(),
      verified: false
    };

    setSocialLinks([...socialLinks, newSocialLink]);
    setSocialLinkForm({ platform: '', url: '', verified: false });
    setShowAddModal(false);
  };

  // Add interest
  const addInterest = () => {
    if (!newInterest.trim() || interests.includes(newInterest.trim())) return;

    setInterests([...interests, newInterest.trim()]);
    setNewInterest('');
    setShowAddModal(false);
  };

  // Remove skill
  const removeSkill = (id: string) => {
    setSkills(skills.filter(skill => skill.id !== id));
  };

  // Remove achievement
  const removeAchievement = (id: string) => {
    setAchievements(achievements.filter(achievement => achievement.id !== id));
  };

  // Remove social link
  const removeSocialLink = (id: string) => {
    setSocialLinks(socialLinks.filter(link => link.id !== id));
  };

  // Remove interest
  const removeInterest = (interest: string) => {
    setInterests(interests.filter(i => i !== interest));
  };

  // Get skill level color
  const getSkillLevelColor = (level: Skill['level']) => {
    switch (level) {
      case 'beginner': return 'bg-blue-100 text-blue-800';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'advanced': return 'bg-orange-100 text-orange-800';
      case 'expert': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Get skill category icon
  const getSkillCategoryIcon = (category: Skill['category']) => {
    switch (category) {
      case 'programming': return <FaCode className="text-blue-500" />;
      case 'design': return <FaPalette className="text-purple-500" />;
      case 'language': return <FaLanguage className="text-green-500" />;
      case 'software': return <FaDesktop className="text-indigo-500" />;
      case 'other': return <FaTools className="text-gray-500" />;
      default: return <FaTools className="text-gray-500" />;
    }
  };

  // Get achievement type icon
  const getAchievementTypeIcon = (type: Achievement['type']) => {
    switch (type) {
      case 'certification': return <FaAward className="text-yellow-500" />;
      case 'project': return <FaProjectDiagram className="text-blue-500" />;
      case 'competition': return <FaTrophy className="text-gold-500" />;
      case 'academic': return <FaGraduationCap className="text-green-500" />;
      case 'other': return <FaStar className="text-gray-500" />;
      default: return <FaStar className="text-gray-500" />;
    }
  };

  // Get social platform icon
  const getSocialPlatformIcon = (platform: string) => {
    const lowerPlatform = platform.toLowerCase();
    if (lowerPlatform.includes('github')) return <FaGithub className="text-gray-900" />;
    if (lowerPlatform.includes('linkedin')) return <FaLinkedin className="text-blue-600" />;
    if (lowerPlatform.includes('twitter')) return <FaTwitter className="text-blue-400" />;
    if (lowerPlatform.includes('instagram')) return <FaInstagram className="text-pink-500" />;
    if (lowerPlatform.includes('facebook')) return <FaFacebook className="text-blue-600" />;
    return <FaGlobe className="text-gray-500" />;
  };

  // Open add modal
  const openAddModal = (type: 'skill' | 'achievement' | 'social' | 'interest') => {
    setModalType(type);
    setShowAddModal(true);
  };

  const tabs = [
    { id: 'skills', label: 'Skills', icon: <FaCode /> },
    { id: 'achievements', label: 'Achievements', icon: <FaTrophy /> },
    { id: 'social', label: 'Social Links', icon: <FaLink /> },
    { id: 'interests', label: 'Interests', icon: <FaStar /> }
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Advanced Profile
          </h3>
          <button
            onClick={saveProfile}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Saving...
              </>
            ) : (
              <>
                <FaSave /> Save Changes
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {tab.icon}
              {tab.label}
            </div>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-6">
        {activeTab === 'skills' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-medium text-gray-900 dark:text-white">
                Skills & Expertise
              </h4>
              <button
                onClick={() => openAddModal('skill')}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
              >
                <FaPlus /> Add Skill
              </button>
            </div>

            {skills.length === 0 ? (
              <div className="text-center py-8">
                <FaCode className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-gray-600 dark:text-gray-400">No skills added yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {skills.map(skill => (
                  <motion.div
                    key={skill.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg border border-gray-200 dark:border-gray-600"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getSkillCategoryIcon(skill.category)}
                        <h5 className="font-medium text-gray-900 dark:text-white">
                          {skill.name}
                        </h5>
                      </div>
                      <button
                        onClick={() => removeSkill(skill.id)}
                        className="text-red-500 hover:text-red-700 transition-colors"
                      >
                        <FaTimes />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSkillLevelColor(skill.level)}`}>
                        {skill.level}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {skill.category}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-medium text-gray-900 dark:text-white">
                Achievements & Certifications
              </h4>
              <button
                onClick={() => openAddModal('achievement')}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
              >
                <FaPlus /> Add Achievement
              </button>
            </div>

            {achievements.length === 0 ? (
              <div className="text-center py-8">
                <FaTrophy className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-gray-600 dark:text-gray-400">No achievements added yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {achievements.map(achievement => (
                  <motion.div
                    key={achievement.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg border border-gray-200 dark:border-gray-600"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getAchievementTypeIcon(achievement.type)}
                        <h5 className="font-medium text-gray-900 dark:text-white">
                          {achievement.title}
                        </h5>
                      </div>
                      <button
                        onClick={() => removeAchievement(achievement.id)}
                        className="text-red-500 hover:text-red-700 transition-colors"
                      >
                        <FaTimes />
                      </button>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {achievement.description}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {achievement.type}
                      </span>
                      {achievement.date && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          • {new Date(achievement.date).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'social' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-medium text-gray-900 dark:text-white">
                Social Links & Portfolio
              </h4>
              <button
                onClick={() => openAddModal('social')}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
              >
                <FaPlus /> Add Link
              </button>
            </div>

            {socialLinks.length === 0 ? (
              <div className="text-center py-8">
                <FaLink className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-gray-600 dark:text-gray-400">No social links added yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {socialLinks.map(link => (
                  <motion.div
                    key={link.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg border border-gray-200 dark:border-gray-600"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {getSocialPlatformIcon(link.platform)}
                        <div>
                          <h5 className="font-medium text-gray-900 dark:text-white">
                            {link.platform}
                          </h5>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                          >
                            {link.url}
                          </a>
                        </div>
                        {link.verified && (
                          <FaCheck className="text-green-500" />
                        )}
                      </div>
                      <button
                        onClick={() => removeSocialLink(link.id)}
                        className="text-red-500 hover:text-red-700 transition-colors"
                      >
                        <FaTimes />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'interests' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-medium text-gray-900 dark:text-white">
                Interests & Hobbies
              </h4>
              <button
                onClick={() => openAddModal('interest')}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
              >
                <FaPlus /> Add Interest
              </button>
            </div>

            {interests.length === 0 ? (
              <div className="text-center py-8">
                <FaStar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-gray-600 dark:text-gray-400">No interests added yet</p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {interests.map(interest => (
                  <motion.span
                    key={interest}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-200 rounded-full text-sm"
                  >
                    {interest}
                    <button
                      onClick={() => removeInterest(interest)}
                      className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                    >
                      <FaTimes className="text-xs" />
                    </button>
                  </motion.span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-md w-full p-6 border border-gray-200 dark:border-gray-700"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Add {modalType === 'skill' ? 'Skill' : 
                      modalType === 'achievement' ? 'Achievement' : 
                      modalType === 'social' ? 'Social Link' : 'Interest'}
                </h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                >
                  <FaTimes className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                {modalType === 'skill' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Skill Name
                      </label>
                      <input
                        type="text"
                        value={skillForm.name}
                        onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="e.g., React, Python, Design"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Level
                      </label>
                      <select
                        value={skillForm.level}
                        onChange={(e) => setSkillForm({ ...skillForm, level: e.target.value as Skill['level'] })}
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                        <option value="expert">Expert</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Category
                      </label>
                      <select
                        value={skillForm.category}
                        onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value as Skill['category'] })}
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option value="programming">Programming</option>
                        <option value="design">Design</option>
                        <option value="language">Language</option>
                        <option value="software">Software</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </>
                )}

                {modalType === 'achievement' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Title
                      </label>
                      <input
                        type="text"
                        value={achievementForm.title}
                        onChange={(e) => setAchievementForm({ ...achievementForm, title: e.target.value })}
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="e.g., AWS Certified Developer"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Description
                      </label>
                      <textarea
                        value={achievementForm.description}
                        onChange={(e) => setAchievementForm({ ...achievementForm, description: e.target.value })}
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        rows={3}
                        placeholder="Brief description of the achievement"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Date
                      </label>
                      <input
                        type="date"
                        value={achievementForm.date}
                        onChange={(e) => setAchievementForm({ ...achievementForm, date: e.target.value })}
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Type
                      </label>
                      <select
                        value={achievementForm.type}
                        onChange={(e) => setAchievementForm({ ...achievementForm, type: e.target.value as Achievement['type'] })}
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option value="certification">Certification</option>
                        <option value="project">Project</option>
                        <option value="competition">Competition</option>
                        <option value="academic">Academic</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </>
                )}

                {modalType === 'social' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Platform
                      </label>
                      <input
                        type="text"
                        value={socialLinkForm.platform}
                        onChange={(e) => setSocialLinkForm({ ...socialLinkForm, platform: e.target.value })}
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="e.g., GitHub, LinkedIn, Portfolio"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        URL
                      </label>
                      <input
                        type="url"
                        value={socialLinkForm.url}
                        onChange={(e) => setSocialLinkForm({ ...socialLinkForm, url: e.target.value })}
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="https://github.com/username"
                      />
                    </div>
                  </>
                )}

                {modalType === 'interest' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Interest
                    </label>
                    <input
                      type="text"
                      value={newInterest}
                      onChange={(e) => setNewInterest(e.target.value)}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="e.g., Machine Learning, Photography, Music"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (modalType === 'skill') addSkill();
                    else if (modalType === 'achievement') addAchievement();
                    else if (modalType === 'social') addSocialLink();
                    else if (modalType === 'interest') addInterest();
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
                >
                  Add
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdvancedProfile;
