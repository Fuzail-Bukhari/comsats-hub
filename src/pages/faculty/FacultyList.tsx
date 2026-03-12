import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FaSearch, FaChevronLeft, FaChevronRight, FaStar, FaCheckCircle } from 'react-icons/fa';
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
    const facultiesPerPage = 20;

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

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filters]);

    const filteredFaculties = faculties.filter(faculty => {
        const matchesSearch = faculty.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDepartment = !filters.department || faculty.department?.toLowerCase() === filters.department.toLowerCase();
        const matchesDesignation = !filters.designation || faculty.designation?.toLowerCase() === filters.designation.toLowerCase();
        const matchesHecApproved = !filters.hecapproved || faculty.hecapproved === filters.hecapproved;
        const matchesRated = !filters.ratedOnly || (faculty.faculty_ratings?.review_count && faculty.faculty_ratings.review_count > 0);

        return matchesSearch && matchesDepartment && matchesDesignation && matchesHecApproved && matchesRated;
    });

    const indexOfLastFaculty = currentPage * facultiesPerPage;
    const indexOfFirstFaculty = indexOfLastFaculty - facultiesPerPage;
    const currentFaculties = filteredFaculties.slice(indexOfFirstFaculty, indexOfLastFaculty);
    const totalPages = Math.ceil(filteredFaculties.length / facultiesPerPage);

    const handlePreviousPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));
    const handleNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));

    const handleFilterChange = (field: keyof typeof filters, value: string | boolean) => {
        setFilters(prev => ({ ...prev, [field]: value }));
    };

    const uniqueDepartments = [...new Set(faculties.map(faculty => faculty.department).filter(Boolean) as string[])];

    const activeFilterCount = [filters.department, filters.hecapproved, filters.ratedOnly].filter(Boolean).length;

    return (
        <div className="min-h-screen bg-bg-primary">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">

                {/* Header */}
                <motion.div
                    initial={{ y: -8, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="mb-8"
                >
                    <h1 className="text-2xl font-bold text-text-primary">Faculty Directory</h1>
                    <p className="text-sm text-text-secondary mt-1">
                        {!loading && (
                            <>
                                {filteredFaculties.length} {filteredFaculties.length === 1 ? 'member' : 'members'}
                                {(searchTerm || activeFilterCount > 0) && ' found'}
                            </>
                        )}
                    </p>
                </motion.div>

                {/* Search & Filters */}
                <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 }}
                    className="mb-6 space-y-3"
                >
                    {/* Search */}
                    <div className="relative">
                        <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary text-sm" />
                        <input
                            type="text"
                            placeholder="Search by name…"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            ref={searchRef}
                            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-bg-secondary border border-bg-tertiary text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent-active focus:border-accent transition-colors"
                        />
                    </div>

                    {/* Filter row */}
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={filters.department}
                            onChange={(e) => handleFilterChange('department', e.target.value)}
                            className="px-3 py-2 text-sm rounded-lg bg-bg-secondary border border-bg-tertiary text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-active focus:border-accent transition-colors appearance-none cursor-pointer pr-8"
                        >
                            <option value="">All Departments</option>
                            {uniqueDepartments.map(dept => (
                                <option key={dept} value={dept}>{dept}</option>
                            ))}
                        </select>

                        <button
                            onClick={() => handleFilterChange('hecapproved', !filters.hecapproved)}
                            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-all ${
                                filters.hecapproved
                                    ? 'bg-status-success-bg border-status-success-text text-status-success-text'
                                    : 'bg-bg-secondary border-bg-tertiary text-text-secondary hover:text-text-primary hover:border-bg-tertiary'
                            }`}
                        >
                            <FaCheckCircle className="text-[10px]" />
                            HEC Approved
                        </button>

                        <button
                            onClick={() => handleFilterChange('ratedOnly', !filters.ratedOnly)}
                            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-all ${
                                filters.ratedOnly
                                    ? 'bg-accent-transparent border-accent-active text-accent'
                                    : 'bg-bg-secondary border-bg-tertiary text-text-secondary hover:text-text-primary hover:border-bg-tertiary'
                            }`}
                        >
                            <FaStar className="text-[10px]" />
                            Rated
                        </button>

                        {activeFilterCount > 0 && (
                            <button
                                onClick={() => setFilters({ department: '', designation: '', hecapproved: false, ratedOnly: false })}
                                className="px-3 py-2 text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
                            >
                                Clear filters
                            </button>
                        )}
                    </div>
                </motion.div>

                {/* Content */}
                {loading ? (
                    <div className="flex items-center justify-center min-h-[40vh]">
                        <div className="w-7 h-7 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : currentFaculties.length === 0 ? (
                    <div className="text-center py-20">
                        <p className="text-text-secondary text-sm">No faculty members found</p>
                        {(searchTerm || activeFilterCount > 0) && (
                            <button
                                onClick={() => { setSearchTerm(''); setFilters({ department: '', designation: '', hecapproved: false, ratedOnly: false }); }}
                                className="mt-2 text-sm text-accent hover:text-accent-hover transition-colors"
                            >
                                Clear all filters
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        {/* Faculty Grid */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.1 }}
                            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
                        >
                            {currentFaculties.map((faculty, index) => (
                                <motion.div
                                    key={faculty.id}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: Math.min(index * 0.03, 0.3) }}
                                    onClick={() => navigate(`/faculty/${faculty.id}`)}
                                    className="group flex items-center gap-3.5 p-4 bg-bg-secondary rounded-xl border border-bg-tertiary hover:border-accent-active hover:bg-bg-secondary/80 cursor-pointer transition-all"
                                >
                                    {/* Avatar */}
                                    <div className="relative flex-shrink-0">
                                        <img
                                            src={faculty.image_url || '/default-avatar.png'}
                                            alt={faculty.name}
                                            className="w-12 h-12 rounded-full object-cover border-2 border-bg-tertiary group-hover:border-accent-active transition-colors"
                                            onError={e => {
                                                const target = e.currentTarget;
                                                if (target.src !== '/default-avatar.png') {
                                                    target.src = '/default-avatar.png';
                                                }
                                            }}
                                        />
                                        {faculty.hecapproved && (
                                            <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-bg-secondary rounded-full flex items-center justify-center">
                                                <FaCheckCircle className="text-status-success-text text-[10px]" />
                                            </div>
                                        )}
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-sm font-semibold text-text-primary truncate group-hover:text-accent transition-colors">
                                            {faculty.name}
                                        </h3>
                                        <p className="text-xs text-text-secondary truncate mt-0.5">
                                            {faculty.designation}
                                            {faculty.department && <> · {faculty.department}</>}
                                        </p>

                                        {/* Rating */}
                                        <div className="flex items-center gap-1.5 mt-1.5">
                                            <div className="flex items-center gap-0.5">
                                                {[...Array(5)].map((_, i) => (
                                                    <FaStar
                                                        key={i}
                                                        className={`text-[9px] ${
                                                            i < Math.round(faculty.faculty_ratings?.avg_rating || 0)
                                                                ? 'text-amber-400'
                                                                : 'text-bg-tertiary'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                            <span className="text-[11px] text-text-secondary">
                                                {faculty.faculty_ratings?.avg_rating?.toFixed(1) || '0.0'}
                                            </span>
                                            <span className="text-[11px] text-text-secondary">
                                                ({faculty.faculty_ratings?.review_count || 0})
                                            </span>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </motion.div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="mt-8 flex items-center justify-center gap-1">
                                <button
                                    onClick={handlePreviousPage}
                                    disabled={currentPage === 1}
                                    className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-secondary disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                    aria-label="Previous page"
                                >
                                    <FaChevronLeft className="text-xs" />
                                </button>

                                {Array.from({ length: totalPages }, (_, i) => i + 1)
                                    .filter(page => {
                                        if (totalPages <= 7) return true;
                                        if (page === 1 || page === totalPages) return true;
                                        if (Math.abs(page - currentPage) <= 1) return true;
                                        return false;
                                    })
                                    .reduce<(number | 'ellipsis')[]>((acc, page, i, arr) => {
                                        if (i > 0 && page - (arr[i - 1]) > 1) acc.push('ellipsis');
                                        acc.push(page);
                                        return acc;
                                    }, [])
                                    .map((item, i) =>
                                        item === 'ellipsis' ? (
                                            <span key={`e-${i}`} className="px-1 text-xs text-text-secondary">…</span>
                                        ) : (
                                            <button
                                                key={item}
                                                onClick={() => setCurrentPage(item)}
                                                className={`min-w-[32px] h-8 rounded-lg text-xs font-medium transition-colors ${
                                                    currentPage === item
                                                        ? 'bg-accent text-white'
                                                        : 'text-text-secondary hover:text-text-primary hover:bg-bg-secondary'
                                                }`}
                                            >
                                                {item}
                                            </button>
                                        )
                                    )}

                                <button
                                    onClick={handleNextPage}
                                    disabled={currentPage === totalPages}
                                    className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-secondary disabled:opacity-30 disabled:pointer-events-none transition-colors"
                                    aria-label="Next page"
                                >
                                    <FaChevronRight className="text-xs" />
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default FacultyList;