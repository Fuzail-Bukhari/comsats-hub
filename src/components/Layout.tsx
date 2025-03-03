import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { LogOut, BookOpen, Users, LayoutDashboard, Menu, X } from 'lucide-react';
import Logo from './ui/Logo';
import Button from './ui/button';
import useDarkMode from './services/ThemeController';
import { FaCalculator, FaLaptopCode } from 'react-icons/fa';

const Layout: React.FC = () => {
  const { isAdmin, signOut } = useAuthStore();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [darkmode] = useDarkMode();

  const handleSignOut = async () => {
    try {
      await signOut();
      // console.log('handleSignOut function completed');
      navigate('/login');
    } catch (err) {
      console.error('Error during handleSignOut:', err);
      // Force navigate even if signOut fails
      navigate('/login');
    }
  };

  const handleError = async (error: any) => {
    if (error?.message?.includes("Invalid Refresh Token")) {
      console.error('Invalid refresh token detected, signing out...');
      await handleSignOut();
    } else {
      console.error('Error:', error);
    }
  };

  useEffect(() => {
    const handleAuthError = (event: any) => {
      if (event.detail?.message?.includes("Invalid Refresh Token")) {
        handleError(event.detail);
      }
    };

    window.addEventListener('authError', handleAuthError);
    return () => window.removeEventListener('authError', handleAuthError);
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
    <div className="min-h-screen bg-primaryBg flex flex-col sm:flex-row">
      {/* Mobile Menu Button */}
      <button
        onClick={toggleSidebar}
        className="fixed top-4 right-4 z-50 bg-secondaryBg p-2 rounded-md shadow-sm sm:hidden toggle-button"
      >
        {isSidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {/* Sidebar Backdrop */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 sm:hidden" onClick={closeSidebar} />
      )}

      {/* Sidebar */}
      <aside
        className={`sidebar w-64 bg-secondaryBg fixed top-0 left-0 h-full z-40 transition-transform duration-300
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} sm:translate-x-0`}
      >
        <div className="h-full flex flex-col justify-start overflow-y-auto py-4 px-3">
          <div className="flex items-center justify-between px-2 mb-6">
            <Link to="/" onClick={closeSidebar}>
              <Logo />
            </Link>
          </div>

          <nav>
            <ul className="space-y-2">
              {isAdmin ? (
                <>
                  <NavItem to="/admin/dashboard" icon={<LayoutDashboard />} onClick={closeSidebar}>
                    Dashboard
                  </NavItem>
                  <NavItem to="/admin/papers" icon={<BookOpen />} onClick={closeSidebar}>
                    Past Papers
                  </NavItem>
                  <NavItem to="/admin/users" icon={<Users />} onClick={closeSidebar}>
                    Users
                  </NavItem>
                  <NavItem to="/faculty-review" icon={<Users />} onClick={closeSidebar}>
                    Faculty Review
                  </NavItem>
                </>
              ) : (
                <>
                  <NavItem to="/dashboard" icon={<LayoutDashboard />} onClick={closeSidebar}>
                    Dashboard
                  </NavItem>
                  <NavItem to="/faculty-review" icon={<Users />} onClick={closeSidebar}>
                    Faculty Review
                  </NavItem>
                  <NavItem to="/gpa-calculator" icon={<FaCalculator />} onClick={closeSidebar}>
                    GPA Calculator
                  </NavItem>
                  <NavItem to="/programming-notes" icon={<FaLaptopCode />} onClick={closeSidebar}>
                    Programming Notes
                  </NavItem>
                </>
              )}
            </ul>
          </nav>

          <div className="mt-auto pt-4 border-t border-primaryBg">
            <Button
              onClick={handleSignOut}
              variant='outline'
              className="w-full flex items-center justify-center text-textPrimary hover:bg-primaryBg"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col sm:ml-64">
        <main className="py-6 px-4 sm:px-6 lg:px-8 flex-grow">
          <Outlet context={{ handleError }} />
        </main>
      </div>
    </div>
  );
};

const NavItem: React.FC<{
  to: string;
  icon: React.ReactNode;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ to, icon, onClick, children }) => (
  <li>
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center px-4 py-3 text-sm font-medium text-textPrimary hover:bg-primaryBg rounded-lg transition-colors"
    >
      {React.cloneElement(icon as React.ReactElement, { className: 'h-5 w-5 mr-3' })}
      {children}
    </Link>
  </li>
);

export default Layout;