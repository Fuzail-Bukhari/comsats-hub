import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthContext';
import { Eye, EyeOff, LogIn, Mail, Lock, ArrowLeft, GraduationCap } from 'lucide-react';
import { FcGoogle } from 'react-icons/fc';
import { FaApple } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import AUTH_CONFIG from '../../config/auth';

const RATE_LIMIT = {
  PASSWORD_RESET_COOLDOWN: 60,
  MAX_LOGIN_ATTEMPTS: 5,
  LOGIN_LOCKOUT_DURATION: 15 * 60 * 1000
};

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingApple, setLoadingApple] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [success, setSuccess] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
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
      setSuccess('Welcome back! Redirecting to your dashboard...');
      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
    }
  }, [session, navigate, authLoading]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        if (authError.message.includes('Invalid login credentials')) {
          throw new Error('Invalid email or password. Please check your credentials and try again.');
        } else if (authError.message.includes('Email not confirmed')) {
          throw new Error('Please verify your email address before signing in.');
        } else {
          throw authError;
        }
      }
      if (!authData.user) throw new Error('Login failed. Please try again.');

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('banned')
        .eq('id', authData.user.id)
        .single();

      if (profileError) throw profileError;

      if (profile.banned) {
        throw new Error('Your account is banned.');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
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
      setError(err.message || 'Failed to sign in with Google');
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleAppleSignIn = async () => {
    setError('');
    setLoadingApple(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: {
          redirectTo: AUTH_CONFIG.getRedirectURLs().signIn,
        },
      });
      if (error) throw error;
    } catch (err: any) {
      setError(err.message || 'Failed to sign in with Apple');
    } finally {
      setLoadingApple(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (countdown > 0) {
        throw new Error(`Please wait ${countdown} seconds before requesting another reset link.`);
      }

      if (!email || !email.includes('@')) {
        throw new Error('Please enter a valid email address.');
      }

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: AUTH_CONFIG.getRedirectURLs().passwordReset,
      });

      if (error) {
        if (error.status === 429) {
          setCountdown(RATE_LIMIT.PASSWORD_RESET_COOLDOWN);
          throw new Error('Too many requests. Please wait.');
        } else if (error.message.includes('User not found')) {
          throw new Error('No account found with this email address.');
        }
        throw error;
      }

      setResetSent(true);
      setCountdown(RATE_LIMIT.PASSWORD_RESET_COOLDOWN);
    } catch (err: any) {
      console.error('Password reset error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="relative z-10 w-full max-w-5xl">
        <div className="grid lg:grid-cols-2 gap-0 bg-white rounded-2xl shadow-2xl overflow-hidden">
          
          {/* LEFT COLUMN - Login Form */}
          <div className="p-8 md:p-10 bg-white">
            {/* Logo */}
            <div className="mb-8">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <GraduationCap className="w-4 h-4 text-white" />
                </div>
                <h1 className="text-xl font-bold text-gray-900">
                  COMSATS<span className="text-indigo-600">Hub</span>
                </h1>
              </div>
            </div>

            {/* Welcome Section */}
            <div className="mb-6">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                Welcome back
              </h2>
              <p className="text-gray-600 text-sm">
                Please enter your details
              </p>
            </div>

            {/* Messages */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mb-4 bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-200"
                >
                  {error}
                </motion.div>
              )}
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mb-4 bg-green-50 text-green-600 p-3 rounded-lg text-sm border border-green-200"
                >
                  {success}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {resetMode ? (
                <motion.div
                  key="reset"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  {resetSent ? (
                    <div className="text-center space-y-4">
                      <div className="mx-auto w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                        <Mail className="w-6 h-6 text-green-600" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">Check your email</h3>
                      <p className="text-gray-600 text-sm">
                        We sent a reset link to <span className="text-gray-900 font-medium">{email}</span>
                      </p>
                      <button
                        onClick={() => {
                          setResetMode(false);
                          setResetSent(false);
                        }}
                        className="mt-2 text-sm text-indigo-600 hover:text-indigo-700 flex items-center justify-center gap-2 mx-auto"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        Back to sign in
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handlePasswordReset} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Email address
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                            placeholder="student@comsats.edu.pk"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={loading || countdown > 0}
                        className="w-full py-2 rounded-lg font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-all disabled:opacity-50"
                      >
                        {loading ? (
                          <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mx-auto" />
                        ) : countdown > 0 ? (
                          `Resend in ${countdown}s`
                        ) : (
                          'Send Reset Link'
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetMode(false)}
                        className="w-full text-center text-sm text-gray-500 hover:text-gray-700 transition-colors"
                      >
                        Back to login
                      </button>
                    </form>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="login"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  {/* Social Buttons */}
                  <div className="space-y-3 mb-6">
                    <button
                      onClick={handleGoogleSignIn}
                      disabled={loadingGoogle}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-all"
                    >
                      <FcGoogle className="w-5 h-5" />
                      <span className="text-sm font-medium text-gray-700">Log in with Google</span>
                    </button>
                    <button
                      onClick={handleAppleSignIn}
                      disabled={loadingApple}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-all"
                    >
                      <FaApple className="w-5 h-5 text-gray-700" />
                      <span className="text-sm font-medium text-gray-700">Log in with Apple</span>
                    </button>
                  </div>

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-200"></div>
                    </div>
                    <div className="relative flex justify-center">
                      <span className="px-3 bg-white text-xs text-gray-500">Or</span>
                    </div>
                  </div>

                  {/* Login Form */}
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email:
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                          placeholder="Your Email @"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Password:
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-10 pr-10 py-2 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                          placeholder="Your Password"
                        />
                        {/* FIX: Use functional updater + stopPropagation to prevent stale closure & bubbling */}
                       <button
  type="button"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    setShowPassword(prev => !prev);
  }}
  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
  aria-label={showPassword ? "Hide password" : "Show password"}
>
  {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
</button>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setResetMode(true)}
                        className="text-sm text-indigo-600 hover:text-indigo-700 transition-colors"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <div className="flex gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 py-2 rounded-lg font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {loading ? (
                          <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                        ) : (
                          <>
                            <LogIn className="w-4 h-4" />
                            Login
                          </>
                        )}
                      </button>
                      <Link
                        to="/register"
                        className="flex-1 py-2 rounded-lg font-semibold border border-gray-300 text-gray-700 hover:bg-gray-50 text-center transition-all"
                      >
                        Create account
                      </Link>
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* RIGHT COLUMN */}
          <div className="relative hidden lg:flex flex-col bg-gradient-to-br from-indigo-50 to-purple-50 overflow-hidden">
            <div className="relative h-full flex flex-col items-center justify-center p-8">
              <div className="text-center">
                <img 
                  src="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&h=500&fit=crop"
                  alt="Modern computer setup for students"
                  className="w-full max-w-md rounded-xl shadow-xl mb-6"
                />
                <h2 className="text-2xl font-bold text-gray-900 mb-3">
                  COMSATS Hub Portal
                </h2>
                <p className="text-gray-600 text-sm max-w-sm mx-auto leading-relaxed">
                  Your complete solution for accessing courses, managing grades, and connecting with the university community.
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Login;