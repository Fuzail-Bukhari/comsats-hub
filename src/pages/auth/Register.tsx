import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthContext';
import { Eye, EyeOff, UserPlus, Mail, User, ArrowLeft, Lock } from 'lucide-react';
import { FcGoogle } from 'react-icons/fc';
import { motion, AnimatePresence } from 'framer-motion';
import Logo from '../../components/ui/Logo';
import { 
  sanitizeInput, 
  isValidEmail, 
  PASSWORD_REQUIREMENTS, 
  checkPasswordStrength 
} from '../../utils/validation';

const Register: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState<number>(0);
  const navigate = useNavigate();
  const { session, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && session) {
      // Show success message and redirect to dashboard
      navigate('/dashboard');
    }
  }, [session, navigate, authLoading]);

  const updatePasswordStrength = (password: string) => {
    const strength = checkPasswordStrength(password);
    setPasswordStrength(strength);
  };

  const getPasswordStrengthColor = () => {
    if (passwordStrength >= 4) return 'bg-status-success-bg';
    if (passwordStrength >= 3) return 'bg-status-warning-bg';
    return 'bg-status-error-bg';
  };

  const getPasswordStrengthText = () => {
    if (passwordStrength >= 4) return 'Strong';
    if (passwordStrength >= 3) return 'Medium';
    if (passwordStrength >= 1) return 'Weak';
    return 'Very Weak';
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
      // Validate inputs
      const sanitizedEmail = sanitizeInput(email);
      const sanitizedFullName = sanitizeInput(fullName);
      
      if (!isValidEmail(sanitizedEmail)) {
        throw new Error('Please enter a valid email address');
      }
      
      if (sanitizedFullName.length < 2) {
        throw new Error('Full name must be at least 2 characters long');
      }
      
      if (passwordStrength < 3) {
        throw new Error('Password is too weak. Please choose a stronger password.');
      }

      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: sanitizedEmail,
        password,
        options: {
          data: {
            full_name: sanitizedFullName,
          },
          emailRedirectTo: `${window.location.origin}/verify-email`,
        },
      });

      if (signUpError) throw signUpError;
      if (!authData.user) throw new Error('Registration failed');

      setVerificationSent(true);
    } catch (err: any) {
      // Log error for debugging in development only
      if (import.meta.env.DEV) {
        console.error('Registration error:', err);
      }
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setError('');
    setLoading(true);
  
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
  
      if (error) throw error;
    } catch (err: any) {
      // Log error for debugging in development only
      if (import.meta.env.DEV) {
        console.error('Google signup error:', err);
      }
      setError(err.message || 'Failed to sign up with Google. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (session && !verificationSent) {
    navigate('/');
    return null;
  }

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
            Create Your Account
          </h2>
          <p className="mt-2 text-center text-sm text-text-secondary">
            Join us to get started
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="mt-8 bg-bg-secondary backdrop-blur-sm border border-bg-tertiary shadow-xl rounded-2xl p-6 sm:p-8"
        >
          <AnimatePresence mode="wait">
            {verificationSent ? (
              <motion.div
                key="verification-sent"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="text-center space-y-6"
              >
                <div className="mx-auto w-16 h-16 bg-status-success-bg rounded-full flex items-center justify-center border border-status-success-hover">
                  <Mail className="h-8 w-8 text-status-success-text" />
                </div>
                <h3 className="text-lg font-medium text-text-primary">Verification Email Sent!</h3>
                <p className="text-text-secondary">
                  We've sent a verification link to <span className="font-medium">{email}</span>.
                  Please check your inbox and click the link to activate your account. Once verified, you'll be automatically signed in.
                </p>
                <button
                  onClick={() => {
                    setVerificationSent(false);
                    setEmail('');
                    setPassword('');
                    setFullName('');
                  }}
                  className="text-sm font-medium text-accent hover:text-accent-hover flex items-center justify-center gap-1 mx-auto"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to registration
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="registration-form"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-status-error-bg text-status-error-text p-3 rounded-lg text-sm border border-status-error-hover"
                  >
                    {error}
                  </motion.div>
                )}

                <form onSubmit={handleRegister} className="space-y-6">
                  <div>
                    <label htmlFor="fullName" className="block text-sm font-medium text-text-secondary mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <User className="h-5 w-5 text-text-secondary" />
                      </div>
                      <input
                        id="fullName"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary placeholder-text-secondary focus:ring-2 focus:ring-accent focus:border-accent transition-all"
                        placeholder="John Doe"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-text-secondary mb-2">
                      Email Address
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
                        onChange={handlePasswordChange}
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
                    {password && (
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-text-secondary mb-1">
                          <span>Password Strength:</span>
                          <span className={`font-medium ${getPasswordStrengthColor().replace('bg-', 'text-')}`}>
                            {getPasswordStrengthText()}
                          </span>
                        </div>
                        <div className="w-full bg-bg-tertiary rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${getPasswordStrengthColor()}`}
                            style={{ width: `${(passwordStrength / PASSWORD_REQUIREMENTS.MAX_STRENGTH) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    )}
                  </div>

                  <motion.button
                    type="submit"
                    disabled={loading || passwordStrength < 3}
                    whileHover={{ scale: passwordStrength >= 3 && !loading ? 1.02 : 1 }}
                    whileTap={{ scale: passwordStrength >= 3 && !loading ? 0.98 : 1 }}
                    className="w-full py-3 px-4 rounded-lg font-medium bg-accent text-text-tertiary hover:bg-accent-hover focus:ring-2 focus:ring-offset-2 focus:ring-accent disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Creating Account...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-5 w-5" />
                        Create Account
                      </>
                    )}
                  </motion.button>
                </form>

                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-bg-tertiary"></div>
                  </div>
                  <div className="relative flex justify-center">
                    <span className="px-2 bg-bg-secondary text-sm text-text-secondary">Or sign up with</span>
                  </div>
                </div>

                <motion.button
                  onClick={handleGoogleSignup}
                  disabled={loading}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-3 px-4 rounded-lg font-medium bg-bg-primary text-text-primary border border-bg-tertiary hover:border-accent focus:ring-2 focus:ring-accent disabled:opacity-50 transition-all flex items-center justify-center gap-3"
                >
                  <FcGoogle className="h-5 w-5 sm:h-6 sm:w-6" />
                  <span>{loading ? 'Processing...' : 'Continue with Google'}</span>
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <div className="mt-6 text-center text-sm text-text-secondary">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-accent hover:text-accent-hover transition-colors"
          >
            Sign in here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;