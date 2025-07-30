import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';
import { CheckCircle, XCircle, Loader } from 'lucide-react';
import Logo from '../../components/ui/Logo';

const AuthCallback: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('Processing authentication...');
  const navigate = useNavigate();

  useEffect(() => {
    handleAuthCallback();
  }, []);

  const handleAuthCallback = async () => {
    try {
      // Get the current URL hash and search params
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const urlParams = new URLSearchParams(window.location.search);
      
      // Check for errors in URL
      const error = hashParams.get('error') || urlParams.get('error');
      const errorDescription = hashParams.get('error_description') || urlParams.get('error_description');
      const type = hashParams.get('type') || urlParams.get('type');
      
      if (error) {
        console.error('Auth callback error:', error, errorDescription);
        throw new Error(decodeURIComponent(errorDescription || 'Authentication failed'));
      }

      // Get the session from Supabase
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error('Session error:', sessionError);
        throw new Error('Failed to get session: ' + sessionError.message);
      }

      // Handle different authentication types
      if (type === 'recovery') {
        // Password reset
        if (session) {
          setMessage('Password reset verified! You can now set a new password.');
          setSuccess(true);
          setTimeout(() => {
            navigate('/reset-password', { replace: true });
          }, 2000);
        } else {
          throw new Error('Password reset session not found');
        }
      } else if (type === 'signup' || type === 'email_change') {
        // Email verification
        if (session) {
          try {
            // Try to update the profile email_verified status
            const { error: updateError } = await supabase
              .from('profiles')
              .update({ 
                email_verified: true,
                updated_at: new Date().toISOString()
              })
              .eq('id', session.user.id);

            if (updateError) {
              console.warn('Profile update error (non-critical):', updateError);
              // Continue anyway as the main verification is complete
            }

            setMessage('Email verified successfully! Redirecting to dashboard...');
            setSuccess(true);
            setTimeout(() => {
              navigate('/dashboard', { replace: true });
            }, 2000);
          } catch (profileError) {
            console.warn('Profile update failed but email verification succeeded:', profileError);
            setMessage('Email verified successfully! Redirecting to dashboard...');
            setSuccess(true);
            setTimeout(() => {
              navigate('/dashboard', { replace: true });
            }, 2000);
          }
        } else {
          throw new Error('Email verification completed but no session found');
        }
      } else {
        // General authentication callback
        if (session) {
          setMessage('Authentication successful! Redirecting...');
          setSuccess(true);
          setTimeout(() => {
            navigate('/dashboard', { replace: true });
          }, 2000);
        } else {
          // No session but no error - might be a callback without session
          setMessage('Redirecting to login...');
          setTimeout(() => {
            navigate('/login', { replace: true });
          }, 2000);
        }
      }
    } catch (err: any) {
      console.error('Auth callback error:', err);
      setError(err.message || 'Authentication failed');
      setSuccess(false);
      
      // Auto redirect to login after error
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 5000);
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
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center"
        >
          <Logo className="h-12 mb-4" />
          <h2 className="text-center text-2xl sm:text-3xl font-bold text-text-primary">
            {loading ? 'Processing...' : success ? 'Success!' : 'Authentication Failed'}
          </h2>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="mt-8 bg-bg-secondary backdrop-blur-sm border border-bg-tertiary shadow-xl rounded-2xl p-6 sm:p-8"
        >
          <div className="text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full flex items-center justify-center border">
              {loading ? (
                <div className="bg-blue-100 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800">
                  <Loader className="h-8 w-8 text-blue-600 dark:text-blue-400 animate-spin" />
                </div>
              ) : success ? (
                <div className="bg-status-success-bg border-status-success-hover">
                  <CheckCircle className="h-8 w-8 text-status-success-text" />
                </div>
              ) : (
                <div className="bg-status-error-bg border-status-error-hover">
                  <XCircle className="h-8 w-8 text-status-error-text" />
                </div>
              )}
            </div>
            
            <div>
              <h3 className="text-lg font-medium text-text-primary mb-2">
                {loading ? 'Processing Authentication' : success ? 'Authentication Successful' : 'Authentication Error'}
              </h3>
              <p className="text-text-secondary">
                {error || message}
              </p>
            </div>

            {!loading && (
              <div className="pt-4">
                <button
                  onClick={() => navigate(success ? '/dashboard' : '/login', { replace: true })}
                  className="w-full py-3 px-4 rounded-lg font-medium bg-accent text-text-tertiary hover:bg-accent-hover focus:ring-2 focus:ring-offset-2 focus:ring-accent transition-colors"
                >
                  {success ? 'Continue to Dashboard' : 'Back to Login'}
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AuthCallback;
