import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FaSearch, FaUser } from 'react-icons/fa';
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
      className="min-h-screen bg-secondaryBg"
    >
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-accentColor to-tertiaryBg text-white py-20 px-8 text-center">
        <h1 className="text-4xl md:text-5xl font-bold mb-4">Find and Review Your Faculty</h1>
        <p className="text-lg">
          Discover top-rated faculties, read reviews, and share your experiences to help others.
        </p>
        <p className="text-lg mb-8">
          Reviews are just for <span className="font-bold">Computer Science</span> faculty right now!
        </p>

        {/* Search Bar */}
        <div className="relative max-w-md mx-auto">
          <input
            type="text"
            placeholder="Search for a faculty"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsDropdownOpen(true);
            }}
            onClick={() => setIsDropdownOpen(true)}
            ref={searchRef}
            className="p-3 border border-gray-300 rounded-lg w-full pl-10 text-gray-800 focus:outline-none focus:ring-2 focus:ring-accentColor"
          />
          <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
        </div>

        <div className='w-full max-w-md mx-auto mt-4'>
          {/* Dropdown for Search Results */}
          {isDropdownOpen && searchTerm && (
            <div
              ref={dropdownRef}
              className="absolute z-10 w-full max-w-md mx-auto mt-2 bg-white bg-opacity-60 backdrop-blur-md border border-gray-200 rounded-lg shadow-lg"
            >
              {filteredFaculties.length > 0 ? (
                filteredFaculties.map((faculty: Faculty) => (
                  <div
                    key={faculty.id}
                    className="p-3 cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => {
                      navigate(`/faculty/${faculty.id}`);
                      setIsDropdownOpen(false);
                    }}
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={faculty.image_url || '/default-avatar.png'}
                        alt={faculty.name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div>
                        <h3 className="font-semibold text-start text-gray-800">{faculty.name}</h3>
                        <p className="text-sm text-start text-gray-600">{faculty.designation}</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="p-3 text-gray-600">No faculties found</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Top Rated Faculties Section */}
      <div className="p-8 max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-textPrimary mb-8">Top Rated Faculties</h1>
        {loading ? (
          <p className="text-center text-textPrimary animate-pulse">Loading top faculties...</p>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {topRatedFaculties.map((faculty: Faculty) => (
                <motion.div
                  key={faculty.id}
                  whileHover={{ scale: 1.02 }}
                  className="p-6 bg-primaryBg rounded-lg shadow-md cursor-pointer hover:shadow-lg transition-all"
                  onClick={() => navigate(`/faculty/${faculty.id}`)}
                >
                  <div className="flex items-center gap-4">
                    {faculty.image_url ? (
                      <img
                        src={faculty.image_url}
                        alt={faculty.name}
                        className="min-w-12 h-12 rounded-full object-cover self-start"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                        <FaUser className="text-2xl text-gray-500" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold text-textPrimary">{faculty.name}</h3>
                      <p className="text-sm text-textSecondary">{faculty.designation}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <p className="text-sm text-yellow-500">⭐ {faculty.faculty_ratings?.avg_rating?.toFixed(1) || '0.0'}</p>
                        <p className="inline-block min-w-fit text-sm text-textSecondary">({faculty.faculty_ratings?.review_count || 0} reviews)</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            <div className="mt-8 text-center">
              <Button
                onClick={() => navigate('/faculty-list')}
                variant="primary"
                className="px-6 py-3 transition-colors hover:bg-accentColor"
              >
                Explore More
              </Button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
};

export default FacultyReview;