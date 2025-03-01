import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../stores/authStore';
import { FaCalculator, FaPlus, FaSave, FaTrash } from 'react-icons/fa';
import Button from '../../components/ui/button';
import { Link } from 'react-router-dom';

interface Course {
    courseName: string;
    gpa: number; // Changed from grade to gpa
    creditHours: number;
}

interface SemesterGpa {
    semester: number;
    gpa: number;
    creditHours: number;
}

const GpaCalculator: React.FC = () => {
    const { user } = useAuthStore(); // Assuming authStore provides user data
    const [currentCourses, setCurrentCourses] = useState<Course[]>([{ courseName: '', gpa: 4.0, creditHours: 3 }]);
    const [semester, setSemester] = useState<number>(1);
    const [pastGpas, setPastGpas] = useState<SemesterGpa[]>([]);
    const [currentGpa, setCurrentGpa] = useState<number | null>(null);
    const [cgpa, setCgpa] = useState<number | null>(null);
    const [error, setError] = useState<string>('');
    const [loading, setLoading] = useState(true); // Add loading state
    const gpaOptions: number[] = [4.0, 3.66, 3.33, 3.0, 2.66, 2.33, 2.0, 1.66, 1.33, 1.0, 0.0];

    useEffect(() => {
        // Wait for user to be available
        if (user?.id) {
            fetchPastGpas();
            setLoading(false);
        } else {
            setLoading(true);
        }
    }, [user?.id]);

    // Fetch past GPAs from Supabase
    useEffect(() => {
        const fetchPastGpas = async () => {
            if (!user?.id) {
                setError('User not authenticated. Please log in.');
                return;
            }
            const { data, error } = await supabase
                .from('semester_gpas')
                .select('semester, gpa, credit_hours')
                .eq('student_id', user.id)
                .order('semester', { ascending: true });

            if (error) {
                setError('Failed to fetch past GPAs: ' + error.message);
                console.error('Supabase fetch error:', error);
                return;
            }
            setPastGpas(data?.map(gpa => ({
                semester: gpa.semester,
                gpa: gpa.gpa,
                creditHours: gpa.credit_hours,
            })) || []);
        };
        fetchPastGpas();
    }, [user?.id]);

    // Calculate GPA for current semester
    const calculateGpa = () => {
        let totalPoints = 0;
        let totalCredits = 0;

        currentCourses.forEach(course => {
            const points = course.gpa || 0; // Use the direct GPA value
            totalPoints += points * course.creditHours;
            totalCredits += course.creditHours;
        });

        if (totalCredits === 0) {
            setError('Please add at least one course with credit hours.');
            setCurrentGpa(null);
            setCgpa(null);
            return;
        }

        const gpa = totalPoints / totalCredits;
        setCurrentGpa(typeof gpa === 'number' ? Number(gpa.toFixed(2)) : null); // Ensure gpa is a number before toFixed

        // Calculate CGPA
        let totalGpaPoints = totalPoints;
        let totalGpaCredits = totalCredits;
        pastGpas.forEach(past => {
            totalGpaPoints += past.gpa * past.creditHours;
            totalGpaCredits += past.creditHours;
        });

        const calculatedCgpa = totalGpaCredits > 0 ? Number((totalGpaPoints / totalGpaCredits).toFixed(2)) : null;
        setCgpa(calculatedCgpa);
    };

    // Check if user can save more GPAs (max 8)
    const canSaveGpa = async () => {
        if (!user?.id) return false;
        const { data, error } = await supabase
            .from('semester_gpas')
            .select('semester')
            .eq('student_id', user.id);

        if (error) {
            console.error('Error checking GPA limit:', error);
            setError('Failed to check GPA limit: ' + error.message);
            return false;
        }

        return data?.length < 8;
    };

    // Save current semester's GPA to Supabase
    const saveGpa = async () => {
        if (!user?.id) {
            setError('User not authenticated. Please log in.');
            return;
        }
        if (!currentGpa || typeof currentGpa !== 'number') {
            setError('Please calculate GPA before saving or ensure GPA is valid.');
            return;
        }

        const canSave = await canSaveGpa();
        if (!canSave) {
            setError('You have reached the maximum limit of 8 semesters. Cannot save more GPAs.');
            return;
        }

        const { data, error } = await supabase
            .from('semester_gpas')
            .upsert({
                student_id: user.id,
                semester,
                gpa: currentGpa,
                credit_hours: currentCourses.reduce((sum, course) => sum + course.creditHours, 0),
            }, { onConflict: 'student_id,semester' });

        if (error) {
            setError('Failed to save GPA: ' + error.message);
            console.error('Supabase save error:', error);
            return;
        }

        // console.log('GPA saved successfully, response:', data);
        setError('');
        alert('GPA saved successfully!');
        fetchPastGpas(); // Refresh past GPAs without full page reload
    };

    // Delete past GPA
    const deleteGpa = async (semesterToDelete: number) => {
        if (!user?.id) {
            setError('User not authenticated. Please log in.');
            return;
        }

        // console.log('Deleting GPA for semester:', semesterToDelete, 'for user:', user.id);

        const { error } = await supabase
            .from('semester_gpas')
            .delete()
            .eq('student_id', user.id)
            .eq('semester', semesterToDelete);

        if (error) {
            setError('Failed to delete GPA: ' + error.message);
            console.error('Supabase delete error:', error);
            return;
        }

        setError('');
        alert('GPA deleted successfully!');
        fetchPastGpas(); // Refresh past GPAs after deletion
    };

    // Fetch past GPAs (helper function for reuse)
    const fetchPastGpas = async () => {
        if (!user?.id) {
            setError('User not authenticated. Please log in.');
            return;
        }
        const { data, error } = await supabase
            .from('semester_gpas')
            .select('semester, gpa, credit_hours')
            .eq('student_id', user.id)
            .order('semester', { ascending: true });

        if (error) {
            setError('Failed to fetch past GPAs: ' + error.message);
            console.error('Supabase fetch error:', error);
            return;
        }
        setPastGpas(data?.map(gpa => ({
            semester: gpa.semester,
            gpa: gpa.gpa,
            creditHours: gpa.credit_hours,
        })) || []);
    };

    // Handle course changes
    const handleCourseChange = (index: number, field: keyof Course, value: string | number) => {
        const newCourses = [...currentCourses];
        if (field === 'gpa' && typeof value === 'number') {
            newCourses[index] = { ...newCourses[index], [field]: value };
        } else if (field === 'courseName' && typeof value === 'string') {
            newCourses[index] = { ...newCourses[index], [field]: value };
        } else if (field === 'creditHours' && typeof value === 'number') {
            newCourses[index] = { ...newCourses[index], [field]: value };
        }
        setCurrentCourses(newCourses);
    };

    // Add new course
    const addCourse = () => {
        setCurrentCourses([...currentCourses, { courseName: '', gpa: 4.0, creditHours: 3 }]);
    };

    // Remove course
    const removeCourse = (index: number) => {
        const newCourses = currentCourses.filter((_, i) => i !== index);
        setCurrentCourses(newCourses);
    };

    if (loading) {
        return <div className="text-center text-gray-500">Loading...</div>;
    }

    if (!user?.id) {
        return (
            <div className="text-center text-red-500">
                User not authenticated. Please <Link to="/login" className="text-blue-500 hover:underline">log in</Link>.
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-primaryBg py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto space-y-8">
                <div className="flex items-center gap-3">
                    <FaCalculator className="text-3xl text-accentColor" />
                    <h1 className="text-3xl font-bold text-textPrimary">GPA Calculator</h1>
                </div>

                {error && (
                    <div className="p-3 bg-quaternaryBg border border-accentColor text-accentColor rounded-lg">
                        {error}
                    </div>
                )}

                <div className="bg-secondaryBg shadow-xl rounded-2xl p-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-4 border-b border-quaternaryBg">
                        <h2 className="text-xl font-semibold text-textPrimary mb-2 md:mb-0">
                            Current Semester (Semester {semester})
                        </h2>
                        <select
                            value={semester}
                            onChange={(e) => setSemester(parseInt(e.target.value))}
                            className="px-4 py-2 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary"
                        >
                            {[...Array(8)].map((_, i) => (
                                <option key={i + 1} value={i + 1}>Semester {i + 1}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-6">
                        {currentCourses.map((course, index) => (
                            <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                                <div className="md:col-span-5">
                                    <input
                                        type="text"
                                        value={course.courseName}
                                        onChange={(e) => handleCourseChange(index, 'courseName', e.target.value)}
                                        className="w-full px-4 py-2 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary"
                                        placeholder="Course name"
                                    />
                                </div>

                                <div className="md:col-span-3">
                                    <select
                                        value={course.gpa}
                                        onChange={(e) => handleCourseChange(index, 'gpa', parseFloat(e.target.value))}
                                        className="w-full px-4 py-2 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary"
                                    >
                                        {gpaOptions.map(gpa => (
                                            <option key={gpa} value={gpa}>{gpa.toFixed(2)}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="md:col-span-2">
                                    <input
                                        type="number"
                                        value={course.creditHours}
                                        onChange={(e) => handleCourseChange(index, 'creditHours', parseInt(e.target.value) || 1)}
                                        min="1"
                                        className="w-full px-4 py-2 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <Button
                                        onClick={() => removeCourse(index)}
                                        variant="danger"
                                        className="w-full h-full"
                                        disabled={currentCourses.length === 1}
                                    >
                                        <FaTrash className="inline mr-2" /> Remove
                                    </Button>
                                </div>
                            </div>
                        ))}

                        <Button onClick={addCourse} variant="ghost" className="w-full">
                            <FaPlus className="inline mr-2" /> Add Course
                        </Button>

                        <div className="mt-8 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Button onClick={calculateGpa} variant="primary" className="w-full">
                                    Calculate GPA
                                </Button>
                                <Button onClick={saveGpa} variant="secondary" className="w-full" disabled={!currentGpa || typeof currentGpa !== 'number'}>
                                    <FaSave className="inline mr-2" /> Save GPA
                                </Button>
                            </div>

                            {(currentGpa && typeof currentGpa === 'number' || cgpa && typeof cgpa === 'number') && (
                                <div className="bg-tertiaryBg p-6 rounded-xl space-y-3">
                                    {currentGpa && typeof currentGpa === 'number' && (
                                        <div className="flex justify-between items-center">
                                            <span className="text-textSecondary">Semester GPA:</span>
                                            <span className="text-2xl font-bold text-accentColor">
                                                {currentGpa.toFixed(2)}
                                            </span>
                                        </div>
                                    )}
                                    {cgpa && typeof cgpa === 'number' && (
                                        <div className="flex justify-between items-center">
                                            <span className="text-textSecondary">Cumulative GPA:</span>
                                            <span className="text-2xl font-bold text-accentColor">
                                                {cgpa.toFixed(2)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {pastGpas.length > 0 && (
                    <div className="bg-secondaryBg shadow-xl rounded-2xl p-6">
                        <h2 className="text-xl font-semibold text-textPrimary mb-6 border-b border-quaternaryBg pb-4">
                            Past Semesters
                        </h2>
                        <div className="space-y-4">
                            {pastGpas.map((gpa, index) => (
                                <div key={index} className="bg-primaryBg p-4 rounded-lg flex justify-between items-center">
                                    <div className="space-y-1">
                                        <p className="text-textPrimary font-medium">Semester {gpa.semester}</p>
                                        <p className="text-sm text-textSecondary">
                                            {gpa.creditHours} Credit Hours · GPA {gpa.gpa.toFixed(2)}
                                        </p>
                                    </div>
                                    <Button
                                        onClick={() => deleteGpa(gpa.semester)}
                                        variant="danger"
                                        size="sm"
                                        className="ml-4"
                                    >
                                        <FaTrash className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default GpaCalculator;