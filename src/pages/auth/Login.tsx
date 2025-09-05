import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthContext';
import { Eye, EyeOff, LogIn, Mail, Lock, ArrowLeft } from 'lucide-react';
import { FcGoogle } from 'react-icons/fc';
import { motion, AnimatePresence } from 'framer-motion';
import Logo from '../../components/ui/Logo';
import AUTH_CONFIG from '../../config/auth';

// Rate limiting constants
const RATE_LIMIT = {
  PASSWORD_RESET_COOLDOWN: 60, // 1 minute instead of 12 seconds
  MAX_LOGIN_ATTEMPTS: 5,
  LOGIN_LOCKOUT_DURATION: 15 * 60 * 1000 // 15 minutes
};

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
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
      // Show success message before redirecting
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
        // Provide user-friendly error messages
        if (authError.message.includes('Invalid login credentials')) {
          throw new Error('Invalid email or password. Please check your credentials and try again.');
        } else if (authError.message.includes('Email not confirmed')) {
          throw new Error('Please verify your email address before signing in. Check your inbox for the verification link.');
        } else {
          throw authError;
        }
      }
      if (!authData.user) throw new Error('Login failed. Please try again.');

      // Check if user is banned
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('banned')
        .eq('id', authData.user.id)
        .single();

      if (profileError) throw profileError;

      if (profile.banned) {
        throw new Error('Your account is banned.');
      }

      // Success! AuthContext will handle the redirect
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
        });      if (error) throw error;
    } catch (err: any) {
      console.error('Google sign-in error:', err);
      setError(err.message || 'Failed to sign in with Google');
    } finally {
      setLoadingGoogle(false);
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
          throw new Error('Too many requests. Please wait before requesting another reset link.');
        } else if (error.message.includes('User not found')) {
          throw new Error('No account found with this email address. Please check your email or create a new account.');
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
    <div className="min-h-screen bg-bg-primary flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-accent rounded-full filter blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-64 h-64 bg-accent rounded-full filter blur-3xl translate-x-1/2 translate-y-1/2"></div>
      </div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md">
        {/* Logo and Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center"
        >
          <Logo className="h-12 mb-4" />
          <h2 className="text-center text-2xl sm:text-3xl font-bold text-text-primary">
            {resetMode ? 'Reset Password' : 'Welcome Back'}
          </h2>
          <p className="mt-2 text-center text-sm text-text-secondary">
            {resetMode 
              ? "Enter your email to receive a reset link"
              : "Sign in to access your account"}
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="mt-8 bg-bg-secondary backdrop-blur-sm border border-bg-tertiary shadow-xl rounded-2xl p-6 sm:p-8"
        >
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 bg-status-error-bg text-status-error-text p-3 rounded-lg text-sm border border-status-error-hover"
            >
              {error}
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 bg-status-success-bg text-status-success-text p-3 rounded-lg text-sm border border-status-success-hover"
            >
              {success}
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            {resetMode ? (
              <motion.div
                key="reset-form"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                {resetSent ? (
                  <div className="text-center space-y-4">
                    <div className="mx-auto w-16 h-16 bg-status-success-bg rounded-full flex items-center justify-center border border-status-success-hover">
                      <Mail className="h-8 w-8 text-status-success-text" />
                    </div>
                    <h3 className="text-lg font-medium text-text-primary">Password Reset Email Sent!</h3>
                    <p className="text-text-secondary">
                      We've sent a password reset link to <span className="font-medium">{email}</span>.
                      Please check your inbox and click the link to reset your password. You'll be redirected to a secure page to set your new password.
                    </p>
                    <button
                      onClick={() => {
                        setResetMode(false);
                        setResetSent(false);
                      }}
                      className="mt-4 text-sm font-medium text-accent hover:text-accent-hover flex items-center justify-center gap-1 mx-auto"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back to login
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePasswordReset} className="space-y-6">
                    <div>
                      <label htmlFor="reset-email" className="block text-sm font-medium text-text-secondary mb-2">
                        Email address
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Mail className="h-5 w-5 text-text-secondary" />
                        </div>
                        <input
                          id="reset-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary placeholder-text-secondary focus:ring-2 focus:ring-accent focus:border-accent transition-all"
                          placeholder="your@email.com"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setResetMode(false)}
                        className="text-sm font-medium text-text-secondary hover:text-text-primary flex items-center gap-1"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Back to login
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || countdown > 0}
                      className="w-full py-3 px-4 rounded-lg font-medium bg-accent text-text-tertiary hover:bg-accent-hover focus:ring-2 focus:ring-offset-2 focus:ring-accent disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Sending...
                        </>
                      ) : countdown > 0 ? (
                        `Resend in ${countdown}s`
                      ) : (
                        'Send Reset Link'
                      )}
                    </button>
                  </form>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="login-form"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <form onSubmit={handleLogin} className="space-y-6">
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-text-secondary mb-2">
                      Email address
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Mail className="h-5 w-5 text-text-secondary" />
                      </div>
                      <input
                        id="email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary placeholder-text-secondary focus:ring-2 focus:ring-accent focus:border-accent transition-all"
                        placeholder="your@email.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-text-secondary mb-2">
                      Password
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-text-secondary" />
                      </div>
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-10 pr-10 py-3 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary placeholder-text-secondary focus:ring-2 focus:ring-accent focus:border-accent transition-all"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-secondary hover:text-text-primary transition-colors"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setResetMode(true);
                        setError('');
                      }}
                      className="text-sm font-medium text-accent hover:text-accent-hover transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-lg font-medium bg-accent text-text-tertiary hover:bg-accent-hover focus:ring-2 focus:ring-offset-2 focus:ring-accent disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Signing in...
                      </>
                    ) : (
                      <>
                        <LogIn className="h-5 w-5" />
                        Sign in
                      </>
                    )}
                  </button>
                </form>

                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-bg-tertiary/30"></div>
                  </div>
                  <div className="relative flex justify-center">
                    <span className="px-2 bg-bg-secondary text-sm text-text-secondary">Or continue with</span>
                  </div>
                </div>

                <motion.button
                  onClick={handleGoogleSignIn}
                  disabled={loadingGoogle}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-3 px-4 rounded-lg font-medium bg-bg-primary text-text-primary border border-bg-tertiary hover:border-accent focus:ring-2 focus:ring-accent disabled:opacity-50 transition-all flex items-center justify-center gap-3"
                >
                  <FcGoogle className="h-5 w-5 sm:h-6 sm:w-6" />
                  <span>{loadingGoogle ? 'Processing...' : 'Continue with Google'}</span>
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <div className="mt-6 text-center text-sm text-text-secondary">
          Don't have an account?{' '}
          <Link
            to="/register"
            className="font-medium text-accent hover:text-accent-hover transition-colors"
          >
            Sign up here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;