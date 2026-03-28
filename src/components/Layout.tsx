import React, { useEffect} from 'react';
import { Outlet } from 'react-router-dom';
import { motion} from 'framer-motion';
import { handleSignOut } from '../hooks/handleSignOut';
import Sidebar from './Sidebar';

const Layout: React.FC = () => {
  const handleError = async (error: any) => {
    if (error?.message?.includes("Invalid Refresh Token") ||
      error?.message?.includes("JWT expired") ||
      error?.message?.includes("refresh_token_not_found") ||
      error?.code === 'PGRST301') {
      console.error('Session expired or invalid token detected, signing out...');
      await handleSignOut();
    } else {
      console.error('Error:', error);
    }
  };

  useEffect(() => {
    const handleAuthError = (event: any) => {
      if (event.detail?.message?.includes("Invalid Refresh Token") ||
        event.detail?.message?.includes("JWT expired") ||
        event.detail?.message?.includes("refresh_token_not_found") ||
        event.detail?.code === 'PGRST301') {
        handleError(event.detail);
      }
    };

    window.addEventListener('authError', handleAuthError);

    return () => {
      window.removeEventListener('authError', handleAuthError);
    };
  }, []);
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