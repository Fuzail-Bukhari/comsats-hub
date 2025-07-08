import { useEffect, useState } from "react";
import { To, useNavigate } from "react-router-dom";
import Button from "../components/ui/button";
import { motion, useAnimation } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { FiBookOpen, FiStar, FiUsers, FiFileText, FiUpload, FiLogOut, FiChevronRight } from "react-icons/fi";
import { FaLinkedin, FaGithub, FaDiscord } from "react-icons/fa";
import { LayoutDashboardIcon } from "lucide-react";
import Loader from "../components/ui/loader";
import { useAuthStore } from '../stores/authStore';
import getCurrentUser from "../components/services/getCurrentUser";
import Logo from "../components/ui/Logo";

const LandingPage = () => {
  const navigate = useNavigate();
  const controls = useAnimation();
  const [_, inView] = useInView();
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
    setLoading(true);
    setTimeout(() => {
      navigate(path);
    }, 1000);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (err) {
      console.error('Error during handleSignOut:', err);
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

  const reviews = [
    {
      id: 1,
      initials: 'SA',
      name: 'Salman Ahmad',
      semester: 'Computer Science - Semester 6',
      rating: 5,
      comment: "ComsatsHub completely transformed my study approach. The past papers and notes helped me improve my grades significantly!"
    },
    {
      id: 2,
      initials: 'AR',
      name: 'Ayesha Riaz',
      semester: 'Electrical Engineering - Semester 4',
      rating: 4,
      comment: "The faculty reviews saved me from choosing the wrong professors. This platform is a lifesaver for COMSATS students!"
    },
    {
      id: 3,
      initials: 'MK',
      name: 'Muhammad Kamran',
      semester: 'Software Engineering - Semester 8',
      rating: 5,
      comment: "I contributed my notes and got so much in return. The community here is amazing and very supportive."
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950 text-gray-900 dark:text-gray-100 overflow-x-hidden">
      {loading && <Loader />}

      {/* Floating Particles Background */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-indigo-200/30 dark:bg-indigo-800/20"
            initial={{
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
              scale: Math.random() * 0.5 + 0.5
            }}
            animate={{
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
              scale: Math.random() * 0.5 + 0.5
            }}
            transition={{
              duration: Math.random() * 20 + 20,
              repeat: Infinity,
              repeatType: "reverse"
            }}
            style={{
              width: `${Math.random() * 100 + 50}px`,
              height: `${Math.random() * 100 + 50}px`,
            }}
          />
        ))}
      </div>

      {/* Responsive Navbar */}
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="sticky top-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md z-30 shadow-sm border-b border-gray-200 dark:border-gray-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 md:py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img
              src={darkMode ? '/images/DarkLogo.png' : '/images/circleLogo.png'}
              alt="Logo"
              className="w-12 h-12 rounded-full"
            />
            <span className="font-bold text-xl bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
              ComsatsHub
            </span>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            <label htmlFor="theme" className="cursor-pointer shrink-0 flex items-center gap-2">
              <span className="hidden sm:inline text-sm text-gray-600 dark:text-gray-400">
                {darkMode ? "Dark" : "Light"}
              </span>
              <input
                id="theme"
                type="checkbox"
                checked={darkMode}
                onChange={() => setDarkMode(!darkMode)}
                className="sr-only"
              />
              <div className="w-10 h-6 bg-gray-300 dark:bg-gray-700 rounded-full p-1 transition-colors">
                <div className={`w-4 h-4 bg-white rounded-full transition-transform ${darkMode ? "translate-x-4" : ""}`} />
              </div>
            </label>
            {!session ? (
              <>
                <Button
                  variant="ghost"
                  className="hidden sm:inline-flex text-sm md:text-base px-2 md:px-4 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                  onClick={() => handleButtonClick("/login")}
                >
                  Sign In
                </Button>
                <Button
                  variant="primary"
                  className="text-sm md:text-base px-3 md:px-6 py-1 md:py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                  onClick={() => handleButtonClick("/register")}
                >
                  Join Free
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="primary"
                  className="text-sm hidden sm:block md:text-base px-3 md:px-6 py-1 md:py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                  onClick={() => handleButtonClick("/dashboard")}
                >
                  Dashboard
                </Button>
                <Button
                  variant="ghost"
                  className="text-sm md:text-base sm:hidden px-2 md:px-4 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30"
                  onClick={() => handleButtonClick("/dashboard")}
                >
                  <LayoutDashboardIcon className="text-indigo-600 dark:text-indigo-400" />
                </Button>
                <Button
                  variant="outline"
                  className="text-sm md:text-base px-3 hidden sm:block md:px-6 py-1 md:py-2 border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                  onClick={() => handleSignOut()}
                >
                  Sign Out
                </Button>
                <Button
                  variant="ghost"
                  className="text-sm md:text-base sm:hidden px-2 md:px-4 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                  onClick={() => handleSignOut()}
                >
                  <FiLogOut className="w-5 h-5" />
                </Button>
              </>
            )}
          </div>
        </div>
      </motion.nav>

      {/* Prototype Banner */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-gradient-to-r from-amber-400 via-orange-400 to-red-400 dark:from-amber-500 dark:via-orange-500 dark:to-red-500 text-white py-3 px-4 text-center relative overflow-hidden"
      >
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent transform -skew-x-12"></div>
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto">
          <motion.div
            className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4"
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.4, type: "spring", stiffness: 100 }}
          >
            <div className="flex items-center gap-2">
              <motion.div
                className="w-3 h-3 bg-white rounded-full"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <span className="font-bold text-sm sm:text-base">🚧 PROTOTYPE VERSION</span>
              <motion.div
                className="w-3 h-3 bg-white rounded-full"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity, delay: 1 }}
              />
            </div>
            <span className="text-xs sm:text-sm font-medium opacity-90">
              This website is currently in development. Features and content are being actively improved.
            </span>
          </motion.div>
        </div>
      </motion.div>

      {/* Responsive Hero Section */}
      <section className="relative pt-20 md:pt-32 pb-16 md:pb-28 px-4 sm:px-6 z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-10 md:gap-16">
          <motion.div
            className="md:w-1/2 text-center md:text-left"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <motion.h1
              className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <span className="block">Your Ultimate</span>
              <span className="block mt-2 bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                COMSATS Resource Hub
              </span>
            </motion.h1>

            <motion.p
              className="text-lg md:text-xl text-gray-700 dark:text-gray-300 max-w-2xl mb-4 mx-auto md:mx-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              Share your academic insights and get access to valuable resources for a successful journey at COMSATS.
            </motion.p>

            <motion.div
              className="mb-8 md:mb-10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-full text-amber-800 dark:text-amber-200 text-sm">
                <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></span>
                <span className="font-medium">Currently in Beta</span>
                <span className="text-amber-600 dark:text-amber-300">•</span>
                <span>More features coming soon!</span>
              </div>
            </motion.div>

            <motion.div
              className="flex flex-col sm:flex-row justify-center md:justify-start gap-3 sm:gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              {!session ? (
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto text-sm md:text-base px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 hover:shadow-lg transition-all group"
                  onClick={() => handleButtonClick("/register")}
                >
                  <span className="flex items-center">
                    Start Learning Free
                    <FiChevronRight className="ml-2 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto text-sm md:text-base px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 hover:shadow-lg transition-all group"
                  onClick={() => handleButtonClick("/dashboard")}
                >
                  <span className="flex items-center">
                    Go to Dashboard
                    <FiChevronRight className="ml-2 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Button>
              )}
              <Button
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto text-sm md:text-base px-8 py-4 border border-indigo-600 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
                onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
              >
                Explore Features
              </Button>
            </motion.div>
          </motion.div>

          <motion.div
            className="md:w-1/2 mt-10 md:mt-0"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.8 }}
          >
            <div className="relative">
              <div className="absolute -top-6 -right-6 w-full h-full rounded-2xl bg-indigo-200 dark:bg-indigo-900/30 z-0"></div>
              <div className="relative z-10 bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-700">
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-3 h-3 rounded-full bg-red-400"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                    <div className="w-3 h-3 rounded-full bg-green-400"></div>
                    <div className="flex-1 text-center text-sm font-medium text-gray-500">Dashboard Preview</div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/40 dark:to-indigo-900/40 rounded-lg p-4">
                      <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">1,250+</div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">Resources</div>
                    </div>
                    <div className="bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/40 dark:to-pink-900/40 rounded-lg p-4">
                      <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">98%</div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">Satisfaction</div>
                    </div>
                    <div className="bg-gradient-to-br from-green-100 to-teal-100 dark:from-green-900/40 dark:to-teal-900/40 rounded-lg p-4">
                      <div className="text-2xl font-bold text-green-600 dark:text-green-400">24/7</div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">Access</div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 dark:from-indigo-500/20 dark:to-purple-500/20 rounded-lg p-4 mb-4">
                    <div className="text-sm font-medium mb-2">Top Resources This Week</div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <div className="bg-indigo-500/10 w-8 h-8 rounded-lg flex items-center justify-center">
                          <FiBookOpen className="text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm">Data Structures Notes</div>
                          <div className="text-xs text-gray-500">CS-201</div>
                        </div>
                        <div className="text-xs bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-300 px-2 py-1 rounded">
                          128 downloads
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="bg-purple-500/10 w-8 h-8 rounded-lg flex items-center justify-center">
                          <FiFileText className="text-purple-600 dark:text-purple-400" />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm">Calculus Past Papers</div>
                          <div className="text-xs text-gray-500">MTH-101</div>
                        </div>
                        <div className="text-xs bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 px-2 py-1 rounded">
                          94 downloads
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 relative z-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ scale: 0.8, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="p-6 text-center bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-100 dark:border-gray-700"
              >
                <div className="text-4xl font-bold text-indigo-600 dark:text-indigo-400">
                  {stat.number}
                </div>
                <div className="text-gray-600 dark:text-gray-400 mt-2">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Responsive Features Section */}
      <section id="features" className="py-16 md:py-24 relative z-10 bg-gradient-to-b from-white to-indigo-50/50 dark:from-gray-900 dark:to-gray-950/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="inline-block px-4 py-1 mb-4 text-sm font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30 rounded-full">
              Why Choose Us
            </div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Everything You Need for Academic Success
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Comprehensive tools and resources designed specifically for COMSATS students
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm hover:shadow-md transition-all border border-gray-100 dark:border-gray-800 group"
              >
                <div className="w-12 h-12 flex items-center justify-center rounded-xl text-white mb-4 bg-gradient-to-r from-indigo-500 to-purple-500 group-hover:from-indigo-600 group-hover:to-purple-600 transition-all">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{feature.title}</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive CTA */}
      <section className="py-20 relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <motion.div
            className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl p-12 shadow-xl relative overflow-hidden"
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-indigo-700/30"></div>
            <div className="absolute -bottom-20 -left-20 w-64 h-64 rounded-full bg-purple-700/30"></div>

            <div className="relative z-10 text-center">
              {!session ? (
                <>
                  <h2 className="text-3xl font-bold text-white mb-6">Ready to Boost Your Academic Journey?</h2>
                  <p className="text-indigo-100 mb-8 text-lg max-w-xl mx-auto">
                    Join thousands of COMSATS students who are already finding success with our resources.
                  </p>
                  <div className="flex justify-center gap-4">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="bg-white text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700"
                      onClick={() => handleButtonClick("/register")}
                    >
                      Get Started Free
                    </Button>
                    <Button
                      variant="outline"
                      size="lg"
                      className="bg-transparent border-white text-white hover:bg-white/10"
                      onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
                    >
                      Learn More
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-3xl font-bold text-white mb-6">
                    Welcome Back, {currentUser ? currentUser?.full_name! : "User"}!
                  </h2>
                  <p className="text-indigo-100 mb-8 text-lg">
                    Continue your academic journey with the best resources at your fingertips.
                  </p>
                  <div className="flex justify-center gap-4">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="bg-white text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700"
                      onClick={() => handleButtonClick("/dashboard")}
                    >
                      Go to Dashboard
                    </Button>
                    <Button
                      variant="outline"
                      size="lg"
                      className="bg-transparent border-white text-white hover:bg-white/10"
                      onClick={() => handleButtonClick("/faculty-review")}
                    >
                      Review Faculty
                    </Button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 md:py-24 relative z-10 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-block px-4 py-1 mb-4 text-sm font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30 rounded-full">
              Student Stories
            </div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              What Our Students Say
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Hear from COMSATS students who have transformed their academic journey
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {reviews.map((review, index) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow border border-gray-100 dark:border-gray-700"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold">
                    <img src="/default-avatar.png" alt={review.initials} />
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">{review.name}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">{review.semester}</div>
                  </div>
                </div>

                <div className="flex mb-3">
                  {[...Array(5)].map((_, i) => (
                    <FiStar
                      key={i}
                      className={`${i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300 dark:text-gray-600'}`}
                    />
                  ))}
                </div>

                <p className="text-gray-700 dark:text-gray-300 italic">
                  "{review.comment}"
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-t border-gray-200 dark:border-gray-800 pt-16 pb-12">
        {/* Gradient overlay */}
        <div className="absolute top-0 left-0 right-0 h-12 bg-gradient-to-b from-indigo-600/20 dark:from-indigo-900/30 to-transparent"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand column */}
          <div>
            <div className="mb-4 inline-flex items-center gap-2">
              <img
                src={darkMode ? '/images/DarkLogo.png' : '/images/circleLogo.png'}
                alt="Logo"
                className="w-12 h-12 rounded-full"
              />
              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                Comsats<span className="text-indigo-600 dark:text-indigo-400 rounded-md p-1 text-xl">hub</span>
              </span>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
              Empowering COMSATS students with the best academic resources since 2025
            </p>
            <div className="flex gap-4">
              <a
                href="https://discord.gg/XtBaByyd"
                className="p-2 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-indigo-600 text-gray-700 dark:text-gray-300 hover:text-white transition-colors"
                aria-label="Discord"
              >
                <FaDiscord className="w-5 h-5" />
              </a>
              <a
                href="https://linkedin.com/in/salman-ahmad-398274290"
                className="p-2 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-indigo-600 text-gray-700 dark:text-gray-300 hover:text-white transition-colors"
                aria-label="LinkedIn"
              >
                <FaLinkedin className="w-5 h-5" />
              </a>
              <a
                href="https://github.com/SalmanAhmad-code"
                className="p-2 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-indigo-600 text-gray-700 dark:text-gray-300 hover:text-white transition-colors"
                aria-label="GitHub"
              >
                <FaGithub className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Resources column */}
          <div>
            <h4 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Resources</h4>
            <ul className="space-y-3">
              <li>
                <a href="#" className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Notes Library
                </a>
              </li>
              <li>
                <a href="#" className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Past Papers
                </a>
              </li>
              <li>
                <a href="#" className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Faculty Reviews
                </a>
              </li>
              <li>
                <a href="#" className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Study Guides
                </a>
              </li>
            </ul>
          </div>

          {/* Legal column */}
          <div>
            <h4 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Legal</h4>
            <ul className="space-y-3">
              <li>
                <a href="#" className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="#" className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Terms of Service
                </a>
              </li>
              <li>
                <a href="#" className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Community Guidelines
                </a>
              </li>
              <li>
                <a href="#" className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Copyright Notice
                </a>
              </li>
            </ul>
          </div>

          {/* Contact column */}
          <div>
            <h4 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Contact</h4>
            <ul className="space-y-3">
              <li className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                support@comsatshub.com
              </li>
              <li className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                COMSATS University Islamabad
              </li>
              <li className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                Park Rd, Islamabad
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-12 pt-8 border-t border-gray-300 dark:border-gray-800">
          <div className="text-center space-y-3">
            {/* Prototype Notice */}
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-800 dark:text-amber-200 text-sm">
              <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
              <span className="font-medium">🚧 Prototype Version</span>
              <span className="text-amber-600 dark:text-amber-300">•</span>
              <span>This platform is actively being developed and improved</span>
            </div>
            
            <div className="text-sm text-gray-500 dark:text-gray-400">
              © {new Date().getFullYear()} ComsatsHub. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;