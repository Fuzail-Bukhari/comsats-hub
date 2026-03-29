import React, { useCallback, useEffect, useRef } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';
import Sidebar from './Sidebar';

const Layout: React.FC = () => {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const isSigningOutRef = useRef(false);

  const getErrorMessage = (error: unknown) => {
    if (!error) return '';
    if (typeof error === 'string') return error;
    if (error instanceof Error) return error.message;
    if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
      return error.message;
    }
    return '';
  };

  const getErrorCode = (error: unknown) => {
    if (typeof error === 'object' && error !== null && 'code' in error) {
      return String(error.code);
    }
    return '';
  };

  const isInvalidRefreshTokenError = (error: unknown) => {
    const message = getErrorMessage(error).toLowerCase();
    return (
      message.includes('invalid refresh token') ||
      message.includes('refresh token not found') ||
      message.includes('refresh_token_not_found')
    );
  };

  const isRecoverableAuthError = (error: unknown) => {
    const message = getErrorMessage(error).toLowerCase();
    const code = getErrorCode(error);
    return message.includes('jwt expired') || code === 'PGRST301' || code === '401';
  };

  const signOutAndRedirect = useCallback(async () => {
    if (isSigningOutRef.current) return;

    isSigningOutRef.current = true;
    try {
      await signOut();
    } catch (err) {
      console.error('Error during sign out after auth failure:', err);
    } finally {
      navigate('/login', { replace: true });
      isSigningOutRef.current = false;
    }
  }, [navigate, signOut]);

  const handleError = useCallback(async (error: unknown) => {
    if (isInvalidRefreshTokenError(error)) {
      console.error('Invalid refresh token detected, signing out...');
      await signOutAndRedirect();
      return;
    }

    if (isRecoverableAuthError(error)) {
      try {
        const { error: refreshError } = await supabase.auth.refreshSession();

        if (!refreshError) {
          return;
        }

        if (isInvalidRefreshTokenError(refreshError)) {
          console.error('Refresh failed due to invalid refresh token, signing out...');
          await signOutAndRedirect();
          return;
        }

        console.error('Auth refresh failed after recoverable auth error:', refreshError);
      } catch (refreshException) {
        console.error('Unexpected error while trying to refresh session:', refreshException);
      }
      return;
    }

    console.error('Error:', error);
  }, [signOutAndRedirect]);

  useEffect(() => {
    const handleAuthError = (event: Event) => {
      const customEvent = event as CustomEvent<unknown>;
      if (customEvent.detail) {
        void handleError(customEvent.detail);
      }
    };

    window.addEventListener('authError', handleAuthError);

    return () => {
      window.removeEventListener('authError', handleAuthError);
    };
  }, [handleError]);

  return (
    <div className="relative h-screen bg-gradient-to-br bg-bg-primary flex flex-col sm:flex-row">
      {/* Sidebar */}
      <Sidebar />
      {/* Main Content */}
      <motion.div
        className="flex-1 flex flex-col"
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <main className="py-6 px-4 sm:px-6 lg:px-8 h-screen flex-grow overflow-y-auto">
          <Outlet context={{ handleError }} />
        </main>
      </motion.div>
    </div>
  );
};

export default Layout;