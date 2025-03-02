import { useEffect, useState } from "react";
import { To, useNavigate } from "react-router-dom";
import Button from "../components/ui/button";
import { motion, useAnimation } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { FiBookOpen, FiStar, FiUsers, FiFileText, FiUpload, FiLogOut } from "react-icons/fi";
import { FaLinkedin, FaGithub, FaDiscord } from "react-icons/fa";
import { LayoutDashboardIcon } from "lucide-react";
import Loader from "../components/ui/loader";
import { useAuthStore } from '../stores/authStore';
import getCurrentUser from "../components/services/getCurrentUser";
import Logo from "../components/ui/Logo";

const LandingPage = () => {
  const navigate = useNavigate();
  const controls = useAnimation();
  const [, inView] = useInView();
  const [loading, setLoading] = useState(false);
  const { session, signOut } = useAuthStore();
  const [darkMode, setDarkMode] = useState(localStorage.getItem("theme") === "dark");
  const { currentUser } = getCurrentUser();

  useEffect(() => {
    if (inView) {
      controls.start("visible");
    }
  }, [controls, inView]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  const handleButtonClick = (path: To) => {
    setLoading(true); // Show loader
    setTimeout(() => {
      navigate(path); // Navigate after delay
    }, 1000); // 1-second delay
  };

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

  const features = [
    { title: "Extensive Resource Library", desc: "Access notes, past papers, and assignments with ease.", icon: <FiBookOpen className="w-8 h-8" /> },
    { title: "Community Driven", desc: "Learn and share with fellow COMSATS students.", icon: <FiUsers className="w-8 h-8" /> },
    { title: "Faculty Reviews", desc: "Get real insights from student experiences.", icon: <FiStar className="w-8 h-8" /> },
    { title: "Past Papers Archive", desc: "Find previous exam papers to prepare smarter.", icon: <FiFileText className="w-8 h-8" /> },
    { title: "Easy Contribution", desc: "Upload and share resources with just a few clicks.", icon: <FiUpload className="w-8 h-8" /> },
  ];

  const stats = [
    { number: "1K+", label: "Active Learners" },
    { number: "10K+", label: "Resources Shared" },
    { number: "98%", label: "Satisfaction Rate" },
  ];

  return (
    <div className="min-h-screen bg-primaryBg text-textPrimary">
      {loading && <Loader />}
      {/* Responsive Navbar */}
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="sticky top-0 bg-secondaryBg/80 text-textPrimary backdrop-blur-md z-30 shadow-sm"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 md:py-4 flex justify-between items-center">
          <Logo />
          <div className="flex items-center gap-2 md:gap-4">
            <label htmlFor="theme" className="cursor-pointer shrink-0">
              <input
                id="theme"
                type="checkbox"
                checked={darkMode}
                onChange={() => setDarkMode(!darkMode)}
                className="sr-only"
              />
              <div className="w-10 h-6 bg-tertiaryBg rounded-full p-1 transition-colors">
                <div className={`w-4 h-4 bg-white rounded-full transition-transform ${darkMode ? "translate-x-4" : ""}`} />
              </div>
            </label>
            {!session ? (
              <>
                <Button
                  variant="ghost"
                  className="hidden sm:inline-flex text-sm md:text-base px-2 md:px-4"
                  onClick={() => handleButtonClick("/login")}
                >
                  Sign In
                </Button>
                <Button
                  variant="primary"
                  className="text-sm md:text-base px-3 md:px-6 py-1 md:py-2"
                  onClick={() => handleButtonClick("/register")}
                >
                  Join Free
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="primary"
                  className="text-sm hidden sm:block md:text-base px-3 md:px-6 py-1 md:py-2"
                  onClick={() => handleButtonClick("/dashboard")}
                >
                  Dashboard
                </Button>
                <Button
                  variant="ghost"
                  className="text-sm md:text-base sm:hidden px-2 md:px-4"
                  onClick={() => handleButtonClick("/dashboard")}
                >
                  <LayoutDashboardIcon className="text-accentColor" />
                </Button>
                <Button
                  variant="outline"
                  className="text-sm md:text-base px-3 hidden sm:block md:px-6 py-1 md:py-2"
                  onClick={() => handleSignOut()}
                >
                  Sign Out
                </Button>
                <Button
                  variant="ghost"
                  className="text-sm md:text-base sm:hidden px-2 md:px-4"
                  onClick={() => handleSignOut()}
                >
                  <FiLogOut className="w-6 h-6" />
                </Button>
              </>
            )}
          </div>
        </div>
      </motion.nav>

      {/* Responsive Hero Section */}
      <section className="relative pt-24 md:pt-32 pb-16 md:pb-40 px-4 sm:px-6 bg-gradient-to-b from-secondaryBg to-primaryBg">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-textPrimary mb-6 md:mb-8 px-2">
              Your Ultimate COMSATS Student Resource Hub
            </h1>
            <p className="text-lg md:text-xl text-textSecondary max-w-3xl mx-auto mb-8 md:mb-12 px-4">
              From notes to faculty reviews, share your academic insights and get access to valuable resources for a successful journey.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
              {!session ? (
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto hover:scale-105 transition-transform text-sm md:text-base"
                  onClick={() => handleButtonClick("/register")}
                >
                  Start Learning Free
                  <span className="ml-2 group-hover:translate-x-1 transition-transform">→</span>
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto hover:scale-105 transition-transform text-sm md:text-base"
                  onClick={() => handleButtonClick("/dashboard")}
                >
                  Go to Dashboard
                  <span className="ml-2 group-hover:translate-x-1 transition-transform">→</span>
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-primaryBg">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ scale: 0.8 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                className="p-6 text-center bg-secondaryBg rounded-lg shadow-md"
              >
                <div className="text-4xl font-bold text-textPrimary">
                  {stat.number}
                </div>
                <div className="text-textSecondary mt-2">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Responsive Features Section */}
      <section className="py-16 md:py-20 bg-primaryBg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-textPrimary mb-8 md:mb-12">Why Choose Comsats<span className="text-textSecondary rounded-md p-1 text-xl">hub</span>?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 md:gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="p-4 md:p-6 bg-secondaryBg rounded-xl shadow-md hover:shadow-lg transition-all"
              >
                <div className="w-12 h-12 flex items-center justify-center rounded-lg text-textPrimary mb-4 mx-auto">
                  {feature.icon}
                </div>
                <h3 className="text-lg md:text-xl font-semibold text-textPrimary mb-2">{feature.title}</h3>
                <p className="text-sm md:text-base text-textSecondary">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive CTA */}
      <section className="py-20 bg-primaryBg">
        <div className="max-w-4xl mx-auto text-center rounded-3xl p-12 shadow-xl">
          {!session ? (
            <>
              <h2 className="text-3xl font-bold text-textPrimary mb-6">Explore Notes, Past Papers & More – Get Started!</h2>
              <p className="text-textPrimary mb-8">Find the Study Material You Need – Join Now!</p>
              <div className="flex justify-center gap-4">
                <Button
                  variant="secondary"
                  size="lg"
                  className="hover:scale-105 transition-transform"
                  onClick={() => handleButtonClick("/register")}
                >
                  Get Started Free
                </Button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-bold text-textPrimary mb-6">Welcome Back, {currentUser ? currentUser?.full_name! : "User"}!</h2>
              <p className="text-lg text-textSecondary mb-8">Review Your Faculty & Help Others</p>
              <div className="flex justify-center gap-4">
                <Button
                  variant="secondary"
                  size="lg"
                  className="hover:scale-105 transition-transform"
                  onClick={() => handleButtonClick(`/faculty-review`)}
                >
                  Review Now!
                </Button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-secondaryBg text-textPrimary py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <h3 className="mb-4 inline-block">
              <Logo />
            </h3>
            <p className="text-sm text-textSecondary">Empowering learners since 2025</p>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-textPrimary mb-4">Resources</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-accentColor transition-colors">Documentation</a></li>
              <li><a href="#" className="hover:text-accentColor transition-colors">Blog</a></li>
              <li><a href="#" className="hover:text-accentColor transition-colors">Webinars</a></li>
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
              <a href="https://discord.gg/XtBaByyd" className="p-2 rounded-full bg-primaryBg hover:transition-colors">
                <FaDiscord className="w-5 h-5 text-textPrimary hover:text-white" />
              </a>
              <a href="linkedin.com/in/salman-ahmad-398274290" className="p-2 rounded-full bg-primaryBg hover:transition-colors">
                <FaLinkedin className="w-5 h-5 text-textPrimary hover:text-white" />
              </a>
              <a href="https://github.com/SalmanAhmad-code" className="p-2 rounded-full bg-primaryBg hover:transition-colors">
                <FaGithub className="w-5 h-5 text-textPrimary hover:text-white" />
              </a>
            </div>
          </div>
        </div>
        <div className="mt-12 pt-8 border-t border-gray-800 text-center text-sm text-textSecondary">
          © 2025 ComsatsHub. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;