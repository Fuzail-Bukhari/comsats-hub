import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const OAuthCallback: React.FC = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleOAuthCallback = async () => {
      try {
        // Check URL parameters for errors first
        const urlParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        
        const errorParam = urlParams.get('error') || hashParams.get('error');
        const errorDescription = urlParams.get('error_description') || hashParams.get('error_description');
        
        if (errorParam) {
          console.error('OAuth error from URL:', errorParam, errorDescription);
          setError(`Authentication failed: ${errorDescription || errorParam}`);
          setTimeout(() => {
            navigate('/login', { replace: true });
          }, 3000);
          return;
        }

        // Check the auth callback type from URL parameters
        const type = urlParams.get('type') || hashParams.get('type');
        
        // Get the current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('OAuth session error:', sessionError);
          setError('Failed to establish session. Please try again.');
          setTimeout(() => {
            navigate('/login', { replace: true });
          }, 3000);
          return;
        }

        // Handle different auth callback types
        if (type === 'recovery') {
          // Password reset - redirect to password reset page
          console.log('Password reset callback, redirecting to reset password page...');
          navigate('/reset-password', { replace: true });
          return;
        }

        if (type === 'signup') {
          // Email verification - redirect to email verification success or dashboard
          console.log('Email verification callback...');
          if (session?.user) {
            navigate('/dashboard', { replace: true });
          } else {
            navigate('/verify-email', { replace: true });
          }
          return;
        }

        // Default OAuth sign-in handling
        if (session?.user) {
          console.log('OAuth sign-in successful, redirecting to dashboard...');
          // Small delay to ensure auth context updates
          setTimeout(() => {
            navigate('/dashboard', { replace: true });
          }, 1000);
        } else {
          console.log('No session found, redirecting to login...');
          navigate('/login', { replace: true });
        }
      } catch (error) {
        console.error('OAuth callback error:', error);
        setError('Authentication failed. Please try again.');
        setTimeout(() => {
          navigate('/login', { replace: true });
        }, 3000);
      }
    };

    handleOAuthCallback();
  }, [navigate]);

  // Show loading state while processing
  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center">
      <div className="text-center max-w-md mx-auto p-6">
        {error ? (
          <>
            <div className="mb-4 text-red-500">
              <svg className="h-12 w-12 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-text-primary font-medium mb-2">Authentication Error</p>
            <p className="text-text-secondary text-sm mb-4">{error}</p>
            <p className="text-text-secondary text-xs">Redirecting to login...</p>
          </>
        ) : (
          <>
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent mx-auto mb-4"></div>
            <p className="text-text-secondary">Completing sign-in...</p>
          </>
        )}
      </div>
    </div>
  );
};

export default OAuthCallback;
