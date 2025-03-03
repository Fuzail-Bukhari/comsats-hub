import { useEffect, useState } from "react";
import { To, useNavigate } from "react-router-dom";
import Button from "../components/ui/button";
import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { FiBookOpen, FiStar, FiUsers, FiFileText, FiUpload, FiLogOut, FiSun, FiMoon } from "react-icons/fi";
import { FaLinkedin, FaGithub, FaDiscord } from "react-icons/fa";
import { LayoutDashboardIcon } from "lucide-react";
import Loader from "../components/ui/loader";
import { useAuthStore } from '../stores/authStore';
import getCurrentUser from "../components/services/getCurrentUser";
import Logo from "../components/ui/Logo";

const LandingPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { session, signOut } = useAuthStore();
  const [darkMode, setDarkMode] = useState(localStorage.getItem("theme") === "dark");
  const { currentUser } = getCurrentUser();

  // Handle theme toggle
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  // Navigation handler with loading state
  const handleButtonClick = (path: To) => {
    setLoading(true);
    setTimeout(() => navigate(path), 1000);
  };

  // Sign out handler
  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (err) {
      console.error('Error during handleSignOut:', err);
      navigate('/login');
    }
  };

  // Animation hook for scroll-triggered effects
  const [ref, inView] = useInView({ threshold: 0.2 });
  const fadeIn = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
  };

  // Data for features and stats
  const features = [
    { title: "Resource Library", desc: "Notes, papers, and more at your fingertips.", icon: <FiBookOpen className="w-10 h-10 text-accentColor" /> },
    { title: "Community Driven", desc: "Collaborate with COMSATS students.", icon: <FiUsers className="w-10 h-10 text-accentColor" /> },
    { title: "Faculty Reviews", desc: "Real insights from peers.", icon: <FiStar className="w-10 h-10 text-accentColor" /> },
    { title: "Past Papers", desc: "Ace exams with archives.", icon: <FiFileText className="w-10 h-10 text-accentColor" /> },
    { title: "Easy Uploads", desc: "Share resources effortlessly.", icon: <FiUpload className="w-10 h-10 text-accentColor" /> },
  ];

  const stats = [
    { number: "1K+", label: "Active Learners", icon: <FiUsers className="w-8 h-8 text-accentColor" /> },
    { number: "10K+", label: "Resources Shared", icon: <FiBookOpen className="w-8 h-8 text-accentColor" /> },
    { number: "98%", label: "Satisfaction Rate", icon: <FiStar className="w-8 h-8 text-accentColor" /> },
  ];

  return (
    <div className="min-h-screen bg-primaryBg text-textPrimary overflow-x-hidden">
      {loading && <Loader />}

      {/* Navbar */}
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
        className="fixed top-0 w-full bg-secondaryBg/90 backdrop-blur-lg z-50 shadow-md"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <Logo />
          <div className="flex items-center gap-4">
            <label className="cursor-pointer flex items-center gap-2">
              <input
                type="checkbox"
                checked={darkMode}
                onChange={() => setDarkMode(!darkMode)}
                className="sr-only"
              />
              <div className="w-12 h-6 bg-tertiaryBg rounded-full p-1 flex items-center transition-all">
                <div className={`w-4 h-4 bg-accentColor rounded-full transformtransition-transform ${darkMode ? "translate-x-6" : ""}`}>
                  {darkMode ? <FiMoon className="w-4 h-4 text-textTertiary" /> : <FiSun className="w-4 h-4 text-textTertiary" />}
                </div>
              </div>
            </label>
            {!session ? (
              <>
                <Button variant="ghost" className="hidden sm:block" onClick={() => handleButtonClick("/login")}>
                  Sign In
                </Button>
                <Button variant="primary" className="hover:scale-105 transition-transform" onClick={() => handleButtonClick("/register")}>
                  Join Free
                </Button>
              </>
            ) : (
              <>
                <Button variant="primary" className="hidden sm:block hover:scale-105 transition-transform" onClick={() => handleButtonClick("/dashboard")}>
                  Dashboard
                </Button>
                <Button variant="ghost" className="sm:hidden" onClick={() => handleButtonClick("/dashboard")}>
                  <LayoutDashboardIcon className="w-6 h-6 text-accentColor" />
                </Button>
                <Button variant="outline" className="hidden sm:block" onClick={handleSignOut}>
                  Sign Out
                </Button>
                <Button variant="ghost" className="sm:hidden" onClick={handleSignOut}>
                  <FiLogOut className="w-6 h-6 text-accentColor" />
                </Button>
              </>
            )}
          </div>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section className="relative pt-24 pb-32 bg-gradient-to-br from-primaryBg via-secondaryBg to-tertiaryBg overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-textPrimary mb-6"
          >
            Unlock Your COMSATS Potential
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="text-xl sm:text-2xl text-textSecondary max-w-2xl mx-auto mb-10"
          >
            Discover resources, share knowledge, and thrive with ComsatsHub.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
          >
            {!session ? (
              <Button
                variant="primary"
                size="lg"
                className="hover:scale-110 transition-transform shadow-lg"
                onClick={() => handleButtonClick("/register")}
              >
                Get Started Now
              </Button>
            ) : (
              <Button
                variant="primary"
                size="lg"
                className="hover:scale-110 transition-transform shadow-lg"
                onClick={() => handleButtonClick("/dashboard")}
              >
                Explore Dashboard
              </Button>
            )}
          </motion.div>
        </div>
        {/* Wave Divider */}
        <svg className="absolute bottom-0 w-full h-24 text-primaryBg" viewBox="0 0 1440 100" preserveAspectRatio="none">
          <path fill="currentColor" d="M0,0 C280,80 720,100 1440,20 V100 H0 Z" />
        </svg>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-tertiaryBg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.h2
            initial={fadeIn.hidden}
            animate={inView ? fadeIn.visible : fadeIn.hidden}
            className="text-4xl font-bold text-textPrimary text-center mb-12"
          >
            Our Impact
          </motion.h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.2, duration: 0.5 }}
                className="flex flex-col items-center p-6 bg-secondaryBg rounded-full shadow-lg"
              >
                {stat.icon}
                <div className="text-5xl font-bold text-textPrimary mt-4">{stat.number}</div>
                <div className="text-lg text-textSecondary mt-2">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section ref={ref} className="py-20 bg-primaryBg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h2
            initial={fadeIn.hidden}
            animate={inView ? fadeIn.visible : fadeIn.hidden}
            className="text-4xl font-bold text-textPrimary mb-12"
          >
            Why ComsatsHub?
          </motion.h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                whileHover={{ scale: 1.05, boxShadow: "0 10px 20px rgba(0,0,0,0.1)" }}
                className="p-6 bg-secondaryBg rounded-xl shadow-md hover:shadow-xl transition-all"
              >
                <div className="mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold text-textPrimary mb-2">{feature.title}</h3>
                <p className="text-textSecondary">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive CTA */}
      <section className="py-20 bg-primaryBg">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center p-8 bg-secondaryBg rounded-2xl shadow-xl border-4 border-gradient-to-r from-accentColor to-accentColorHover"
        >
          {!session ? (
            <>
              <h2 className="text-3xl font-bold text-textPrimary mb-4">Ready to Elevate Your Studies?</h2>
              <p className="text-lg text-textSecondary mb-6">Join thousands of students and access top-tier resources today!</p>
              <Button
                variant="primary"
                size="lg"
                className="hover:scale-110 transition-transform"
                onClick={() => handleButtonClick("/register")}
              >
                Start for Free
              </Button>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold text-textPrimary mb-4">Welcome Back, {currentUser?.full_name || "User"}!</h2>
              <p className="text-lg text-textSecondary mb-6">Share your insights and help the community grow.</p>
              <Button
                variant="primary"
                size="lg"
                className="hover:scale-110 transition-transform"
                onClick={() => handleButtonClick("/faculty-review")}
              >
                Share Your Experience
              </Button>
            </>
          )}
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="bg-secondaryBg py-12 text-textPrimary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <Logo />
            <p className="text-sm text-textSecondary mt-4">Empowering COMSATS students since 2025.</p>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-textPrimary mb-4">Resources</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-accentColor transition-colors">Docs</a></li>
              <li><a href="#" className="hover:text-accentColor transition-colors">Blog</a></li>
              <li><a href="#" className="hover:text-accentColor transition-colors">Support</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-textPrimary mb-4">Legal</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-accentColor transition-colors">Privacy</a></li>
              <li><a href="#" className="hover:text-accentColor transition-colors">Terms</a></li>
              <li><a href="#" className="hover:text-accentColor transition-colors">Security</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-textPrimary mb-4">Connect</h4>
            <div className="flex gap-4">
              <a href="https://discord.gg/XtBaByyd" className="p-2 rounded-full bg-primaryBg hover:bg-accentColor transition-all">
                <FaDiscord className="w-6 h-6" />
              </a>
              <a href="linkedin.com/in/salman-ahmad-398274290" className="p-2 rounded-full bg-primaryBg hover:bg-accentColor transition-all">
                <FaLinkedin className="w-6 h-6" />
              </a>
              <a href="https://github.com/SalmanAhmad-code" className="p-2 rounded-full bg-primaryBg hover:bg-accentColor transition-all">
                <FaGithub className="w-6 h-6" />
              </a>
            </div>
          </div>
        </div>
        <div className="mt-8 text-center text-sm text-textSecondary">
          © 2025 ComsatsHub. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;