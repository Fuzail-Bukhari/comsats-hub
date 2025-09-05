import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FaSearch, FaChevronLeft, FaChevronRight, FaStar, FaCheckCircle, FaFilter } from 'react-icons/fa';
import { fetchFaculties } from '../../components/services/faculty';
import { Faculty } from '../../interface/types';

const FacultyList = () => {
    const [faculties, setFaculties] = useState<Faculty[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        department: '',
        designation: '',
        hecapproved: false,
        ratedOnly: false,
    });
    const navigate = useNavigate();
    const searchRef = useRef<HTMLInputElement>(null);
    const facultiesPerPage = 20; // Number of faculties per page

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

    // Reset currentPage to 1 when searchTerm or filters change
    useEffect(() => {
        setCurrentPage(1); // Reset to first page when search term or filters change
    }, [searchTerm, filters]);

    const filteredFaculties = faculties.filter(faculty => {
        const matchesSearch = faculty.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDepartment = !filters.department || faculty.department?.toLowerCase() === filters.department.toLowerCase();
        const matchesDesignation = !filters.designation || faculty.designation?.toLowerCase() === filters.designation.toLowerCase();
        const matchesHecApproved = !filters.hecapproved || faculty.hecapproved === filters.hecapproved;
        const matchesRated = !filters.ratedOnly || (faculty.faculty_ratings?.review_count && faculty.faculty_ratings.review_count > 0);

        return matchesSearch && matchesDepartment && matchesDesignation && matchesHecApproved && matchesRated;
    });

    // Calculate pagination
    const indexOfLastFaculty = currentPage * facultiesPerPage;
    const indexOfFirstFaculty = indexOfLastFaculty - facultiesPerPage;
    const currentFaculties = filteredFaculties.slice(indexOfFirstFaculty, indexOfLastFaculty);
    const totalPages = Math.ceil(filteredFaculties.length / facultiesPerPage);

    const handlePreviousPage = () => {
        setCurrentPage(prev => Math.max(prev - 1, 1));
    };

    const handleNextPage = () => {
        setCurrentPage(prev => Math.min(prev + 1, totalPages));
    };

    const handleFilterChange = (field: keyof typeof filters, value: string | boolean) => {
        setFilters(prev => ({
            ...prev,
            [field]: value,
        }));
    };

    // Get unique departments and designations for filter options, handling null/undefined
    const uniqueDepartments = [...new Set(faculties.map(faculty => faculty.department).filter(Boolean) as string[])];

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="min-h-screen bg-gradient-to-b from-bg-secondary to-bg-primary p-8"
        >
            <div className="max-w-7xl mx-auto">
                {/* Header Section */}
                <motion.div
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="mb-12 text-center"
                >
                    <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-accent to-text-primary bg-clip-text text-transparent mb-4">
                        Faculty Directory
                    </h1>
                    <p className="text-lg text-text-secondary">Discover and connect with academic professionals</p>
                </motion.div>

                {/* Search and Filter Section */}
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="mb-12"
                >
                    <div className="flex justify-center items-center bg-bg-primary bg-opacity-30 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-bg-quaternary">
                        <div className="flex flex-col md:flex-row gap-4 items-center w-full">
                            {/* Search Bar */}
                            <div className="relative flex-1">
                                <div className="relative">
                                    <input
                                        type="text"
                                        placeholder="Search for a faculty member..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        ref={searchRef}
                                        className="w-full p-4 pl-12 text-lg rounded-xl text-text-primary border bg-bg-primary border-bg-quaternary focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent shadow-sm"
                                    />
                                    <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl" />
                                </div>
                            </div>

                            {/* Filters */}
                            <div className="flex flex-col md:flex-row justify-end gap-4 flex-1">
                                <div className="relative">
                                    <select
                                        value={filters.department}
                                        onChange={(e) => handleFilterChange('department', e.target.value)}
                                        className="w-full md:w-fit p-4 text-lg rounded-xl border bg-bg-primary border-bg-quaternary text-text-primary focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent shadow-sm"
                                    >
                                        <option value="">All Departments</option>
                                        {uniqueDepartments.map(dept => (
                                            <option key={dept} value={dept}>{dept}</option>
                                        ))}
                                    </select>
                                    <FaFilter className="absolute pointer-events-none right-6 top-1/2 transform -translate-y-1/2 text-text-secondary text-xl" />
                                </div>

                                <div className="relative flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={filters.hecapproved}
                                        onChange={(e) => handleFilterChange('hecapproved', e.target.checked)}
                                        className="w-5 h-5 text-accent bg-white border-gray-200 rounded-full focus:ring-accent focus:ring-2"
                                    />
                                    <label className="w-fit flex items-center justify-center bg-status-success-bg text-status-success-text text-xs font-semibold px-2 py-1 rounded-full shadow-sm overflow-auto">
                                        HEC <span className="ml-1"><FaCheckCircle /></span>
                                    </label>
                                </div>

                                <div className="relative flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={filters.ratedOnly}
                                        onChange={(e) => handleFilterChange('ratedOnly', e.target.checked)}
                                        className="w-5 h-5 text-accent bg-white border-gray-200 rounded-full focus:ring-accent focus:ring-2"
                                    />
                                    <label className="w-fit flex items-center justify-center bg-yellow-100 text-yellow-800 text-xs font-semibold px-2 py-1 rounded-full shadow-sm overflow-auto">
                                        Rated <span className="ml-1"><FaStar /></span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Faculty Grid */}
                {loading ? (
                    <div className="flex justify-center items-center min-h-[50vh]">
                        <div className="animate-pulse text-xl md:text-2xl text-accent">Loading faculties...</div>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {currentFaculties.map((faculty, index) => (
                                <motion.div
                                    key={faculty.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    whileHover={{ scale: 1.02 }}
                                    className="group min-w-fit bg-bg-primary bg-opacity-75 rounded-2xl shadow-lg hover:shadow-xl transition-all cursor-pointer"
                                    onClick={() => navigate(`/faculty/${faculty.id}`)}
                                >
                                    <div className="p-6">
                                        <div className="flex items-start gap-4">
                                            <div className="relative">
                                                <img
                                                    src={faculty.image_url || '/default-avatar.png'}
                                                    alt={faculty.name}
                                                    className="min-w-16 h-16 rounded-xl object-cover border-2 border-bg-quaternary shadow-md"
                                                    onError={e => {
                                                        const target = e.currentTarget;
                                                        if (target.src !== '/default-avatar.png') {
                                                            target.src = '/default-avatar.png';
                                                        }
                                                    }}
                                                />
                                                {faculty.hecapproved && (
                                                    <span className="w-fit mt-2 flex md:hidden items-center justify-center bg-status-success-bg text-status-success-text text-xs font-semibold px-2 py-1 rounded-full shadow-sm overflow-auto">
                                                        HEC <span className="ml-1"><FaCheckCircle /></span>
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="text-xl font-semibold text-text-primary group-hover:text-accent transition-colors">
                                                    {faculty.name}
                                                </h3>
                                                <p className="text-sm text-text-secondary">{faculty.department}</p>
                                                <p className="text-sm text-text-secondary">{faculty.designation}</p>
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
                                                    <span className="text-sm text-text-secondary">
                                                        ({faculty.faculty_ratings?.review_count || 0})
                                                    </span>
                                                    {faculty.hecapproved && (
                                                        <span className="w-fit hidden md:flex items-center justify-center bg-status-success-bg text-status-success-text text-xs font-semibold px-2 py-1 rounded-full shadow-sm overflow-auto">
                                                            HEC <span className="ml-1"><FaCheckCircle /></span>
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {/* Pagination Controls */}
                        {filteredFaculties.length > facultiesPerPage && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="mt-12 flex justify-center items-center gap-4"
                            >
                                <button
                                    onClick={handlePreviousPage}
                                    disabled={currentPage === 1}
                                    className="px-4 py-2 bg-white rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-50 transition-all shadow-sm flex items-center gap-2"
                                >
                                    <FaChevronLeft className="text-gray-500" />
                                    Previous
                                </button>

                                <span className="text-sm text-text-primary">
                                    Page {currentPage} of {totalPages}
                                </span>

                                <button
                                    onClick={handleNextPage}
                                    disabled={currentPage === totalPages}
                                    className="px-4 py-2 bg-white rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-50 transition-all shadow-sm flex items-center gap-2"
                                >
                                    Next
                                    <FaChevronRight className="text-gray-500" />
                                </button>
                            </motion.div>
                        )}
                    </>
                )}
            </div>
        </motion.div>
    );
};

export default FacultyList;