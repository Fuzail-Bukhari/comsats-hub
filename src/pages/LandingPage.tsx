import { useEffect, useState } from "react";
import { Link, To, useNavigate, useSearchParams } from "react-router-dom";
import Button from "../components/ui/button";
import { motion, useAnimation } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { FiBookOpen, FiStar, FiUsers, FiFileText, FiUpload, FiLogOut, FiChevronRight, FiZap, FiCalendar, FiBook } from "react-icons/fi";
import { FaLinkedin, FaGithub, FaDiscord } from "react-icons/fa";
import { LayoutDashboardIcon } from "lucide-react";
import Loader from "../components/ui/loader";
import { useAuth } from '../components/AuthContext';
import getCurrentUser from "../components/services/getCurrentUser";
import Logo from "../components/ui/Logo";

const LandingPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const controls = useAnimation();
  const [_, inView] = useInView();
  const [loading, setLoading] = useState(false);
  const { user, signOut } = useAuth();
  const { currentUser } = getCurrentUser();

  // Check for email verification parameters and redirect
  useEffect(() => {
    const errorParam = searchParams.get('error');
    const token = searchParams.get('token');
    const type = searchParams.get('type');

    if (errorParam || (token && type)) {
      // Redirect to the proper email verification handler
      navigate('/verify-email' + window.location.search + window.location.hash, { replace: true });
    }
  }, [searchParams, navigate]);

  useEffect(() => {
    if (inView) {
      controls.start("visible");
    }
  }, [controls, inView]);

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
    {
      id: "resources",
      title: "Extensive Resource Library",
      description: "Access notes, past papers, and assignments with ease.",
      Icon: FiBook,
    },
    {
      id: "community",
      title: "Community Driven",
      description: "Learn and share with fellow COMSATS students.",
      Icon: FiUsers,
    },
    {
      id: "reviews",
      title: "Faculty Reviews",
      description: "Get real insights from student experiences.",
      Icon: FiStar,
    },
    {
      id: "timetable",
      title: "Timetable Builder",
      description: "Create custom timetables for irregular students.",
      Icon: FiCalendar,
    },
    {
      id: "pastpapers",
      title: "Past Papers Archive",
      description: "Find previous exam papers to prepare smarter.",
      Icon: FiFileText,
    },
    {
      id: "upload",
      title: "Easy Contribution",
      description: "Upload and share resources with just a few clicks.",
      Icon: FiUpload,
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15, delayChildren: 0.2 },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 25, scale: 0.95 },
    show: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.5, ease: "easeOut" },
    },
  };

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
      avatar: '/avatars/avatar6.PNG',
      semester: 'Computer Science - Semester 6',
      rating: 5,
      comment: "ComsatsHub completely transformed my study approach. The past papers and notes helped me improve my grades significantly!"
    },
    {
      id: 2,
      initials: 'AR',
      name: 'Ayesha Riaz',
      avatar: '/avatars/avatar2.PNG',
      semester: 'Electrical Engineering - Semester 4',
      rating: 4,
      comment: "The faculty reviews saved me from choosing the wrong professors. This platform is a lifesaver for COMSATS students!"
    },
    {
      id: 3,
      initials: 'MK',
      name: 'Muhammad Kamran',
      avatar: '/avatars/avatar3.PNG',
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
            <Logo iconOnly={true} />
            <span className="font-bold text-xl bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
              ComsatsHub
            </span>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            {!user ? (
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

      {/* Hero Section with Glow Effect */}
      <section className="relative pt-20 md:pt-32 pb-16 md:pb-28 px-4 sm:px-6 z-10">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          <motion.div
            className="lg:w-1/2 text-center lg:text-left"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <motion.div
              className="inline-flex items-center gap-2 px-4 py-2 mb-6 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-purple-500 text-sm font-medium"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <FiZap className="w-4 h-4" />
              <span>TRENDING NOW</span>
            </motion.div>

            <motion.h1
              className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <span className="block">Level Up Your</span>
              <span className="block mt-2 bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-purple-500">
                Academic Game
              </span>
            </motion.h1>

            <motion.p
              className="text-lg md:text-xl text-gray-700 dark:text-gray-300 max-w-2xl mb-6 mx-auto lg:mx-0 leading-relaxed"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              The ultimate study hub with AI smarts, dope resources, and lit community vibes to help you slay your courses.
            </motion.p>

            <motion.div
              className="flex flex-col sm:flex-row justify-center lg:justify-start gap-3 sm:gap-4 mb-10"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              {!user ? (
                <Button
                  variant="primary"
                  size="lg"
                  className="group relative overflow-hidden shadow-lg hover:shadow-cyan-500/20"
                  onClick={() => handleButtonClick("/register")}
                >
                  <span className="relative z-10 flex items-center">
                    Get Started For Free
                    <FiChevronRight className="ml-2 group-hover:translate-x-1 transition-transform" />
                  </span>
                  <span className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 group-hover:from-indigo-600 group-hover:to-purple-600 transition-all"></span>
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  className="group relative overflow-hidden shadow-lg hover:shadow-indigo-500/20"
                  onClick={() => handleButtonClick("/dashboard")}
                >
                  <span className="relative z-10 flex items-center">
                    Go to Dashboard
                    <FiChevronRight className="ml-2 group-hover:translate-x-1 transition-transform" />
                  </span>
                  <span className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 group-hover:from-indigo-700 group-hover:to-purple-700 transition-all"></span>
                </Button>
              )}
              <Button
                variant="secondary"
                size="lg"
                className="border border-indigo-500 text-purple-500 hover:bg-indigo-500/5 hover:shadow-lg"
                onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
              >
                See Features
              </Button>
            </motion.div>

            <motion.div
              className="flex flex-wrap justify-center lg:justify-start gap-4 text-sm text-gray-600 dark:text-gray-400"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {['/avatars/avatar1.PNG', '/avatars/avatar2.PNG', '/avatars/avatar3.PNG'].map((img, i) => (
                    <img
                      key={i}
                      src={img}
                      alt="Student"
                      className="w-6 h-6 rounded-full border-2 border-white dark:border-gray-800"
                    />
                  ))}
                </div>
                <span>1.5K+ Students Active</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <FiStar className="w-3 h-3 text-green-500 dark:text-green-400" />
                </div>
                <span>4.9/5 Rating</span>
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            className="lg:w-1/2 mt-10 lg:mt-0 relative"
            initial={{ opacity: 0, scale: 0.9, x: 20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ delay: 0.5, duration: 0.8 }}
          >
            <div className="relative">
              {/* Floating card effect */}
              <motion.div
                className="absolute -top-6 -right-6 w-full h-full rounded-3xl bg-indigo-500/10 z-0"
                animate={{
                  y: [0, -10, 0],
                  rotate: [0, 2, -2, 0]
                }}
                transition={{
                  duration: 8,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />

              {/* Main dashboard card */}
              <div className="relative z-10 bg-white dark:bg-gray-800 rounded-3xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-700">
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-3 h-3 rounded-full bg-red-400"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                    <div className="w-3 h-3 rounded-full bg-green-400"></div>
                    <div className="flex-1 text-center text-sm font-medium text-gray-500">AI Dashboard</div>
                    <div className="w-3 h-3"></div>
                  </div>

                  {/* AI Recommendation Section */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Your Weekly Study Plan</h3>
                      <span className="text-xs text-cyan-500 flex justify-center items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></span>
                        AI Updated
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-gradient-to-br from-cyan-100 to-blue-100 dark:from-cyan-900/30 dark:to-blue-900/30 rounded-lg p-3">
                        <div className="text-lg font-bold text-cyan-600 dark:text-cyan-400">CS-201</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Data Structures</div>
                      </div>
                      <div className="bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-lg p-3">
                        <div className="text-lg font-bold text-purple-600 dark:text-purple-400">MTH-101</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Calculus</div>
                      </div>
                      <div className="bg-gradient-to-br from-pink-100 to-rose-100 dark:from-pink-900/30 dark:to-rose-900/30 rounded-lg p-3">
                        <div className="text-lg font-bold text-pink-600 dark:text-pink-400">EE-201</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Circuits</div>
                      </div>
                    </div>
                  </div>

                  {/* AI Study Plan */}
                  <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Progress Tracker</h3>
                    <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 dark:from-indigo-500/20 dark:to-purple-500/20 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm font-medium">Midterm Preparation</div>
                        <div className="text-xs bg-indigo-500/10 text-white px-2 py-1 rounded">3 days left</div>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mb-2">
                        <div
                          className="bg-gradient-to-r from-indigo-500 to-purple-500 h-1.5 rounded-full"
                          style={{ width: '65%' }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
                        <span>Completed: 65%</span>
                        <span>Estimated: 4h 30m</span>
                      </div>
                    </div>
                  </div>

                  {/* Top Resources */}
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Top Resources For You</h3>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg transition-colors">
                        <div className="bg-cyan-500/10 w-8 h-8 rounded-lg flex items-center justify-center">
                          <FiBookOpen className="text-cyan-600 dark:text-cyan-400" />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm">Data Structures Notes</div>
                          <div className="text-xs text-gray-500">CS-201 • Prof. Ali</div>
                        </div>
                        <div className="text-xs bg-cyan-100 dark:bg-cyan-900/30 text-cyan-800 dark:text-cyan-300 px-2 py-1 rounded">
                          128 ★
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg transition-colors">
                        <div className="bg-blue-500/10 w-8 h-8 rounded-lg flex items-center justify-center">
                          <FiFileText className="text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm">Calculus Past Papers</div>
                          <div className="text-xs text-gray-500">MTH-101 • Prof. Khan</div>
                        </div>
                        <div className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 px-2 py-1 rounded">
                          94 ★
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating AI Assistant Bubble */}
            <motion.div
              className="absolute -bottom-6 -left-6 bg-white dark:bg-gray-800 p-3 rounded-full shadow-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center z-20"
              animate={{
                y: [0, -15, 0],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center text-white">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 8V4H8"></path>
                    <rect width="16" height="12" x="4" y="8" rx="2"></rect>
                    <path d="M2 14h2"></path>
                    <path d="M20 14h2"></path>
                    <path d="M15 13v2"></path>
                    <path d="M9 13v2"></path>
                  </svg>
                </div>
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-400 rounded-full border-2 border-white dark:border-gray-800 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                </div>
              </div>
            </motion.div>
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
      <section
        aria-labelledby="features-heading"
        className="relative overflow-hidden py-20"
      >
        <div className="relative mx-auto max-w-7xl px-6">
          {/* Header */}
          <header className="text-center max-w-2xl mx-auto">
            <span
              className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-medium
                  bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400
                  border border-indigo-200/40 dark:border-indigo-800/40
                  shadow-sm"
            >
              Why Choose Us
            </span>

            <h2
              id="features-heading"
              className="mt-6 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight
                  text-gray-900 dark:text-white leading-tight"
            >
              Everything You Need for <span className="bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">Academic Success</span>
            </h2>

            <p className="mt-4 text-lg text-gray-600 dark:text-gray-400">
              Comprehensive tools and resources designed specifically for COMSATS students
            </p>
          </header>

          {/* Features Grid */}
          <motion.div
            className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            variants={containerVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
          >
            {features.map((f) => (
              <motion.article
                key={f.id}
                variants={cardVariants}
                whileHover={{
                  scale: 1.04,
                  transition: { type: "spring", stiffness: 300, damping: 20 },
                }}
                className="group relative rounded-2xl border border-gray-100 dark:border-gray-800
                    bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm
                    p-6 shadow-md hover:shadow-xl
                    transition-colors duration-300"
              >
                <div className="flex flex-col items-center text-center">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-xl
                        bg-gradient-to-br from-indigo-500 to-purple-500
                        group-hover:from-indigo-600 group-hover:to-purple-600
                        text-white shadow-lg transition-all duration-300"
                  >
                    <f.Icon size={24} aria-hidden />
                  </div>

                  <h3
                    className="mt-5 text-lg font-semibold text-gray-900 dark:text-white"
                    id={`${f.id}-title`}
                  >
                    {f.title}
                  </h3>

                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    {f.description}
                  </p>

                  {/* Subtle CTA */}
                  <a
                    href="#"
                    className="mt-4 inline-flex items-center text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Learn more →
                  </a>
                </div>

                {/* Hover glow border effect */}
                <div className="absolute inset-0 rounded-2xl border-2 border-transparent group-hover:border-indigo-500/50 transition-all duration-300 pointer-events-none" />
              </motion.article>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Interactive CTA */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-12 sm:py-16 relative">
        <div className="rounded-[28px] sm:rounded-3xl p-5 sm:p-8 md:p-12 relative bg-gradient-to-br from-[#2d0b5a]/60 border border-white/10 backdrop-blur-lg shadow-xl overflow-hidden">

          {/* BACKGROUND GLOW */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.3)_0%,transparent_70%)] pointer-events-none"></div>

          {/* PARTICLES */}
          {[...Array(16)].map((_, i) => (
            <div
              key={i}
              className="particle hidden sm:block w-[4px] h-[4px] md:w-[6px] md:h-[6px]"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 10}s`,
                animationDuration: `${5 + Math.random() * 15}s`
              }}
            />
          ))}

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 items-center">

            {/* LEFT CONTENT */}
            <div className="text-center lg:text-left">
              <h2 className="text-[2rem] leading-tight sm:text-4xl md:text-5xl font-bold text-white mb-4 sm:mb-6">
                Unlock Your Full Potential
              </h2>

              <p className="text-white/80 text-base sm:text-lg mb-7 sm:mb-10 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Join thousands of students unlocking their full potential. Get access to AI smarts, extensive resources, and a lit community today!
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4">
                {!user ? (
                  <Button
                    variant="primary"
                    size="lg"
                    className="group relative overflow-hidden shadow-lg hover:shadow-cyan-500/20"
                    onClick={() => handleButtonClick("/register")}
                  >
                    <span className="relative z-10 flex items-center">
                      Get Started For Free
                      <FiChevronRight className="ml-2 group-hover:translate-x-1 transition-transform" />
                    </span>
                    <span className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 group-hover:from-indigo-600 group-hover:to-purple-600 transition-all"></span>
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="primary"
                      size="lg"
                      className="group relative overflow-hidden shadow-lg hover:shadow-indigo-500/20"
                      onClick={() => handleButtonClick("/dashboard")}
                    >
                      <span className="relative z-10 flex items-center">
                        Go to Dashboard
                        <FiChevronRight className="ml-2 group-hover:translate-x-1 transition-transform" />
                      </span>
                      <span className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 group-hover:from-indigo-700 group-hover:to-purple-700 transition-all"></span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="lg"
                      className="border border-indigo-500 text-white hover:bg-indigo-500/5 hover:shadow-lg"
                      onClick={() => handleButtonClick("/programming-notes")}
                    >
                      Browse Resources
                    </Button>
                  </>
                )}

              </div>
            </div>

            {/* RIGHT IMAGE */}
            <div className="relative flex justify-center lg:justify-end min-h-[190px] sm:min-h-[260px] lg:h-auto">

              <div
                className="relative sm:absolute sm:right-[-42px] md:right-[-96px] lg:right-[-140px] sm:top-1/2 sm:-translate-y-1/2 rotate-0 sm:rotate-[8deg] sm:hover:rotate-[5deg] float-img"
                id="parallax-image"
              >

                {/* GLASSMORPHISM GLOW */}
                <div className="absolute inset-0 bg-white/10 backdrop-blur-3xl rounded-3xl shadow-2xl opacity-60"></div>

                {/* IMAGE */}
                <img
                  src="./images/CTA-img.png"
                  alt="CTA Illustration"
                  className="relative z-10 w-[78vw] max-w-[280px] sm:w-[320px] sm:max-w-none md:w-[420px] lg:w-[520px] rounded-2xl sm:rounded-3xl shadow-2xl border border-white/10 object-cover"
                />

              </div>

            </div>

          </div>
        </div>

      </section>

      {/* Testimonials */}
      <section
        aria-labelledby="reviews-heading"
        className="relative z-10 py-20 overflow-hidden bg-white dark:bg-gray-900"
      >
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <header className="text-center mb-16 max-w-2xl mx-auto">
            <span
              className="inline-block px-4 py-1 mb-4 text-sm font-medium
              bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400
              border border-indigo-200/40 dark:border-indigo-800/40 rounded-full shadow-sm"
            >
              Student Stories
            </span>

            <h2
              id="reviews-heading"
              className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-4"
            >
              What Our Students Say
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-400">
              Hear from COMSATS students who have transformed their academic journey
            </p>
          </header>

          {/* Reviews Grid */}
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            variants={containerVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
          >
            {reviews.map((review, index) => (
              <motion.div
                key={review.id}
                variants={cardVariants}
                whileHover={{
                  scale: 1.03,
                  transition: { type: "spring", stiffness: 300, damping: 20 },
                }}
                className="group relative rounded-2xl border border-gray-100 dark:border-gray-800
              bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm
              p-6 shadow-md hover:shadow-xl transition-all duration-300"
              >
                {/* Reviewer Info */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-lg">
                    {review.avatar ? (
                      <img
                        src={review.avatar}
                        alt={review.initials}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      review.initials
                    )}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">
                      {review.name}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {review.semester}
                    </div>
                  </div>
                </div>

                {/* Rating */}
                <div className="flex mb-3">
                  {[...Array(5)].map((_, i) => (
                    <FiStar
                      key={i}
                      className={`h-5 w-5 ${i < review.rating
                        ? "text-yellow-400 fill-current"
                        : "text-gray-300 dark:text-gray-600"
                        }`}
                    />
                  ))}
                </div>

                {/* Comment */}
                <p className="text-gray-700 dark:text-gray-300 italic leading-relaxed">
                  "{review.comment}"
                </p>

                {/* Hover glow border */}
                <div className="absolute inset-0 rounded-2xl border-2 border-transparent group-hover:border-indigo-500/40 transition-all duration-300 pointer-events-none" />
              </motion.div>
            ))}
          </motion.div>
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
              <Logo iconOnly={true} />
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
                comsatshub@gmail.com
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