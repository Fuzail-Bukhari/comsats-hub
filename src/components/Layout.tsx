import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { LogOut, BookOpen, Users, LayoutDashboard, Menu, X, ChevronRight, Mail, Settings, User } from 'lucide-react';
import { RiAdminLine } from "react-icons/ri";
import Logo from './ui/Logo';
import Button from './ui/button';
import { FaCalculator, FaLaptopCode } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import { FiUser } from 'react-icons/fi';

const Layout: React.FC = () => {
  const { isAdmin, signOut, profile } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activePath, setActivePath] = useState(location.pathname);

  useEffect(() => {
    setActivePath(location.pathname);
  }, [location.pathname]);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (err) {
      console.error('Error during handleSignOut:', err);
      navigate('/login');
    }
  };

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

    const handleBeforeUnload = () => {
      // Save current session state before page unload
      const currentSession = useAuthStore.getState().session;
      if (currentSession) {
        localStorage.setItem('session', JSON.stringify(currentSession));
      }
    };

    window.addEventListener('authError', handleAuthError);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('authError', handleAuthError);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  // Close sidebar when clicking outside on mobile
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (window.innerWidth >= 640) return;
      const sidebar = document.querySelector('.sidebar');
      const toggleButton = document.querySelector('.toggle-button');

      if (sidebar && !sidebar.contains(e.target as Node)) {
        if (toggleButton && !toggleButton.contains(e.target as Node)) {
          closeSidebar();
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br bg-bg-primary  flex flex-col sm:flex-row">
      {/* Mobile Menu Button - Only shows on small screens */}
      <motion.button
        onClick={toggleSidebar}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed top-4 right-4 z-50 bg-bg-secondary p-2 rounded-lg shadow-md sm:hidden toggle-button border border-bg-tertiary/30"
      >
        {isSidebarOpen ? (
          <X className="h-6 w-6 text-text-primary" />
        ) : (
          <Menu className="h-6 w-6 text-text-primary" />
        )}
      </motion.button>

      {/* Sidebar Backdrop - Only shows on mobile */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 sm:hidden backdrop-blur-sm"
            onClick={closeSidebar}
          />
        )}
      </AnimatePresence>

      {/* Sidebar - Fixed on large screens, animated on mobile */}
      <motion.aside
        initial={false}
        animate={{
          x: window.innerWidth >= 640 ? 0 : isSidebarOpen ? 0 : -320
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className={`sidebar w-72 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md fixed top-0 left-0 h-full z-40 shadow-xl`}
      >
        <div className="h-full flex flex-col justify-start overflow-y-auto py-6 px-4">
          {/* Logo and User Profile */}
          <div className="flex flex-col items-center mb-8 px-2">
            <Link to="/" onClick={closeSidebar} className="mb-6 w-full items-start">
              <Logo className="h-10" />
            </Link>
            {profile && (
              <div className="flex items-center w-full p-3 rounded-lg bg-bg-primary border border-bg-secondary">
                <div className="relative mr-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center border border-accent">
                    {profile?.avatar_url ? (
                      <img
                        src={profile?.avatar_url}
                        alt={profile?.full_name || "User"}
                        className="w-10 h-10 rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-lg"
                      />
                    ) : (
                      <FiUser className="text-indigo-600 dark:text-indigo-400 w-6 h-6" />
                    )}
                  </div>
                  {profile.is_verified && (
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-status-success-bg rounded-full border-2 border-bg-secondary flex items-center justify-center">
                      <svg className="w-2 h-2 text-status-success-text" fill="currentColor" viewBox="0 0 8 8">
                        <path d="M6.564.75l-3.59 3.612-1.538-1.55L0 4.26 2.974 7.25 8 2.193z" />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">{profile.full_name}</p>
                  <p className="text-xs text-text-secondary truncate">{profile.email}</p>
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1">
            <ul className="space-y-1">
              {isAdmin ? (
                <>
                  <NavItem
                    to="/admin/dashboard"
                    icon={<RiAdminLine />}
                    isActive={activePath.startsWith('/admin/dashboard')}
                    onClick={closeSidebar}
                  >
                    Admin Dashboard
                  </NavItem>
                  <NavItem
                    to="/dashboard"
                    icon={<LayoutDashboard />}
                    isActive={activePath.startsWith('/dashboard')}
                    onClick={closeSidebar}
                  >
                    Dashboard
                  </NavItem>
                  <NavItem
                    to="/admin/papers"
                    icon={<BookOpen />}
                    isActive={activePath.startsWith('/admin/papers')}
                    onClick={closeSidebar}
                  >
                    Past Papers
                  </NavItem>
                  <NavItem
                    to="/admin/users"
                    icon={<Users />}
                    isActive={activePath.startsWith('/admin/users')}
                    onClick={closeSidebar}
                  >
                    User Management
                  </NavItem>
                  <NavItem
                    to="/faculty-review"
                    icon={<Users />}
                    isActive={activePath.startsWith('/faculty-review')}
                    onClick={closeSidebar}
                  >
                    Faculty Reviews
                  </NavItem>
                </>
              ) : (
                <>
                  <NavItem
                    to="/dashboard"
                    icon={<LayoutDashboard />}
                    isActive={activePath === '/dashboard'}
                    onClick={closeSidebar}
                  >
                    Dashboard
                  </NavItem>
                  <NavItem
                    to="/inbox"
                    icon={<Mail />}
                    isActive={activePath.startsWith('/inbox')}
                    onClick={closeSidebar}
                  >
                    Inbox
                  </NavItem>
                  <NavItem
                    to="/profile"
                    icon={<User />}
                    isActive={activePath.startsWith('/profile')}
                    onClick={closeSidebar}
                  >
                    Profile
                  </NavItem>
                  <NavItem
                    to="/papers"
                    icon={<BookOpen />}
                    isActive={activePath.startsWith('/papers')}
                    onClick={closeSidebar}
                  >
                    Past Papers
                  </NavItem>
                  <NavItem
                    to="/faculty-review"
                    icon={<Users />}
                    isActive={activePath.startsWith('/faculty-review')}
                    onClick={closeSidebar}
                  >
                    Faculty Reviews
                  </NavItem>
                  <NavItem
                    to="/gpa-calculator"
                    icon={<FaCalculator />}
                    isActive={activePath.startsWith('/gpa-calculator')}
                    onClick={closeSidebar}
                  >
                    GPA Calculator
                  </NavItem>
                  <NavItem
                    to="/programming-notes"
                    icon={<FaLaptopCode />}
                    isActive={activePath.startsWith('/programming-notes')}
                    onClick={closeSidebar}
                  >
                    Programming Notes
                  </NavItem>
                  <NavItem
                    to="/settings"
                    icon={<Settings />}
                    isActive={activePath.startsWith('/settings')}
                    onClick={closeSidebar}
                  >
                    Settings
                  </NavItem>
                </>
              )}
            </ul>
          </nav>

          {/* Sign Out Button */}
          <div className="mt-auto pt-4 border-t border-bg-tertiary">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Button
                onClick={handleSignOut}
                variant='outline'
                className="w-full flex items-center justify-center text-text-primary hover:bg-bg-primary hover:text-accent border-bg-tertiary"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </motion.div>
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col sm:ml-72">
        <main className="py-6 px-4 sm:px-6 lg:px-8 flex-grow">
          <Outlet context={{ handleError }} />
        </main>

        {/* Footer */}
        <footer className="py-4 px-6 border-t border-bg-tertiary text-center text-sm text-text-secondary">
          <p>© {new Date().getFullYear()} ComsatsHub. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
};

const NavItem: React.FC<{
  to: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ to, icon, isActive, onClick, children }) => {
  return (
    <li>
      <Link
        to={to}
        onClick={onClick}
        className={`flex items-center justify-between px-4 py-3 text-sm font-medium rounded-lg transition-all ${isActive
          ? 'bg-accent-transparent text-accent border-l-4 border-accent'
          : 'text-text-primary hover:bg-bg-primary/50'
          }`}
      >
        <div className="flex items-center">
          {React.cloneElement(icon as React.ReactElement, {
            className: `h-5 w-5 mr-3 ${isActive ? 'text-accent' : 'text-text-secondary'}`
          })}
          {children}
        </div>
        {isActive && <ChevronRight className="h-4 w-4 text-accent" />}
      </Link>
    </li>
  );
};

export default Layout;