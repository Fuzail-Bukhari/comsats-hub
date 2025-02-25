import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FaSearch, FaArrowRight, FaStar, FaCheckCircle } from 'react-icons/fa';
import { fetchFaculties } from '../components/services/faculty';
import { Faculty } from '../interface/types';

const FacultyList = () => {
    const [faculties, setFaculties] = useState<Faculty[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [visibleCount, setVisibleCount] = useState(20);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    const searchRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        loadFaculties();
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

    const filteredFaculties = faculties.filter(faculty =>
        faculty.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleShowMore = () => {
        setVisibleCount(prevCount => prevCount + 20);
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="min-h-screen bg-gradient-to-b from-secondaryBg to-accentColor/5 p-8"
        >
            <div className="max-w-7xl mx-auto">
                {/* Header Section */}
                <motion.div
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="mb-12 text-center"
                >
                    <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-accentColor to-textPrimary bg-clip-text text-transparent mb-4">
                        Faculty Directory
                    </h1>
                    <p className="text-lg text-textSecondary">Discover and connect with academic professionals</p>
                </motion.div>

                {/* Search Bar */}
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="relative mb-12 max-w-2xl mx-auto"
                >
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Search for a faculty member..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            ref={searchRef}
                            className="w-full p-4 pl-12 text-lg bg-white/95 backdrop-blur-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-accentColor focus:border-transparent shadow-sm"
                        />
                        <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl" />
                    </div>
                </motion.div>

                {/* Faculty Grid */}
                {loading ? (
                    <div className="flex justify-center items-center min-h-[50vh]">
                        <div className="animate-pulse text-xl md:text-2xl text-accentColor">Loading faculties...</div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <AnimatePresence>
                            {filteredFaculties.slice(0, visibleCount).map((faculty, index) => (
                                <motion.div
                                    key={faculty.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    whileHover={{ scale: 1.02 }}
                                    className="group min-w-fit bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all cursor-pointer"
                                    onClick={() => navigate(`/faculty/${faculty.id}`)}
                                >
                                    <div className="p-6">
                                        <div className="flex items-start gap-4">
                                            <div className="relative">
                                                <img
                                                    src={faculty.image_url || '/default-avatar.png'}
                                                    alt={faculty.name}
                                                    className="min-w-16 h-16 rounded-xl object-cover border-2 border-white shadow-md"
                                                />
                                                {faculty.hecapproved && (
                                                    <span className="w-fit mt-2 flex md:hidden items-center justify-center bg-successBg text-successText text-xs font-semibold px-2 py-1 rounded-full shadow-sm overflow-auto">
                                                        HEC <span className="ml-1"><FaCheckCircle /></span>
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="text-xl font-semibold text-gray-800 group-hover:text-accentColor transition-colors">
                                                    {faculty.name}
                                                </h3>
                                                <p className="text-sm text-gray-500">{faculty.department}</p>
                                                <p className="text-sm text-gray-500">{faculty.designation}</p>
                                                <div className="flex items-center gap-2 mt-2">
                                                    <div className="flex items-center gap-1">
                                                        {[...Array(5)].map((_, i) => (
                                                            <FaStar
                                                                key={i}
                                                                className={`text-sm ${i < (faculty.faculty_ratings?.avg_rating || 0)
                                                                    ? 'text-yellow-400'
                                                                    : 'text-gray-300'
                                                                    }`}
                                                            />
                                                        ))}
                                                    </div>
                                                    <span className="text-sm text-gray-500">
                                                        ({faculty.faculty_ratings?.review_count || 0})
                                                    </span>
                                                    {faculty.hecapproved && (
                                                        <span className="w-fit hidden md:flex items-center justify-center bg-successBg text-successText text-xs font-semibold px-2 py-1 rounded-full shadow-sm overflow-auto">
                                                            HEC <span className="ml-1"><FaCheckCircle /></span>
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}

                {/* Show More Button */}
                {!loading && visibleCount < filteredFaculties.length && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="mt-12 text-center"
                    >
                        <button
                            onClick={handleShowMore}
                            className="px-6 py-3 bg-accentColor text-white rounded-xl hover:bg-accentColor/90 transition-all shadow-lg hover:shadow-xl flex items-center gap-2 mx-auto"
                        >
                            Load More
                            <FaArrowRight className="text-sm" />
                        </button>
                    </motion.div>
                )}
            </div>
        </motion.div>
    );
};

export default FacultyList;