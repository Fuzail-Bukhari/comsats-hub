import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthContext';
import { Eye, EyeOff, UserPlus, Mail, User, ArrowLeft, Lock, GraduationCap, Shield, Sparkles } from 'lucide-react';
import { FcGoogle } from 'react-icons/fc';
import { motion, AnimatePresence } from 'framer-motion';
import AUTH_CONFIG from '../../config/auth';
import {
  sanitizeInput,
  isValidEmail,
  PASSWORD_REQUIREMENTS,
  checkPasswordStrength,
  isValidSupabasePassword,
  getPasswordStrengthLevel
} from '../../utils/validation';

const RATE_LIMIT = {
  SIGNUP_COOLDOWN: 30
};

const Register: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState<number>(0);
  const [countdown, setCountdown] = useState(0);
  const navigate = useNavigate();
  const { session, loading: authLoading } = useAuth();

  useEffect(() => {
    let timer: number;
    if (countdown > 0) {
      timer = window.setInterval(() => {
        setCountdown(c => Math.max(0, c - 1));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [countdown]);

  useEffect(() => {
    if (!authLoading && session) {
      navigate('/dashboard');
    }
  }, [session, navigate, authLoading]);

  // Clean up noisy Supabase console logs
  useEffect(() => {
    if (!import.meta.env.DEV) {
      const originalConsoleLog = window.console.log;
      window.console.log = function (...args) {
        if (typeof args[0] === 'string' && args[0].includes('GoTrueClient')) return;
        originalConsoleLog.apply(window.console, args);
      };
      return () => {
        window.console.log = originalConsoleLog;
      };
    }
  }, []);

  const updatePasswordStrength = (password: string) => {
    const strength = checkPasswordStrength(password);
    setPasswordStrength(strength);
  };

  const getPasswordStrengthInfo = () => {
    const strengthInfo = getPasswordStrengthLevel(password);
    let colorClass = '';
    let textColorClass = '';

    switch (strengthInfo.level) {
      case 'very-weak':
        colorClass = 'bg-red-500';
        textColorClass = 'text-red-500';
        break;
      case 'weak':
        colorClass = 'bg-orange-500';
        textColorClass = 'text-orange-500';
        break;
      case 'fair':
        colorClass = 'bg-yellow-500';
        textColorClass = 'text-yellow-500';
        break;
      case 'good':
        colorClass = 'bg-blue-500';
        textColorClass = 'text-blue-500';
        break;
      case 'strong':
        colorClass = 'bg-green-500';
        textColorClass = 'text-green-500';
        break;
    }

    return {
      ...strengthInfo,
      colorClass,
      textColorClass
    };
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    updatePasswordStrength(e.target.value);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (countdown > 0) {
        throw new Error(`Please wait ${countdown} seconds before trying again.`);
      }

      const sanitizedEmail = sanitizeInput(email);
      const sanitizedFullName = sanitizeInput(fullName);
      
      if (!isValidEmail(sanitizedEmail)) {
        throw new Error('Please enter a valid email address');
      }
      if (sanitizedFullName.length < 2) {
        throw new Error('Full name must be at least 2 characters long');
      }

      const passwordValidation = isValidSupabasePassword(password);
      if (!passwordValidation.isValid) {
        throw new Error(passwordValidation.message);
      }

      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: sanitizedEmail,
        password,
        options: {
          data: {
            full_name: sanitizedFullName,
          },
          emailRedirectTo: AUTH_CONFIG.getRedirectURLs().emailVerification,
        },
      });

      if (signUpError) {
        if (signUpError.message.includes('User already registered')) {
          throw new Error('An account with this email already exists. Please try signing in instead.');
        } else if (signUpError.message.includes('Password should be at least')) {
          throw new Error('Password must be at least 6 characters long.');
        } else if (signUpError.message.includes('Signup is disabled')) {
          throw new Error('Registration is currently disabled. Please try again later.');
        } else {
          throw signUpError;
        }
      }

      if (!authData.user) {
        throw new Error('Registration failed. Please try again.');
      }

      setCountdown(RATE_LIMIT.SIGNUP_COOLDOWN);
      
      if (authData.user && !authData.session) {
        setVerificationSent(true);
      } else if (authData.session) {
        navigate('/dashboard');
      }
    } catch (err: any) {
      if (err.message && err.message.includes('session is not valid')) {
        setError('Session recovery failed. Please try signing in manually.');
      } else {
        setError(err.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setError('');
    setLoadingGoogle(true);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: AUTH_CONFIG.getRedirectURLs().signIn,
        },
      });

      if (error) throw error;
    } catch (err: any) {
      if (import.meta.env.DEV) {
        console.error('Google signup error:', err);
      }
      setError(err.message || 'Failed to sign up with Google. Please try again.');
    } finally {
      setLoadingGoogle(false);
    }
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.5,
        when: "beforeChildren",
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.5, ease: "easeOut" }
    }
  };

  const rightPanelVariants = {
    hidden: { x: 50, opacity: 0 },
    visible: {
      x: 0,
      opacity: 1,
      transition: { duration: 0.6, ease: "easeOut" }
    }
  };

  const imageVariants = {
    initial: { scale: 0.95, opacity: 0 },
    animate: {
      scale: 1,
      opacity: 1,
      transition: { duration: 0.5, delay: 0.2 }
    },
    hover: {
      scale: 1.02,
      transition: { duration: 0.3 }
    }
  };

  const floatingAnimation = {
    y: [0, -10, 0],
    transition: {
      duration: 3,
      repeat: Infinity,
      ease: "easeInOut"
    }
  };

  const pulseAnimation = {
    scale: [1, 1.05, 1],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: "easeInOut"
    }
  };

  if (session && !verificationSent) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden"
    >
      {/* Animated Background Particles */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            initial={{
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
            }}
            animate={{
              y: [null, -100, -200],
              opacity: [0, 1, 0],
            }}
            transition={{
              duration: Math.random() * 5 + 5,
              repeat: Infinity,
              delay: Math.random() * 5,
            }}
            className="absolute w-1 h-1 bg-indigo-400/30 rounded-full"
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-5xl">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
          className="grid lg:grid-cols-2 gap-0 bg-white rounded-2xl shadow-2xl overflow-hidden"
        >
          
          {/* LEFT COLUMN - Registration Form */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="p-8 md:p-10 bg-white"
          >
            {/* Logo with animation */}
            <motion.div variants={itemVariants} className="mb-8">
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 cursor-pointer"
              >
                <motion.div
                  animate={pulseAnimation}
                  className="w-8 h-8 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center"
                >
                  <GraduationCap className="h-4 w-4 text-white" />
                </motion.div>
                <h1 className="text-xl font-bold text-gray-900">
                  COMSATS<span className="text-indigo-600">Hub</span>
                </h1>
              </motion.div>
            </motion.div>

            {/* Welcome Section */}
            <motion.div variants={itemVariants} className="mb-6">
              <motion.h2
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="text-3xl font-bold text-gray-900 mb-2"
              >
                Create account
              </motion.h2>
              <motion.p
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-gray-600 text-sm"
              >
                Join the COMSATS Hub community
              </motion.p>
            </motion.div>

            {/* Messages with animation */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  className="mb-4 bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-200"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {verificationSent ? (
                <motion.div
                  key="verification-sent"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.4 }}
                  className="text-center space-y-4"
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.5 }}
                    className="mx-auto w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center"
                  >
                    <Mail className="h-6 w-6 text-green-600" />
                  </motion.div>
                  <h3 className="text-lg font-semibold text-gray-900">Check your email</h3>
                  <p className="text-gray-600 text-sm">
                    We sent a verification link to <span className="text-gray-900 font-medium">{email}</span>
                  </p>
                  <button
                    onClick={() => {
                      setVerificationSent(false);
                      setEmail('');
                      setPassword('');
                      setFullName('');
                    }}
                    className="text-sm text-indigo-600 hover:text-indigo-700 flex items-center justify-center gap-2 mx-auto"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Back to registration
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="registration-form"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.4 }}
                >
                  {/* Social Sign Up Button */}
                  <motion.div variants={itemVariants} className="mb-6">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleGoogleSignup}
                      disabled={loadingGoogle}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-all"
                    >
                      <FcGoogle className="h-5 w-5" />
                      <span className="text-sm font-medium text-gray-700">
                        {loadingGoogle ? 'Processing...' : 'Sign up with Google'}
                      </span>
                    </motion.button>
                  </motion.div>

                  {/* Or Divider */}
                  <motion.div variants={itemVariants} className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-200"></div>
                    </div>
                    <div className="relative flex justify-center">
                      <span className="px-3 bg-white text-xs text-gray-500">Or sign up with email</span>
                    </div>
                  </motion.div>

                  {/* Registration Form */}
                  <form onSubmit={handleRegister} className="space-y-4">
                    <motion.div variants={itemVariants}>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Full Name:
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <motion.input
                          whileFocus={{ scale: 1.02 }}
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                          placeholder="John Doe"
                        />
                      </div>
                    </motion.div>

                    <motion.div variants={itemVariants}>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email:
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <motion.input
                          whileFocus={{ scale: 1.02 }}
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                          placeholder="your@email.com"
                        />
                      </div>
                    </motion.div>

                    <motion.div variants={itemVariants}>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Password:
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <motion.input
                          whileFocus={{ scale: 1.02 }}
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={handlePasswordChange}
                          className="w-full pl-10 pr-10 py-2 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                          placeholder="Create a strong password"
                        />
                        {/* FIX: Eye = visible (click to hide), EyeOff = hidden (click to show) */}
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowPassword(prev => !prev);
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                        </motion.button>
                      </div>

                      {/* Password Strength Indicator */}
                      {password && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="mt-3"
                        >
                          <div className="flex justify-between text-xs text-gray-600 mb-1">
                            <span>Password Strength:</span>
                            <span className={`font-medium ${getPasswordStrengthInfo().textColorClass}`}>
                              {getPasswordStrengthInfo().text}
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-1.5">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${(getPasswordStrengthInfo().score / PASSWORD_REQUIREMENTS.MAX_STRENGTH) * 100}%` }}
                              className={`h-1.5 rounded-full transition-all duration-300 ${getPasswordStrengthInfo().colorClass}`}
                            />
                          </div>

                          {/* Password requirements checklist */}
                          <div className="mt-2 text-xs space-y-1">
                            <div className="text-gray-600 mb-1">Password must contain:</div>
                            <div className={`flex items-center gap-1 ${PASSWORD_REQUIREMENTS.UPPERCASE_REGEX.test(password) ? 'text-green-600' : 'text-gray-500'}`}>
                              <span>{PASSWORD_REQUIREMENTS.UPPERCASE_REGEX.test(password) ? '✓' : '○'}</span>
                              <span>At least one uppercase letter (A-Z)</span>
                            </div>
                            <div className={`flex items-center gap-1 ${PASSWORD_REQUIREMENTS.LOWERCASE_REGEX.test(password) ? 'text-green-600' : 'text-gray-500'}`}>
                              <span>{PASSWORD_REQUIREMENTS.LOWERCASE_REGEX.test(password) ? '✓' : '○'}</span>
                              <span>At least one lowercase letter (a-z)</span>
                            </div>
                            <div className={`flex items-center gap-1 ${PASSWORD_REQUIREMENTS.NUMBER_REGEX.test(password) ? 'text-green-600' : 'text-gray-500'}`}>
                              <span>{PASSWORD_REQUIREMENTS.NUMBER_REGEX.test(password) ? '✓' : '○'}</span>
                              <span>At least one number (0-9)</span>
                            </div>
                            <div className={`flex items-center gap-1 ${PASSWORD_REQUIREMENTS.SPECIAL_CHAR_REGEX.test(password) ? 'text-green-600' : 'text-gray-500'}`}>
                              <span>{PASSWORD_REQUIREMENTS.SPECIAL_CHAR_REGEX.test(password) ? '✓' : '○'}</span>
                              <span>At least one special character (!@#$%^&*)</span>
                            </div>
                            <div className={`flex items-center gap-1 ${password.length >= 6 ? 'text-green-600' : 'text-gray-500'}`}>
                              <span>{password.length >= 6 ? '✓' : '○'}</span>
                              <span>At least 6 characters long</span>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </motion.div>

                    {/* Action Buttons */}
                    <motion.div variants={itemVariants} className="flex gap-3 pt-4">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="submit"
                        disabled={loading || !isValidSupabasePassword(password).isValid || countdown > 0}
                        className="flex-1 py-2 rounded-lg font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {loading ? (
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity }}
                            className="h-4 w-4 border-2 border-white border-t-transparent rounded-full"
                          />
                        ) : countdown > 0 ? (
                          `Wait ${countdown}s`
                        ) : (
                          <>
                            <UserPlus className="h-4 w-4" />
                            Create account
                          </>
                        )}
                      </motion.button>
                    </motion.div>

                    {/* Link to Login */}
                    <motion.div variants={itemVariants} className="text-center pt-4">
                      <p className="text-sm text-gray-600">
                        Already have an account?{' '}
                        <Link
                          to="/login"
                          className="font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
                        >
                          Sign in here
                        </Link>
                      </p>
                    </motion.div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* RIGHT COLUMN - Student Benefits Panel */}
          <motion.div
            variants={rightPanelVariants}
            initial="hidden"
            animate="visible"
            className="relative hidden lg:flex flex-col bg-gradient-to-br from-indigo-50 to-purple-50 overflow-hidden"
          >
            <div className="relative h-full flex flex-col items-center justify-center p-8">
              {/* Animated Sparkles */}
              <motion.div
                animate={{
                  rotate: 360,
                  scale: [1, 1.2, 1],
                }}
                transition={{
                  rotate: { duration: 20, repeat: Infinity, ease: "linear" },
                  scale: { duration: 3, repeat: Infinity, ease: "easeInOut" }
                }}
                className="absolute top-4 left-4 opacity-30"
              >
                <Sparkles className="h-6 w-6 text-indigo-600" />
              </motion.div>

              {/* Illustration with animation */}
              <motion.div
                variants={imageVariants}
                initial="initial"
                animate="animate"
                whileHover="hover"
                className="relative group w-full max-w-md mb-6"
              >
                <motion.div
                  animate={floatingAnimation}
                  className="relative rounded-xl overflow-hidden shadow-xl"
                >
                  <img 
                    src="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&h=500&fit=crop"
                    alt="Students studying together"
                    className="w-full h-auto object-cover"
                  />
                  <motion.div
                    initial={{ opacity: 0 }}
                    whileHover={{ opacity: 1 }}
                    className="absolute inset-0 bg-gradient-to-t from-indigo-600/20 to-transparent"
                  />
                </motion.div>
              </motion.div>

              {/* Benefits Section */}
              <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="text-center"
              >
                <motion.h2
                  animate={{ scale: [1, 1.02, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="text-2xl font-bold text-gray-900 mb-3"
                >
                  Join the Community
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="text-gray-600 text-sm max-w-sm mx-auto leading-relaxed mb-4"
                >
                  Get access to courses, study materials, and connect with fellow students.
                </motion.p>
                
                {/* Feature List */}
                <div className="space-y-3 text-left">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
                      <Shield className="h-4 w-4 text-indigo-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Secure Access</p>
                      <p className="text-xs text-gray-500">Your data is protected</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                      <GraduationCap className="h-4 w-4 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Academic Resources</p>
                      <p className="text-xs text-gray-500">Access to past papers & notes</p>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Decorative animated elements */}
              <motion.div
                animate={{
                  y: [0, -10, 0],
                  rotate: [0, 10, -10, 0],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="absolute bottom-4 left-4 opacity-20"
              >
                <GraduationCap className="h-8 w-8 text-indigo-600" />
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Register;