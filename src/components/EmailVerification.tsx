import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { CheckCircle, AlertCircle, Loader } from 'lucide-react';
import { motion } from 'framer-motion';
import Logo from './ui/Logo';

const EmailVerification: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const handleEmailVerification = async () => {
      try {
        // Check for error parameters in both search params and hash
        const urlSearchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        
        const errorParam = urlSearchParams.get('error') || hashParams.get('error');
        const errorDescription = urlSearchParams.get('error_description') || hashParams.get('error_description');
        
        if (errorParam) {
          console.error('Email verification error:', errorParam, errorDescription);
          setError(errorDescription?.replace(/\+/g, ' ') || 'Email verification failed');
          setLoading(false);
          return;
        }

        // Check for magic link tokens in URL hash
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        const tokenType = hashParams.get('type');

        if (accessToken && refreshToken) {
          console.log('Magic link tokens found, establishing session...');
          
          try {
            // Set the session using the tokens from the URL
            const { data, error: sessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken
            });

            if (sessionError) {
              console.error('Session error:', sessionError);
              setError('Failed to establish session. Please try signing in manually.');
              setLoading(false);
              return;
            }

            if (data.user) {
              console.log('Session established successfully for user:', data.user.email);
              
              // Ensure profile exists
              await ensureUserProfile(data.user);
              
              setSuccess(true);
              // Clean up the URL
              window.history.replaceState({}, document.title, window.location.pathname);
              
              // Redirect to dashboard
              setTimeout(() => {
                navigate('/dashboard', { replace: true });
              }, 2000);
            } else {
              setError('Failed to establish user session.');
              setLoading(false);
            }
          } catch (tokenError) {
            console.error('Token processing error:', tokenError);
            setError('Failed to process verification tokens. Please try signing in manually.');
            setLoading(false);
          }
        } else {
          // No tokens in URL, check if user is already signed in
          console.log('No tokens found, checking existing session...');
          
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();
          
          if (sessionError) {
            console.error('Session check error:', sessionError);
            setError('Unable to verify session. Please try signing in manually.');
            setLoading(false);
            return;
          }

          if (session?.user) {
            console.log('Existing session found for user:', session.user.email);
            await ensureUserProfile(session.user);
            setSuccess(true);
            setTimeout(() => {
              navigate('/dashboard', { replace: true });
            }, 2000);
          } else {
            console.log('No session found');
            setError('No verification data found. Please try the verification link again.');
            setLoading(false);
          }
        }
      } catch (err: any) {
        console.error('Email verification error:', err);
        setError('Email verification failed. Please try signing in manually.');
        setLoading(false);
      }
    };

    const ensureUserProfile = async (user: any) => {
      try {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', user.id)
          .single();

        if (profileError && profileError.code === 'PGRST116') {
          console.log('Creating profile for user...');
          const { error: createError } = await supabase
            .from('profiles')
            .insert({
              id: user.id,
              email: user.email,
              full_name: user.user_metadata?.full_name || 
                        user.user_metadata?.name || 
                        user.email?.split('@')[0] || 'User',
              is_verified: false, // This is for student verification, not email verification
              is_admin: false,
              is_owner: false,
              banned: false,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });

          if (createError) {
            console.error('Profile creation error:', createError);
          } else {
            console.log('Profile created successfully');
          }
        } else if (profileError) {
          console.error('Profile check error:', profileError);
        } else {
          console.log('Profile already exists');
        }
      } catch (profileErr) {
        console.error('Profile handling error:', profileErr);
      }
    };

    handleEmailVerification();
  }, [searchParams, navigate]);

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
            Email Verification
          </h2>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="mt-8 bg-bg-secondary backdrop-blur-sm border border-bg-tertiary shadow-xl rounded-2xl p-6 sm:p-8"
        >
          <div className="text-center space-y-4">
            {loading ? (
              <>
                <div className="mx-auto w-16 h-16 bg-bg-tertiary rounded-full flex items-center justify-center">
                  <Loader className="h-8 w-8 text-accent animate-spin" />
                </div>
                <h3 className="text-lg font-medium text-text-primary">Verifying your email...</h3>
                <p className="text-text-secondary">
                  Please wait while we verify your email address.
                </p>
              </>
            ) : success ? (
              <>
                <div className="mx-auto w-16 h-16 bg-status-success-bg rounded-full flex items-center justify-center border border-status-success-hover">
                  <CheckCircle className="h-8 w-8 text-status-success-text" />
                </div>
                <h3 className="text-lg font-medium text-text-primary">Email Verified Successfully!</h3>
                <p className="text-text-secondary">
                  Your email has been verified. You will be redirected to your dashboard in a few seconds.
                </p>
                <div className="pt-4">
                  <button
                    onClick={() => navigate('/dashboard')}
                    className="w-full py-3 px-4 rounded-lg font-medium bg-accent text-text-tertiary hover:bg-accent-hover focus:ring-2 focus:ring-offset-2 focus:ring-accent transition-colors"
                  >
                    Go to Dashboard
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="mx-auto w-16 h-16 bg-status-error-bg rounded-full flex items-center justify-center border border-status-error-hover">
                  <AlertCircle className="h-8 w-8 text-status-error-text" />
                </div>
                <h3 className="text-lg font-medium text-text-primary">Verification Failed</h3>
                <p className="text-text-secondary mb-4">
                  {error || 'We were unable to verify your email address.'}
                </p>
                <div className="space-y-3">
                  <button
                    onClick={() => navigate('/register')}
                    className="w-full py-3 px-4 rounded-lg font-medium bg-accent text-text-tertiary hover:bg-accent-hover focus:ring-2 focus:ring-offset-2 focus:ring-accent transition-colors"
                  >
                    Try Again
                  </button>
                  <button
                    onClick={() => navigate('/login')}
                    className="w-full py-3 px-4 rounded-lg font-medium bg-bg-tertiary text-text-primary hover:bg-bg-tertiary/80 focus:ring-2 focus:ring-offset-2 focus:ring-bg-tertiary transition-colors"
                  >
                    Back to Login
                  </button>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default EmailVerification;
