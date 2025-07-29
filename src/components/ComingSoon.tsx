import React from 'react';
import { motion } from 'framer-motion';
import { FiUsers, FiClock, FiGithub, FiStar } from 'react-icons/fi';

interface ComingSoonProps {
  feature: string;
  description: string;
  icon?: React.ReactNode;
}

const ComingSoon: React.FC<ComingSoonProps> = ({ 
  feature, 
  description, 
  icon = <FiUsers className="text-4xl" /> 
}) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-bg-primary to-bg-tertiary/20 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-bg-primary rounded-3xl shadow-xl border border-bg-tertiary p-8 md:p-12 max-w-2xl w-full text-center"
      >
        {/* Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 15 }}
          className="bg-accent/10 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8"
        >
          <div className="text-accent">
            {icon}
          </div>
        </motion.div>

        {/* Coming Soon Badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="inline-flex items-center gap-2 bg-status-warning-bg/20 text-status-warning-text px-4 py-2 rounded-full text-sm font-medium mb-6"
        >
          <FiClock className="text-sm" />
          Coming Soon
        </motion.div>

        {/* Feature Title */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-3xl md:text-4xl font-bold text-text-primary mb-4"
        >
          {feature}
        </motion.h1>

        {/* Description */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-text-secondary text-lg leading-relaxed mb-8"
        >
          {description}
        </motion.p>

        {/* Features Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8"
        >
          <div className="bg-bg-secondary rounded-lg p-4 text-left">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-2 h-2 bg-accent rounded-full"></div>
              <span className="font-medium text-text-primary">Team Formation</span>
            </div>
            <p className="text-sm text-text-secondary">Connect with like-minded students and form project teams</p>
          </div>

          <div className="bg-bg-secondary rounded-lg p-4 text-left">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-2 h-2 bg-accent rounded-full"></div>
              <span className="font-medium text-text-primary">Skill Matching</span>
            </div>
            <p className="text-sm text-text-secondary">Find teammates with complementary skills and expertise</p>
          </div>

          <div className="bg-bg-secondary rounded-lg p-4 text-left">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-2 h-2 bg-accent rounded-full"></div>
              <span className="font-medium text-text-primary">Project Management</span>
            </div>
            <p className="text-sm text-text-secondary">Manage team projects with integrated collaboration tools</p>
          </div>

          <div className="bg-bg-secondary rounded-lg p-4 text-left">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-2 h-2 bg-accent rounded-full"></div>
              <span className="font-medium text-text-primary">Communication Hub</span>
            </div>
            <p className="text-sm text-text-secondary">Integrated chat and communication features for teams</p>
          </div>
        </motion.div>

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-bg-secondary rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold text-text-primary mb-2">Stay Updated</h3>
          <p className="text-text-secondary text-sm mb-4">
            We're working hard to bring you this amazing feature. It will be available in a future update!
          </p>
          
          <div className="flex items-center justify-center gap-4">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                window.open('https://github.com', '_blank');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gray-900 dark:bg-gray-700 text-white rounded-lg hover:bg-gray-800 dark:hover:bg-gray-600 transition-colors text-sm"
            >
              <FiGithub />
              View on GitHub
            </a>
            
            <button 
              onClick={() => {
                // Add your feedback/contact mechanism here
                alert('Thank you for your interest! This feature is coming soon.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-text-tertiary rounded-lg hover:bg-accent-hover transition-colors text-sm"
            >
              <FiStar />
              Stay Notified
            </button>
          </div>
        </motion.div>

        {/* Back Button */}
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          onClick={() => window.history.back()}
          className="mt-6 text-text-secondary hover:text-accent transition-colors"
        >
          ← Go Back
        </motion.button>
      </motion.div>
    </div>
  );
};

export default ComingSoon;
