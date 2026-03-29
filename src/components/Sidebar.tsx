import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';
import { LogOut, BookOpen, Users, LayoutDashboard, Menu, X, ChevronRight, Settings, User, ChevronLeft, GraduationCap, Calendar, Bell, ChevronDown } from 'lucide-react';
import { RiAdminLine } from "react-icons/ri";
import Logo from './ui/Logo';
import Button from './ui/button';
import { FaCalculator, FaLaptopCode } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import { FiUser } from 'react-icons/fi';

export default function Sidebar() {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();
    const [isAdmin, setIsAdmin] = useState(false);
    const [profile, setProfile] = useState<any>(null);
    const location = useLocation();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [activePath, setActivePath] = useState(location.pathname);
    const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
        main: true,
        academic: false,
        resources: false,
        settings: false,
        administration: true,
    });

    // Check if mobile and handle window resize
    useEffect(() => {
        const checkMobile = () => {
            const mobile = window.innerWidth < 640;
            setIsMobile(mobile);
            if (mobile) {
                setIsCollapsed(false); // Don't use collapsed mode on mobile
            }
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    useEffect(() => {
        const fetchUserProfile = async () => {
            if (!user?.id) return;
            try {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('is_admin, full_name, avatar_url, email')
                    .eq('id', user.id)
                    .maybeSingle();

                if (error) {
                    console.error('Error fetching user profile:', error);
                    return;
                }

                if (!data) {
                    // Ensure profile exists using RPC (server-side) to avoid duplicate inserts
                    console.log('Profile not found, ensuring profile exists for user:', user.id);
                    const { error: ensureError } = await supabase.rpc('ensure_profile_exists', { user_id: user.id });
                    if (ensureError) {
                        console.error('Error ensuring profile exists:', ensureError);
                        // Even if RPC fails, avoid client-side insert to prevent 409
                        return;
                    }

                    // Refetch after ensuring
                    const { data: ensured } = await supabase
                        .from('profiles')
                        .select('is_admin, full_name, avatar_url, email')
                        .eq('id', user.id)
                        .maybeSingle();

                    if (ensured) {
                        setIsAdmin(ensured.is_admin);
                        setProfile(ensured);
                    }
                } else {
                    setIsAdmin(data.is_admin);
                    setProfile(data);
                }
            } catch (err) {
                console.error('Error in fetchUserProfile:', err);
            }
        };

        if (user?.id) {
            fetchUserProfile();
        }
    }, [user?.id]);

    useEffect(() => {
        setActivePath(location.pathname);
    }, [location.pathname]);

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
    const closeSidebar = () => setIsSidebarOpen(false);
    const toggleCollapse = useCallback(() => {
        if (!isMobile) {
            setIsCollapsed(!isCollapsed);
        }
    }, [isCollapsed, isMobile]);

    const toggleSection = useCallback((sectionName: string) => {
        setExpandedSections(prev => ({
            ...prev,
            [sectionName]: !prev[sectionName]
        }));
    }, []);

    const handleSignOut = useCallback(async () => {
        try {
            await signOut();
        } catch (err) {
            console.error('Error during handleSignOut:', err);
        } finally {
            navigate('/login', { replace: true });
        }
    }, [navigate, signOut]);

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

    // Calculate sidebar width
    const sidebarWidth = isMobile ? 280 : isCollapsed ? 80 : 280;

    return (
        <div>
            {/* Mobile Menu Button - Only shows on small screens */}
            <motion.button
                onClick={toggleSidebar}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="fixed top-4 right-4 z-50 bg-bg-secondary p-2 rounded-lg shadow-md sm:hidden toggle-button border border-bg-tertiary"
            >
                {isSidebarOpen ? (
                    <X className="h-6 w-6 text-text-primary" />
                ) : (
                    <Menu className="h-6 w-6 text-text-primary" />
                )}
            </motion.button>

            {/* Sidebar Backdrop - Only shows on mobile */}
            <AnimatePresence>
                {isSidebarOpen && isMobile && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
                        onClick={closeSidebar}
                    />
                )}
            </AnimatePresence>


            {/* Sidebar */}
            <motion.aside
                initial={false}
                animate={{
                    x: isMobile ? (isSidebarOpen ? 0 : -sidebarWidth) : 0,
                    width: sidebarWidth
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="sidebar bg-white/80 dark:bg-gray-900/80 backdrop-blur-md fixed top-0 left-0 h-full z-40 shadow-xl sm:relative"
            >
                <div className="h-screen flex flex-col justify-start py-6 px-4 overflow-y-auto overflow-x-hidden">
                    {/* Logo and User Profile */}
                    <div className="flex flex-col items-center mb-8 px-2">
                        <div className={`relative flex items-center w-full mb-6 ${isCollapsed ? 'flex-col' : 'flex-row'} ${isCollapsed && !isMobile ? 'justify-center' : 'justify-between gap-7'}`}>
                            <Link to="/" onClick={closeSidebar} className={`${isCollapsed && !isMobile ? 'w-auto' : 'w-full'} flex justify-center min-w-0`}>
                                {isCollapsed && !isMobile ? (
                                    <Logo iconOnly />
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <Logo className="h-10 w-10 aspect-square" />
                                    </div>
                                )}
                            </Link>
                            {/* Desktop Collapse Button - Only shows on large screens */}
                            {!isMobile && (
                                <motion.button
                                    onClick={toggleCollapse}
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className={`bg-bg-primary p-2 ${isCollapsed ? 'mt-2' : ''} rounded-lg shadow-md border border-bg-secondary`}
                                >
                                    {isCollapsed ? (
                                        <ChevronRight className="h-5 w-5 text-text-primary" />
                                    ) : (
                                        <ChevronLeft className="h-5 w-5 text-text-primary" />
                                    )}
                                </motion.button>
                            )}
                        </div>

                        {/* Profile Section */}
                        <AnimatePresence>
                            {profile && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="w-full"
                                >
                                    {isCollapsed && !isMobile ? (
                                        // Collapsed view - Avatar only
                                        <div className="flex justify-center">
                                            <div className="relative group">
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

                                                {/* Tooltip */}
                                                <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 bg-gray-900 text-white px-2 py-1 rounded text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                                    {profile.full_name}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        // Expanded view - Full profile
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
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1">
                        <ul className="space-y-1">
                            {isAdmin ? (
                                <>
                                    {/* Admin Section */}
                                    <SectionGroup
                                        title="Administration"
                                        isExpanded={expandedSections.administration}
                                        onToggle={() => toggleSection('administration')}
                                        isCollapsed={isCollapsed}
                                        isMobile={isMobile}
                                    >
                                        <ul className="space-y-1">
                                            <NavItem
                                                to="/admin/dashboard"
                                                icon={<RiAdminLine />}
                                                label="Admin Dashboard"
                                                isActive={activePath.startsWith('/admin/dashboard')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            <NavItem
                                                to="/admin/settings"
                                                icon={<Settings />}
                                                label="System Settings"
                                                isActive={activePath.startsWith('/admin/settings')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            <NavItem
                                                to="/admin/users"
                                                icon={<Users />}
                                                label="User Management"
                                                isActive={activePath.startsWith('/admin/users')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            <NavItem
                                                to="/admin/faculties"
                                                icon={<GraduationCap />}
                                                label="Faculty Management"
                                                isActive={activePath.startsWith('/admin/faculties')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            <NavItem
                                                to="/admin/papers"
                                                icon={<BookOpen />}
                                                label="Past Papers"
                                                isActive={activePath.startsWith('/admin/papers')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                        </ul>
                                    </SectionGroup>

                                    {/* General Section for Admin */}
                                    <SectionGroup
                                        title="General"
                                        isExpanded={expandedSections.main}
                                        onToggle={() => toggleSection('main')}
                                        isCollapsed={isCollapsed}
                                        isMobile={isMobile}
                                    >
                                        <ul className="space-y-1">
                                            <NavItem
                                                to="/dashboard"
                                                icon={<LayoutDashboard />}
                                                label="Dashboard"
                                                isActive={activePath.startsWith('/dashboard')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            <NavItem
                                                to="/faculty-review"
                                                icon={<Users />}
                                                label="Faculty Reviews"
                                                isActive={activePath.startsWith('/faculty-review')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            <NavItem
                                                to="/gpa-calculator"
                                                icon={<FaCalculator />}
                                                label="GPA Calculator"
                                                isActive={activePath.startsWith('/gpa-calculator')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            <NavItem
                                                to="/programming-notes"
                                                icon={<FaLaptopCode />}
                                                label="Programming Notes"
                                                isActive={activePath.startsWith('/programming-notes')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            {/* Team Management - Coming Soon */}
                                            <NavItem
                                                to="/team-management"
                                                icon={<Users />}
                                                label="Team Management"
                                                isActive={activePath.startsWith('/team-management')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                                isComingSoon={true}
                                            />
                                        </ul>
                                    </SectionGroup>
                                </>
                            ) : (
                                <>
                                    {/* Main Section for Users */}
                                    <SectionGroup
                                        title="Main"
                                        isExpanded={expandedSections.main}
                                        onToggle={() => toggleSection('main')}
                                        isCollapsed={isCollapsed}
                                        isMobile={isMobile}
                                    >
                                        <ul className="space-y-1">
                                            <NavItem
                                                to="/dashboard"
                                                icon={<LayoutDashboard />}
                                                label="Dashboard"
                                                isActive={activePath === '/dashboard'}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            <NavItem
                                                to="/profile"
                                                icon={<User />}
                                                label="Profile"
                                                isActive={activePath.startsWith('/profile')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            <NavItem
                                                to="/notifications"
                                                icon={<Bell />}
                                                label="Notifications"
                                                isActive={activePath.startsWith('/notifications')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                        </ul>
                                    </SectionGroup>

                                    {/* Academic Section for Users */}
                                    <SectionGroup
                                        title="Academic"
                                        isExpanded={expandedSections.academic}
                                        onToggle={() => toggleSection('academic')}
                                        isCollapsed={isCollapsed}
                                        isMobile={isMobile}
                                    >
                                        <ul className="space-y-1">
                                            <NavItem
                                                to="/faculty-review"
                                                icon={<Users />}
                                                label="Faculty Reviews"
                                                isActive={activePath.startsWith('/faculty-review')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            <NavItem
                                                to="/gpa-calculator"
                                                icon={<FaCalculator />}
                                                label="GPA Calculator"
                                                isActive={activePath.startsWith('/gpa-calculator')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            <NavItem
                                                to="/timetable-builder"
                                                icon={<Calendar />}
                                                label="Timetable Builder"
                                                isActive={activePath.startsWith('/timetable-builder')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                            {/* Team Management - Coming Soon */}
                                            <NavItem
                                                to="/team-management"
                                                icon={<Users />}
                                                label="Team Management"
                                                isActive={activePath.startsWith('/team-management')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                                isComingSoon={true}
                                            />
                                        </ul>
                                    </SectionGroup>

                                    {/* Resources Section for Users */}
                                    <SectionGroup
                                        title="Resources"
                                        isExpanded={expandedSections.resources}
                                        onToggle={() => toggleSection('resources')}
                                        isCollapsed={isCollapsed}
                                        isMobile={isMobile}
                                    >
                                        <ul className="space-y-1">
                                            <NavItem
                                                to="/programming-notes"
                                                icon={<FaLaptopCode />}
                                                label="Programming Notes"
                                                isActive={activePath.startsWith('/programming-notes')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                        </ul>
                                    </SectionGroup>

                                    {/* Settings Section for Users */}
                                    <SectionGroup
                                        title="Settings"
                                        isExpanded={expandedSections.settings}
                                        onToggle={() => toggleSection('settings')}
                                        isCollapsed={isCollapsed}
                                        isMobile={isMobile}
                                    >
                                        <ul className="space-y-1">
                                            <NavItem
                                                to="/settings"
                                                icon={<Settings />}
                                                label="Settings"
                                                isActive={activePath.startsWith('/settings')}
                                                isCollapsed={isCollapsed && !isMobile}
                                                onClick={closeSidebar}
                                            />
                                        </ul>
                                    </SectionGroup>
                                </>
                            )}
                        </ul>
                    </nav>

                    {/* Sign Out Button */}
                    <div className="mt-auto pt-4 border-t border-bg-tertiary">
                        {isCollapsed && !isMobile ? (
                            <motion.button
                                onClick={handleSignOut}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="w-full p-3 rounded-lg bg-bg-primary border border-bg-tertiary hover:bg-bg-secondary transition-colors group relative"
                                title="Sign Out"
                            >
                                <LogOut className="h-5 w-5 text-text-primary mx-auto" />
                                {/* Tooltip */}
                                <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 bg-gray-900 text-white px-2 py-1 rounded text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                    Sign Out
                                </div>
                            </motion.button>
                        ) : (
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
                        )}
                    </div>
                </div>
            </motion.aside>
        </div>
    )
}

const SectionGroup: React.FC<{
    title: string;
    isExpanded: boolean;
    onToggle: () => void;
    isCollapsed: boolean;
    isMobile: boolean;
    children: React.ReactNode;
}> = ({ title, isExpanded, onToggle, isCollapsed, isMobile, children }) => {
    if (isCollapsed && !isMobile) {
        return <div className="mb-3">{children}</div>;
    }

    return (
        <div className="mb-4">
            <motion.button
                onClick={onToggle}
                className="w-full px-3 mb-2 flex items-center justify-between py-1.5 group"
                whileHover={{ x: 2 }}
                whileTap={{ x: 0 }}
            >
                <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider group-hover:text-text-primary transition-colors">
                    {title}
                </h3>
                <motion.div
                    animate={{ rotate: isExpanded ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center justify-center"
                >
                    <ChevronDown className="h-4 w-4 text-text-secondary group-hover:text-text-primary transition-colors" />
                </motion.div>
            </motion.button>

            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        {children}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const NavItem: React.FC<{
    to: string;
    icon: React.ReactNode;
    label: string;
    isActive: boolean;
    isCollapsed: boolean;
    onClick: () => void;
    isComingSoon?: boolean;
}> = ({ to, icon, label, isActive, isCollapsed, onClick, isComingSoon = false }) => {
    return (
        <li>
            <Link
                to={to}
                onClick={onClick}
                className={`group relative flex items-center text-sm font-medium rounded-lg transition-all ${isCollapsed
                    ? 'justify-center p-3'
                    : 'justify-between px-4 py-3 overflow-hidden'
                    } ${isActive
                        ? isCollapsed
                            ? 'bg-accent-transparent text-accent'
                            : 'bg-accent-transparent text-accent border-l-4 border-accent'
                        : 'text-text-primary hover:bg-bg-primary/50'
                    }`}
                title={isCollapsed ? label : undefined}
            >
                <div className="flex items-center min-w-0">
                    {React.cloneElement(icon as React.ReactElement, {
                        className: `h-5 w-5 shrink-0 ${isCollapsed ? '' : 'mr-3'} ${isActive ? 'text-accent' : 'text-text-secondary'}`
                    })}
                    <span className={`flex items-center gap-2 overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0' : 'w-44 opacity-100'}`}>
                        <span className="truncate">{label}</span>
                        {isComingSoon && (
                            <span className="px-2 py-0.5 bg-status-warning-bg/20 text-status-warning-text rounded-full text-xs font-medium">
                                Soon
                            </span>
                        )}
                    </span>
                </div>

                {!isCollapsed && isActive && <ChevronRight className="h-4 w-4 text-accent shrink-0" />}

                {isCollapsed && isComingSoon && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-status-warning-text rounded-full border-2 border-bg-secondary"></div>
                )}

                {isCollapsed && (
                    <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 bg-gray-900 text-white px-2 py-1 rounded text-sm whitespace-nowrap opacity-0 invisible group-hover:visible group-hover:opacity-100 transition-all pointer-events-none z-50">
                        {label} {isComingSoon && '(Coming Soon)'}
                    </div>
                )}
            </Link>
        </li>
    );
};