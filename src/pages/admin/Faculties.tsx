import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import {
    Edit, Trash, Plus, Search,
    ChevronLeft, ChevronRight, Eye,
    Star, Award, ExternalLink,
    Save, X
} from 'lucide-react';
import { Faculty } from '../../interface/types';

const ITEMS_PER_PAGE = 10;

interface FacultyFormData {
    name: string;
    designation: string;
    department: string;
    image_url: string;
    research_interests: string[];
    hecapproved: boolean;
    profilelink: string;
}

const AdminFaculties = () => {
    const [faculties, setFaculties] = useState<Faculty[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalFaculties, setTotalFaculties] = useState(0);
    const [selectedFaculties, setSelectedFaculties] = useState<string[]>([]);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [editingFaculty, setEditingFaculty] = useState<Faculty | null>(null);
    const [viewFacultyModal, setViewFacultyModal] = useState<{
        show: boolean;
        faculty: Faculty | null;
    }>({ show: false, faculty: null });

    // Form state
    const [formData, setFormData] = useState<FacultyFormData>({
        name: '',
        designation: '',
        department: '',
        image_url: '',
        research_interests: [],
        hecapproved: false,
        profilelink: ''
    });

    const [researchInterestInput, setResearchInterestInput] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchFaculties();
    }, [currentPage, searchTerm]);

    const fetchFaculties = async () => {
        try {
            setLoading(true);
            setError(null);
            
            let query = supabase
                .from('faculties')
                .select(`
          *,
          faculty_ratings (
            avg_rating,
            review_count
          )
        `, { count: 'exact' })
                .order('name', { ascending: true });

            if (searchTerm) {
                query = query.or(`name.ilike.%${searchTerm}%,department.ilike.%${searchTerm}%,designation.ilike.%${searchTerm}%`);
            }

            const from = (currentPage - 1) * ITEMS_PER_PAGE;
            const to = from + ITEMS_PER_PAGE - 1;
            query = query.range(from, to);

            const { data, error, count } = await query;

            if (error) {
                throw error;
            }

            setFaculties(data || []);
            setTotalFaculties(count || 0);
        } catch (err: any) {
            setError(err.message);
            toast.error('Failed to fetch faculties');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateFaculty = async () => {
        if (!formData.name || !formData.designation || !formData.department) {
            toast.error('Please fill in all required fields');
            return;
        }

        try {
            setIsSubmitting(true);
            const { error } = await supabase
                .from('faculties')
                .insert([formData])
                .select()
                .single();

            if (error) throw error;

            toast.success('Faculty created successfully');
            setShowCreateModal(false);
            resetForm();
            fetchFaculties();
        } catch (err: any) {
            toast.error(`Failed to create faculty: ${err.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdateFaculty = async () => {
        if (!editingFaculty || !formData.name || !formData.designation || !formData.department) {
            toast.error('Please fill in all required fields');
            return;
        }

        try {
            setIsSubmitting(true);
            
            // First, verify the faculty exists
            const { data: existingFaculty, error: checkError } = await supabase
                .from('faculties')
                .select('id, name')
                .eq('id', editingFaculty.id)
                .single();

            if (checkError || !existingFaculty) {
                throw new Error('Faculty not found in database');
            }
            
            // Prepare the update data with proper data types and explicit handling
            const updateData = {
                name: formData.name.trim(),
                designation: formData.designation.trim(),
                department: formData.department.trim(),
                image_url: formData.image_url.trim() || null,
                profilelink: formData.profilelink.trim() || null,
                hecapproved: formData.hecapproved,
                research_interests: formData.research_interests
            };

            // Update the faculty
            const { error: updateError } = await supabase
                .from('faculties')
                .update(updateData)
                .eq('id', editingFaculty.id);

            if (updateError) {
                throw new Error(`Database error: ${updateError.message}`);
            }

            toast.success('Faculty updated successfully');
            setEditingFaculty(null);
            resetForm();
            
            // Refresh the list to show changes
            await fetchFaculties();
        } catch (err: any) {
            console.error('Error updating faculty:', err);
            toast.error(`Failed to update faculty: ${err.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteFaculty = async (facultyId: string) => {
        if (!confirm('Are you sure you want to delete this faculty? This action cannot be undone.')) {
            return;
        }

        try {
            const { error } = await supabase
                .from('faculties')
                .delete()
                .eq('id', facultyId);

            if (error) throw error;

            toast.success('Faculty deleted successfully');
            fetchFaculties();
        } catch (err: any) {
            toast.error(`Failed to delete faculty: ${err.message}`);
        }
    };

    const handleBulkDelete = async () => {
        if (selectedFaculties.length === 0) {
            toast.error('Please select faculties to delete');
            return;
        }

        if (!confirm(`Are you sure you want to delete ${selectedFaculties.length} faculties? This action cannot be undone.`)) {
            return;
        }

        try {
            const { error } = await supabase
                .from('faculties')
                .delete()
                .in('id', selectedFaculties);

            if (error) throw error;

            toast.success(`${selectedFaculties.length} faculties deleted successfully`);
            setSelectedFaculties([]);
            fetchFaculties();
        } catch (err: any) {
            toast.error(`Failed to delete faculties: ${err.message}`);
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            designation: '',
            department: '',
            image_url: '',
            research_interests: [],
            hecapproved: false,
            profilelink: ''
        });
        setResearchInterestInput('');
    };

    const openCreateModal = () => {
        resetForm();
        setShowCreateModal(true);
    };

    const openEditModal = (faculty: Faculty) => {
        const editFormData = {
            name: faculty.name || '',
            designation: faculty.designation || '',
            department: faculty.department || '',
            image_url: faculty.image_url || '',
            research_interests: Array.isArray(faculty.research_interests) ? faculty.research_interests : [],
            hecapproved: Boolean(faculty.hecapproved),
            profilelink: faculty.profilelink || ''
        };
        
        setFormData(editFormData);
        setEditingFaculty(faculty);
    };

    const addResearchInterest = () => {
        if (researchInterestInput.trim()) {
            setFormData(prev => ({
                ...prev,
                research_interests: [...prev.research_interests, researchInterestInput.trim()]
            }));
            setResearchInterestInput('');
        }
    };

    const removeResearchInterest = (index: number) => {
        setFormData(prev => ({
            ...prev,
            research_interests: prev.research_interests.filter((_, i) => i !== index)
        }));
    };

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedFaculties(faculties.map(f => f.id));
        } else {
            setSelectedFaculties([]);
        }
    };

    const handleSelectFaculty = (facultyId: string, checked: boolean) => {
        if (checked) {
            setSelectedFaculties(prev => [...prev, facultyId]);
        } else {
            setSelectedFaculties(prev => prev.filter(id => id !== facultyId));
        }
    };

    const totalPages = Math.ceil(totalFaculties / ITEMS_PER_PAGE);

    if (loading && faculties.length === 0) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <motion.div
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                    <div>
                        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                            Faculty Management
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400">
                            Manage faculty profiles and information
                        </p>
                    </div>

                    <div className="flex gap-3 max-w-md w-full">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search faculties..."
                                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </div>
                        <button
                            onClick={openCreateModal}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap"
                        >
                            <Plus className="w-5 h-5" />
                            Add Faculty
                        </button>
                    </div>
                </motion.div>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4"
                    >
                        <p className="text-red-600 dark:text-red-400">{error}</p>
                    </motion.div>
                )}

                {/* Bulk Actions */}
                {selectedFaculties.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4"
                    >
                        <div className="flex items-center justify-between gap-4">
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                                {selectedFaculties.length} faculties selected
                            </span>
                            <button
                                onClick={handleBulkDelete}
                                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                            >
                                <Trash className="w-4 h-4" />
                                Delete Selected
                            </button>
                        </div>
                    </motion.div>
                )}

                {/* Faculty Table */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden"
                >
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-6 py-3 text-left">
                                        <input
                                            type="checkbox"
                                            checked={selectedFaculties.length === faculties.length && faculties.length > 0}
                                            onChange={(e) => handleSelectAll(e.target.checked)}
                                            className="rounded border-gray-300 dark:border-gray-600"
                                        />
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Faculty
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Department
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Rating
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                {faculties.map((faculty) => (
                                    <tr key={faculty.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <input
                                                type="checkbox"
                                                checked={selectedFaculties.includes(faculty.id)}
                                                onChange={(e) => handleSelectFaculty(faculty.id, e.target.checked)}
                                                className="rounded border-gray-300 dark:border-gray-600"
                                            />
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-3">
                                                <img
                                                    src={faculty.image_url || '/default-avatar.png'}
                                                    alt={faculty.name}
                                                    className="w-10 h-10 rounded-full object-cover"
                                                    onError={(e) => (e.target as HTMLImageElement).src = '/default-avatar.png'}
                                                />
                                                <div>
                                                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                                                        {faculty.name}
                                                    </div>
                                                    <div className="text-sm text-gray-500 dark:text-gray-400">
                                                        {faculty.designation}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm text-gray-900 dark:text-white">
                                                {faculty.department}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-1">
                                                <Star className="w-4 h-4 text-yellow-400" />
                                                <span className="text-sm text-gray-900 dark:text-white">
                                                    {faculty.faculty_ratings?.avg_rating?.toFixed(1) || '0.0'}
                                                </span>
                                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                                    ({faculty.faculty_ratings?.review_count || 0})
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {faculty.hecapproved ? (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200">
                                                    <Award className="mr-1 h-3 w-3" />
                                                    HEC Approved
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-200">
                                                    <X className="mr-1 h-3 w-3" />
                                                    Not HEC Approved
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => setViewFacultyModal({ show: true, faculty })}
                                                    className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => openEditModal(faculty)}
                                                    className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteFaculty(faculty.id)}
                                                    className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                                                >
                                                    <Trash className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="px-6 py-3 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600">
                        <div className="flex items-center justify-between">
                            <div className="text-sm text-gray-700 dark:text-gray-300">
                                Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, totalFaculties)} of {totalFaculties} faculties
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className="p-2 rounded-md border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50 disabled:opacity-50 transition-colors"
                                >
                                    <ChevronLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                                </button>
                                <span className="px-3 py-1 text-sm text-gray-700 dark:text-gray-300">
                                    {currentPage} of {totalPages}
                                </span>
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className="p-2 rounded-md border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50 disabled:opacity-50 transition-colors"
                                >
                                    <ChevronRight className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                                </button>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Create/Edit Modal */}
                <AnimatePresence>
                    {(showCreateModal || editingFaculty) && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
                        >
                            <motion.div
                                initial={{ scale: 0.95, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.95, opacity: 0 }}
                                className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
                            >
                                <div className="p-6">
                                    <div className="flex items-center justify-between mb-6">
                                        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                                            {editingFaculty ? 'Edit Faculty' : 'Create New Faculty'}
                                        </h2>
                                        <button
                                            onClick={() => {
                                                setShowCreateModal(false);
                                                setEditingFaculty(null);
                                                resetForm();
                                            }}
                                            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                        >
                                            <X className="w-6 h-6" />
                                        </button>
                                    </div>

                                    <div className="space-y-4">
                                        {/* Basic Information */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Name *
                                                </label>
                                                <input
                                                    type="text"
                                                    value={formData.name}
                                                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                    placeholder="Dr. John Smith"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Designation *
                                                </label>
                                                <input
                                                    type="text"
                                                    value={formData.designation}
                                                    onChange={(e) => setFormData(prev => ({ ...prev, designation: e.target.value }))}
                                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                    placeholder="Professor"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Department *
                                                </label>
                                                <input
                                                    type="text"
                                                    value={formData.department}
                                                    onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                    placeholder="Computer Science"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Profile Image URL
                                                </label>
                                                <input
                                                    type="url"
                                                    value={formData.image_url}
                                                    onChange={(e) => setFormData(prev => ({ ...prev, image_url: e.target.value }))}
                                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                    placeholder="https://example.com/image.jpg"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                Profile Link
                                            </label>
                                            <input
                                                type="url"
                                                value={formData.profilelink}
                                                onChange={(e) => setFormData(prev => ({ ...prev, profilelink: e.target.value }))}
                                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                placeholder="https://faculty.university.edu/profile"
                                            />
                                        </div>

                                        {/* Research Interests */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                Research Interests
                                            </label>
                                            <div className="flex gap-2 mb-2">
                                                <input
                                                    type="text"
                                                    value={researchInterestInput}
                                                    onChange={(e) => setResearchInterestInput(e.target.value)}
                                                    onKeyPress={(e) => e.key === 'Enter' && addResearchInterest()}
                                                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                    placeholder="Add research interest..."
                                                />
                                                <button
                                                    type="button"
                                                    onClick={addResearchInterest}
                                                    className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
                                                >
                                                    <Plus className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {formData.research_interests.map((interest, index) => (
                                                    <span
                                                        key={index}
                                                        className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-200 rounded-full text-sm"
                                                    >
                                                        {interest}
                                                        <button
                                                            type="button"
                                                            onClick={() => removeResearchInterest(index)}
                                                            className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-200"
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        {/* HEC Approval */}
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="checkbox"
                                                id="hecapproved"
                                                checked={formData.hecapproved}
                                                onChange={(e) => setFormData(prev => ({ ...prev, hecapproved: e.target.checked }))}
                                                className="rounded border-gray-300 dark:border-gray-600"
                                            />
                                            <label htmlFor="hecapproved" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                                HEC Approved
                                            </label>
                                        </div>
                                    </div>

                                    <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                                        <button
                                            onClick={() => {
                                                setShowCreateModal(false);
                                                setEditingFaculty(null);
                                                resetForm();
                                            }}
                                            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            onClick={editingFaculty ? handleUpdateFaculty : handleCreateFaculty}
                                            disabled={isSubmitting}
                                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                                        >
                                            <Save className="w-4 h-4" />
                                            {isSubmitting ? 'Saving...' : (editingFaculty ? 'Update' : 'Create')}
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* View Faculty Modal */}
                <AnimatePresence>
                    {viewFacultyModal.show && viewFacultyModal.faculty && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
                        >
                            <motion.div
                                initial={{ scale: 0.95, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.95, opacity: 0 }}
                                className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
                            >
                                <div className="p-6">
                                    <div className="flex items-center justify-between mb-6">
                                        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                                            Faculty Details
                                        </h2>
                                        <button
                                            onClick={() => setViewFacultyModal({ show: false, faculty: null })}
                                            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                        >
                                            <X className="w-6 h-6" />
                                        </button>
                                    </div>

                                    <div className="space-y-6">
                                        {/* Faculty Image and Basic Info */}
                                        <div className="flex items-center gap-4">
                                            <img
                                                src={viewFacultyModal.faculty.image_url || '/default-avatar.png'}
                                                alt={viewFacultyModal.faculty.name}
                                                className="w-20 h-20 rounded-full object-cover border-2 border-gray-200 dark:border-gray-600"
                                                onError={(e) => (e.target as HTMLImageElement).src = '/default-avatar.png'}
                                            />
                                            <div>
                                                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                                                    {viewFacultyModal.faculty.name}
                                                </h3>
                                                <p className="text-gray-600 dark:text-gray-400">
                                                    {viewFacultyModal.faculty.designation}
                                                </p>
                                                <p className="text-gray-600 dark:text-gray-400">
                                                    {viewFacultyModal.faculty.department}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Rating */}
                                        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                                            <h4 className="font-medium text-gray-900 dark:text-white mb-2">Rating</h4>
                                            <div className="flex items-center gap-2">
                                                <Star className="w-5 h-5 text-yellow-400" />
                                                <span className="text-lg font-semibold text-gray-900 dark:text-white">
                                                    {viewFacultyModal.faculty.faculty_ratings?.avg_rating?.toFixed(2) || '0.00'}
                                                </span>
                                                <span className="text-gray-600 dark:text-gray-400">
                                                    ({viewFacultyModal.faculty.faculty_ratings?.review_count || 0} reviews)
                                                </span>
                                            </div>
                                        </div>

                                        {/* Research Interests */}
                                        {viewFacultyModal.faculty.research_interests && viewFacultyModal.faculty.research_interests.length > 0 && (
                                            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                                                <h4 className="font-medium text-gray-900 dark:text-white mb-3">Research Interests</h4>
                                                <div className="flex flex-wrap gap-2">
                                                    {viewFacultyModal.faculty.research_interests.map((interest, index) => (
                                                        <span
                                                            key={index}
                                                            className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-200 rounded-full text-sm"
                                                        >
                                                            {interest}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Status and Links */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                                                <h4 className="font-medium text-gray-900 dark:text-white mb-2">Status</h4>
                                                {viewFacultyModal.faculty.hecapproved ? (
                                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200">
                                                        <Award className="mr-2 h-4 w-4" />
                                                        HEC Approved
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-200">
                                                        Pending Approval
                                                    </span>
                                                )}
                                            </div>

                                            {viewFacultyModal.faculty.profilelink && (
                                                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                                                    <h4 className="font-medium text-gray-900 dark:text-white mb-2">Profile Link</h4>
                                                    <a
                                                        href={viewFacultyModal.faculty.profilelink}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-200 text-sm"
                                                    >
                                                        <ExternalLink className="w-4 h-4" />
                                                        View Full Profile
                                                    </a>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default AdminFaculties;
