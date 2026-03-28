import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiUsers,
  FiClock,
  FiGithub,
  FiStar,
  FiMail,
  FiArrowLeft,
} from 'react-icons/fi';
import toast from 'react-hot-toast';

// Default feature list
const defaultFeatures = [
  {
    title: 'Team Formation',
    description: 'Connect with like-minded students and form project teams',
  },
  {
    title: 'Skill Matching',
    description: 'Find teammates with complementary skills and expertise',
  },
  {
    title: 'Project Management',
    description: 'Manage team projects with integrated collaboration tools',
  },
  {
    title: 'Communication Hub',
    description: 'Integrated chat and communication features for teams',
  },
];

interface Feature {
  title: string;
  description: string;
}

interface ComingSoonProps {
  feature: string;
  description: string;
  icon?: React.ReactNode;
  features?: Feature[];
  releaseDate?: string | Date;
  onSubscribe?: (email: string) => Promise<void>;
  githubUrl?: string;
  showBackButton?: boolean;
  onBack?: () => void;
}

const ComingSoon: React.FC<ComingSoonProps> = ({
  feature,
  description,
  icon = <FiUsers className="text-4xl" />,
  features = defaultFeatures,
  releaseDate,
  onSubscribe,
  githubUrl = 'https://github.com',
  showBackButton = true,
  onBack,
}) => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [countdown, setCountdown] = useState<string | null>(null);

  // Calculate countdown if releaseDate is provided
  useEffect(() => {
    if (!releaseDate) return;

    const target = new Date(releaseDate).getTime();
    if (isNaN(target)) return;

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const diff = target - now;

      if (diff <= 0) {
        setCountdown('Launched! 🎉');
        clearInterval(interval);
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setCountdown(`${days}d ${hours}h ${minutes}m ${seconds}s`);
    }, 1000);

    return () => clearInterval(interval);
  }, [releaseDate]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your email address');
      return;
    }

    setIsSubmitting(true);
    try {
      if (onSubscribe) {
        await onSubscribe(email);
      } else {
        // Mock API call
        await new Promise((resolve) => setTimeout(resolve, 1000));
        toast.success('Thank you for subscribing! We’ll notify you when this feature launches.');
      }
      setEmail('');
    } catch (error) {
      toast.error('Something went wrong. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      window.history.back();
    }
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-bg-primary to-bg-tertiary/20 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background gradient (subtle) */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-tr from-accent/5 via-transparent to-accent/5"
        animate={{
          backgroundPosition: ['0% 0%', '100% 100%'],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          repeatType: 'reverse',
        }}
      />

      {/* Main card - landscape layout */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-bg-primary/80 backdrop-blur-sm rounded-3xl shadow-2xl border border-bg-tertiary/30 p-6 md:p-8 lg:p-10 max-w-5xl w-full relative z-10"
      >
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left Column: Hero Content */}
          <div className="flex-1 text-center lg:text-left">
            {/* Icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 15 }}
              className="bg-accent/10 w-20 h-20 md:w-24 md:h-24 rounded-full flex items-center justify-center mx-auto lg:mx-0 mb-6"
            >
              <div className="text-accent">{icon}</div>
            </motion.div>

            {/* Coming Soon Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="inline-flex items-center gap-2 bg-status-warning-bg/20 text-status-warning-text px-4 py-2 rounded-full text-sm font-medium mb-4"
            >
              <FiClock className="text-sm" />
              {releaseDate && countdown ? `Launch in ${countdown}` : 'Coming Soon'}
            </motion.div>

            {/* Feature Title */}
            <motion.h1
              variants={itemVariants}
              initial="hidden"
              animate="visible"
              className="text-2xl md:text-3xl lg:text-4xl font-bold text-text-primary mb-3"
            >
              {feature}
            </motion.h1>

            {/* Description */}
            <motion.p
              variants={itemVariants}
              initial="hidden"
              animate="visible"
              className="text-text-secondary text-base md:text-lg leading-relaxed mb-6"
            >
              {description}
            </motion.p>

            {/* CTA Section with Email Form */}
            <motion.div
              variants={itemVariants}
              initial="hidden"
              animate="visible"
              className="bg-bg-secondary/50 rounded-xl p-5 backdrop-blur-sm mb-6"
            >
              <h3 className="text-base md:text-lg font-semibold text-text-primary mb-1">
                Stay Updated
              </h3>
              <p className="text-text-secondary text-sm mb-3">
                Be the first to know when this feature is ready.
              </p>

              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 mb-4">
                <div className="flex-1 relative">
                  <FiMail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-tertiary" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full pl-10 pr-4 py-2 bg-bg-primary border border-bg-tertiary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent text-text-primary placeholder-text-tertiary"
                    disabled={isSubmitting}
                    aria-label="Email address for notification"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-accent text-text-tertiary rounded-lg hover:bg-accent-hover transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <span className="animate-spin">⏳</span>
                  ) : (
                    <FiStar />
                  )}
                  {isSubmitting ? 'Subscribing...' : 'Notify Me'}
                </button>
              </form>

              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gray-900 dark:bg-gray-700 text-white rounded-lg hover:bg-gray-800 dark:hover:bg-gray-600 transition-colors text-sm"
                >
                  <FiGithub />
                  View on GitHub
                </a>
              )}
            </motion.div>
          </div>

          {/* Right Column: Feature Previews */}
          <div className="flex-1">
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              {features.map((feat, idx) => (
                <motion.div
                  key={idx}
                  variants={itemVariants}
                  whileHover={{ scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                  className="bg-bg-secondary/70 rounded-lg p-4 hover:bg-bg-secondary transition-colors"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-2 h-2 bg-accent rounded-full" />
                    <span className="font-medium text-text-primary">{feat.title}</span>
                  </div>
                  <p className="text-sm text-text-secondary">{feat.description}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default ComingSoon;