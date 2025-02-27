import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { LogOut, BookOpen, Users, LayoutDashboard, Menu } from 'lucide-react';
import Logo from './ui/Logo';
import Button from './ui/button';
import useDarkMode from './services/ThemeController';
import { FaCalculator } from 'react-icons/fa';

const Layout: React.FC = () => {
  const { isAdmin, signOut } = useAuthStore();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [] = useDarkMode();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const handleError = async (error: any) => {
    if (error?.message?.includes("Invalid Refresh Token")) {
      console.error('Invalid refresh token detected, signing out...');
      await signOut();
      navigate('/login'); // Redirect to login instead of home
    } else {
      console.error('Error:', error);
    }
  };

  useEffect(() => {
    // Example of handling the error globally
    const handleAuthError = (event: any) => {
      if (event.detail?.message?.includes("Invalid Refresh Token")) {
        handleError(event.detail);
      }
    };

    window.addEventListener('authError', handleAuthError);

    return () => {
      window.removeEventListener('authError', handleAuthError);
    };
  }, []);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <div className="min-h-screen bg-primaryBg flex flex-row">

      {/* Mobile Menu Button */}
      <button
        onClick={toggleSidebar}
        className="fixed top-4 left-4 z-50 bg-secondaryBg p-2 rounded-md shadow-sm sm:hidden"
      >
        <Menu className="h-6 w-6" />
      </button>

      {/* Sidebar */}
      <aside
        className={`w-64 bg-secondaryBg fixed top-0 left-0 h-full z-40 transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } sm:translate-x-0 sm:block`}
      >
        <div className="h-full flex flex-col justify-start overflow-y-auto py-4 px-3 bg-secondaryBg">
          <Link to="/" className="flex self-center items-center px-2 py-2">
            <Logo />
          </Link>
          <ul className="mt-4">
            <>
              {isAdmin ? (
                <>
                  <li>
                    <Link
                      to="/admin/dashboard"
                      className="flex items-center px-4 py-2 text-sm font-medium text-textPrimary hover:bg-primaryBg"
                    >
                      <LayoutDashboard className="h-4 w-4 mr-2" />
                      Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/admin/papers"
                      className="flex items-center px-4 py-2 text-sm font-medium text-textPrimary hover:bg-primaryBg"
                    >
                      <BookOpen className="h-4 w-4 mr-2" />
                      Past Papers
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/admin/users"
                      className="flex items-center px-4 py-2 text-sm font-medium text-textPrimary hover:bg-primaryBg"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Users
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/faculty-review"
                      className="flex items-center px-4 py-2 text-sm font-medium text-textPrimary hover:bg-primaryBg"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Faculty Review
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link
                      to="/dashboard"
                      className="flex items-center px-4 py-2 text-sm font-medium text-textPrimary hover:bg-primaryBg"
                    >
                      <LayoutDashboard className="h-4 w-4 mr-2" />
                      Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/papers"
                      className="flex items-center px-4 py-2 text-sm font-medium text-textPrimary hover:bg-primaryBg"
                    >
                      <BookOpen className="h-4 w-4 mr-2" />
                      Past Papers
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/faculty-review"
                      className="flex items-center px-4 py-2 text-sm font-medium text-textPrimary hover:bg-primaryBg"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Faculty Review
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/gpa-calculator"
                      className="flex items-center px-4 py-2 text-sm font-medium text-textPrimary hover:bg-primaryBg"
                    >
                      <FaCalculator className="h-4 w-4 mr-2" /> {/* Add this import at the top */}
                      GPA Calculator
                    </Link>
                  </li>
                </>
              )}
            </>
          </ul>
          <ul className="mt-auto self-baseline">
            <li>
              <Button
                onClick={handleSignOut}
                variant='outline'
                className="flex items-center px-4 py-2 text-sm font-medium text-textPrimary hover:bg-primaryBg"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </li>
          </ul>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative flex-1 flex flex-col sm:ml-64">
        <main className="relative py-6 px-4 sm:px-6 lg:px-8 flex-grow w-full">
          <Outlet context={{ handleError }} />
        </main>
      </div>
    </div>
  );
};

export default Layout;