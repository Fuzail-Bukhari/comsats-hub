import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Lock, ArrowLeft, CheckCircle, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import Logo from '../../components/ui/Logo';
import { checkPasswordStrength } from '../../utils/validation';

const ResetPassword: React.FC = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState<number>(0);
  const navigate = useNavigate();

  useEffect(() => {
    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Reset password auth event:', event, !!session);
      
      if (event === 'PASSWORD_RECOVERY') {
        // User is in password recovery mode - good!
        console.log('Password recovery mode detected');
      } else if (event === 'SIGNED_IN' && session) {
        // Password was successfully updated
        console.log('Password reset successful, showing success message...');
        setSuccess(true);
        setLoading(false);
        
        // Sign out the user and redirect to login after showing success message
        setTimeout(async () => {
          await supabase.auth.signOut();
          navigate('/login', { replace: true });
        }, 3000);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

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

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (passwordStrength < 3) {
      setError('Password is too weak. Please choose a stronger password.');
      setLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) {
        console.error('Password update error:', error);
        throw error;
      }

      console.log('Password updated successfully');
      // The auth state change listener will handle the redirect
    } catch (err: any) {
      console.error('Password update error:', err);
      setError(err.message || 'Failed to update password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background decorative elements - matching login page */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-accent rounded-full filter blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-64 h-64 bg-accent rounded-full filter blur-3xl translate-x-1/2 translate-y-1/2"></div>
      </div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md">
        {/* Logo and Header - matching login page */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center"
        >
          <Logo className="h-12 mb-4" />
          <h2 className="text-center text-2xl sm:text-3xl font-bold text-text-primary">
            Reset Your Password
          </h2>
          <p className="mt-2 text-center text-sm text-text-secondary">
            Enter a new password for your account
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
                <div className="mt-2">
                  <button
                    onClick={() => navigate('/login')}
                    className="text-sm underline hover:no-underline"
                  >
                    Request new password reset link
                  </button>
                </div>
              </motion.div>
            )}          
          {success ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-4"
            >
              <div className="mx-auto w-16 h-16 bg-status-success-bg rounded-full flex items-center justify-center border border-status-success-hover">
                <CheckCircle className="h-8 w-8 text-status-success-text" />
              </div>
              <h3 className="text-lg font-medium text-text-primary">Password Updated Successfully!</h3>
              <p className="text-text-secondary">
                Your password has been successfully updated. You will be redirected to the login page in a few seconds to sign in with your new password.
              </p>
            </motion.div>
          ) : !error ? (
            <form onSubmit={handlePasswordReset} className="space-y-6">
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-text-secondary mb-2">
                  New Password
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
                        className={`h-2 rounded-full ${getPasswordStrengthColor()} transition-all duration-300`}
                        style={{ width: `${(passwordStrength / 5) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-text-secondary mb-2">
                  Confirm New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-text-secondary" />
                  </div>
                  <input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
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
                  onClick={() => navigate('/login')}
                  className="text-sm font-medium text-text-secondary hover:text-text-primary flex items-center gap-1"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to login
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || passwordStrength < 3}
                className="w-full py-3 px-4 rounded-lg font-medium bg-accent text-text-tertiary hover:bg-accent-hover focus:ring-2 focus:ring-offset-2 focus:ring-accent disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Updating...
                  </>
                ) : (
                  'Update Password'
                )}
              </button>
            </form>
          ) : (
            <div className="text-center space-y-4">
              <p className="text-text-secondary">
                Please request a new password reset link to continue.
              </p>
              <button
                onClick={() => navigate('/login')}
                className="w-full py-3 px-4 rounded-lg font-medium bg-accent text-text-tertiary hover:bg-accent-hover focus:ring-2 focus:ring-offset-2 focus:ring-accent transition-colors"
              >
                Back to Login
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default ResetPassword;