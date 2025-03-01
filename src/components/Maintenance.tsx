import React from 'react';
import { Wrench, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

const Maintenance: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-primaryBg text-textPrimary px-4">
      <motion.div
        className="text-center max-w-2xl"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Icon with animation */}
        <motion.div
          className="flex justify-center mb-6"
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Wrench className="h-16 w-16 text-accentColor" />
        </motion.div>

        {/* Heading */}
        <h1 className="text-4xl sm:text-5xl font-bold mb-6">
          Site Under Maintenance
        </h1>

        {/* Description */}
        <p className="text-lg sm:text-xl text-textSecondary mb-8">
          We're currently performing scheduled maintenance to improve your experience. Please check back soon!
        </p>

        {/* Countdown or Status */}
        <div className="bg-secondaryBg p-6 rounded-lg shadow-md inline-block">
          <div className="flex items-center justify-center gap-3">
            <Clock className="h-6 w-6 text-textSecondary" />
            <span className="text-lg font-medium text-textPrimary">
              Estimated Time: 1 Hour
            </span>
          </div>
        </div>

        {/* Additional Info */}
        <p className="mt-8 text-sm text-textSecondary">
          For urgent inquiries, please contact{' '}
          <a
            href="mailto:salmanahmadyt@gmail.com"
            className="text-accentColor hover:text-accentColorHover underline"
          >
            salmanahmadyt@gmail.com
          </a>
          .
        </p>
      </motion.div>
    </div>
  );
};

export default Maintenance;