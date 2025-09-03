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
  checkPasswordStrength,
  isValidSupabasePassword,
  getPasswordStrengthLevel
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

    // Clean up noisy Supabase console logs
    useEffect(() => {
      // Suppress GoTrueClient debug logs in production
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
      // Validate inputs
      const sanitizedEmail = sanitizeInput(email);
      const sanitizedFullName = sanitizeInput(fullName);
      if (!isValidEmail(sanitizedEmail)) {
        throw new Error('Please enter a valid email address');
      }
      if (sanitizedFullName.length < 2) {
        throw new Error('Full name must be at least 2 characters long');
      }
      
      // Validate password against Supabase requirements
      const passwordValidation = isValidSupabasePassword(password);
      if (!passwordValidation.isValid) {
        throw new Error(passwordValidation.message);
      }

      // Directly attempt signup - Supabase will handle duplicate detection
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
      if (signUpError) {
        // Handle specific Supabase errors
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
      // If user was created but not yet confirmed, show verification message
      if (authData.user && !authData.session) {
        setVerificationSent(true);
      } else if (authData.session) {
        // User was created and automatically signed in
        navigate('/dashboard');
      }
    } catch (err: any) {
      // Handle Supabase session recovery errors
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
                          <span className={`font-medium ${getPasswordStrengthInfo().textColorClass}`}>
                            {getPasswordStrengthInfo().text}
                          </span>
                        </div>
                        <div className="w-full bg-bg-tertiary rounded-full h-2">
                          <div
                            className={`h-2 rounded-full transition-all duration-300 ${getPasswordStrengthInfo().colorClass}`}
                            style={{ width: `${(getPasswordStrengthInfo().score / PASSWORD_REQUIREMENTS.MAX_STRENGTH) * 100}%` }}
                          ></div>
                        </div>
                        
                        {/* Password requirements checklist */}
                        <div className="mt-2 text-xs space-y-1">
                          <div className="text-text-secondary">Password must contain:</div>
                          <div className={`flex items-center gap-1 ${PASSWORD_REQUIREMENTS.UPPERCASE_REGEX.test(password) ? 'text-green-500' : 'text-text-secondary'}`}>
                            <span>{PASSWORD_REQUIREMENTS.UPPERCASE_REGEX.test(password) ? '✓' : '○'}</span>
                            <span>At least one uppercase letter (A-Z)</span>
                          </div>
                          <div className={`flex items-center gap-1 ${PASSWORD_REQUIREMENTS.LOWERCASE_REGEX.test(password) ? 'text-green-500' : 'text-text-secondary'}`}>
                            <span>{PASSWORD_REQUIREMENTS.LOWERCASE_REGEX.test(password) ? '✓' : '○'}</span>
                            <span>At least one lowercase letter (a-z)</span>
                          </div>
                          <div className={`flex items-center gap-1 ${PASSWORD_REQUIREMENTS.NUMBER_REGEX.test(password) ? 'text-green-500' : 'text-text-secondary'}`}>
                            <span>{PASSWORD_REQUIREMENTS.NUMBER_REGEX.test(password) ? '✓' : '○'}</span>
                            <span>At least one number (0-9)</span>
                          </div>
                          <div className={`flex items-center gap-1 ${PASSWORD_REQUIREMENTS.SPECIAL_CHAR_REGEX.test(password) ? 'text-green-500' : 'text-text-secondary'}`}>
                            <span>{PASSWORD_REQUIREMENTS.SPECIAL_CHAR_REGEX.test(password) ? '✓' : '○'}</span>
                            <span>At least one special character (@#$%)</span>
                          </div>
                          <div className={`flex items-center gap-1 ${password.length >= 6 ? 'text-green-500' : 'text-text-secondary'}`}>
                            <span>{password.length >= 6 ? '✓' : '○'}</span>
                            <span>At least 6 characters long</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <motion.button
                    type="submit"
                    disabled={loading || !isValidSupabasePassword(password).isValid}
                    whileHover={{ scale: isValidSupabasePassword(password).isValid && !loading ? 1.02 : 1 }}
                    whileTap={{ scale: isValidSupabasePassword(password).isValid && !loading ? 0.98 : 1 }}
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