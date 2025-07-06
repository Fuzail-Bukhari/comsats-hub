import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FaSearch, FaUser, FaStar, FaArrowRight } from 'react-icons/fa';
import Button from '../components/ui/button';
import { fetchFaculties } from '../components/services/faculty';
import { Faculty } from '../interface/types';

const FacultyReview = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadFaculties();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target as Node) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const loadFaculties = async () => {
    try {
      const data = await fetchFaculties();
      setFaculties(data);
    } catch (error) {
      console.error('Error loading faculties:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredFaculties = faculties.filter((faculty: Faculty) =>
    faculty.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const topRatedFaculties = faculties
    .filter((faculty) => (faculty.faculty_ratings?.review_count ?? 0) > 0)
    .sort((a, b) => {
      const reviewCountDiff = (b.faculty_ratings?.review_count || 0) - (a.faculty_ratings?.review_count || 0);
      if (reviewCountDiff !== 0) {
        return reviewCountDiff;
      }
      return (b.faculty_ratings?.avg_rating || 0) - (a.faculty_ratings?.avg_rating || 0);
    })
    .slice(0, 6);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950"
    >
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 opacity-90"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32 text-center">
          <motion.h1 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-4xl md:text-5xl font-bold text-white mb-6"
          >
            Find and Review Your Faculty
          </motion.h1>
          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-indigo-100 max-w-3xl mx-auto mb-8"
          >
            Discover top-rated faculties, read reviews, and share your experiences to help others.
          </motion.p>

          {/* Search Bar */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="relative max-w-2xl mx-auto"
          >
            <div className="relative">
              <input
                type="text"
                placeholder="Search for a faculty..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setIsDropdownOpen(true);
                }}
                onClick={() => setIsDropdownOpen(true)}
                ref={searchRef}
                className="w-full px-5 py-4 pr-12 rounded-xl text-gray-900 dark:text-white bg-gray-100 dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-400 shadow-lg"
              />
              <FaSearch className="absolute right-5 top-1/2 transform -translate-y-1/2 text-gray-500" />
            </div>

            {/* Dropdown for Search Results */}
            <AnimatePresence>
              {isDropdownOpen && searchTerm && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  ref={dropdownRef}
                  className="absolute z-10 w-full mt-2 bg-white dark:bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-200 dark:border-gray-700"
                >
                  {filteredFaculties.length > 0 ? (
                    filteredFaculties.map((faculty: Faculty) => (
                      <motion.div
                        key={faculty.id}
                        className="p-4 cursor-pointer transition-colors hover:bg-gray-100 dark:hover:bg-gray-900"
                        onClick={() => {
                          navigate(`/faculty/${faculty.id}`);
                          setIsDropdownOpen(false);
                        }}
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex-shrink-0">
                            {faculty.image_url ? (
                              <img
                                src={faculty.image_url}
                                alt={faculty.name}
                                className="w-12 h-12 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                                <FaUser className="text-indigo-600 dark:text-indigo-400 text-xl" />
                              </div>
                            )}
                          </div>
                          <div className="text-left">
                            <h3 className="font-semibold text-gray-900 dark:text-white">{faculty.name}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{faculty.designation}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="flex items-center text-amber-500">
                                <FaStar className="w-4 h-4" />
                                <span className="ml-1 text-sm font-medium">
                                  {faculty.faculty_ratings?.avg_rating?.toFixed(1) || '0.0'}
                                </span>
                              </div>
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                ({faculty.faculty_ratings?.review_count || 0} reviews)
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))
                  ) : (
                    <div className="p-4 text-gray-600 dark:text-gray-400">No faculties found</div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>

      {/* Top Rated Faculties Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Top Rated Faculties</h2>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Based on student reviews and ratings
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {topRatedFaculties.map((faculty: Faculty) => (
                <motion.div
                  key={faculty.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -5 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                  className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden border border-gray-200 dark:border-gray-700 cursor-pointer"
                  onClick={() => navigate(`/faculty/${faculty.id}`)}
                >
                  <div className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0">
                        {faculty.image_url ? (
                          <img
                            src={faculty.image_url}
                            alt={faculty.name}
                            className="w-14 h-14 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                            <FaUser className="text-indigo-600 dark:text-indigo-400 text-2xl" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{faculty.name}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{faculty.designation}</p>
                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="flex items-center text-amber-500 mr-2">
                              <FaStar className="w-4 h-4" />
                              <span className="ml-1 font-medium">
                                {faculty.faculty_ratings?.avg_rating?.toFixed(1) || '0.0'}
                              </span>
                            </div>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              ({faculty.faculty_ratings?.review_count || 0} reviews)
                            </span>
                          </div>
                          <div className="text-indigo-600 dark:text-indigo-400">
                            <FaArrowRight />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            <div className="mt-12 text-center">
              <Button
                onClick={() => navigate('/faculty-list')}
                variant="primary"
                className="px-8 py-3 w-fit text-lg group "
              >
                Explore All Faculties
                <FaArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
};

export default FacultyReview;
