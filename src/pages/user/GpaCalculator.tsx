import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../stores/authStore';
import { Calculator, Plus, Save, Trash2, ArrowLeft, Loader } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '../../components/ui/button';
import { Link } from 'react-router-dom';

interface Course {
    courseName: string;
    gpa: number;
    creditHours: number;
}

interface SemesterGpa {
    semester: number;
    gpa: number;
    creditHours: number;
}

const GpaCalculator: React.FC = () => {
    const { user } = useAuthStore();
    const [currentCourses, setCurrentCourses] = useState<Course[]>([{ courseName: '', gpa: 4.0, creditHours: 3 }]);
    const [semester, setSemester] = useState<number>(1);
    const [pastGpas, setPastGpas] = useState<SemesterGpa[]>([]);
    const [currentGpa, setCurrentGpa] = useState<number | null>(null);
    const [cgpa, setCgpa] = useState<number | null>(null);
    const [error, setError] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState<number | null>(null);

    const gpaOptions: number[] = [4.0, 3.66, 3.33, 3.0, 2.66, 2.33, 2.0, 1.66, 1.33, 1.0, 0.0];

    useEffect(() => {
        if (user?.id) {
            fetchPastGpas();
        } else {
            setLoading(false);
        }
    }, [user?.id]);

    const fetchPastGpas = async () => {
        if (!user?.id) return;
        
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('semester_gpas')
                .select('semester, gpa, credit_hours')
                .eq('student_id', user.id)
                .order('semester', { ascending: true });

            if (error) throw error;
            
            setPastGpas(data?.map(gpa => ({
                semester: gpa.semester,
                gpa: gpa.gpa,
                creditHours: gpa.credit_hours,
            })) || []);
        } catch (err: any) {
            setError('Failed to fetch past GPAs: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const calculateGpa = () => {
        let totalPoints = 0;
        let totalCredits = 0;

        currentCourses.forEach(course => {
            totalPoints += course.gpa * course.creditHours;
            totalCredits += course.creditHours;
        });

        if (totalCredits === 0) {
            setError('Please add at least one course with credit hours.');
            setCurrentGpa(null);
            setCgpa(null);
            return;
        }

        const gpa = totalPoints / totalCredits;
        setCurrentGpa(Number(gpa.toFixed(2)));

        // Calculate CGPA
        let totalGpaPoints = totalPoints;
        let totalGpaCredits = totalCredits;
        pastGpas.forEach(past => {
            totalGpaPoints += past.gpa * past.creditHours;
            totalGpaCredits += past.creditHours;
        });

        setCgpa(totalGpaCredits > 0 ? Number((totalGpaPoints / totalGpaCredits).toFixed(2)) : null);
    };

    const canSaveGpa = async () => {
        if (!user?.id) return false;
        const { data, error } = await supabase
            .from('semester_gpas')
            .select('semester')
            .eq('student_id', user.id);

        if (error) {
            setError('Failed to check GPA limit: ' + error.message);
            return false;
        }

        return data?.length < 8;
    };

    const saveGpa = async () => {
        if (!user?.id || !currentGpa) return;

        setSaving(true);
        try {
            const canSave = await canSaveGpa();
            if (!canSave) {
                setError('Maximum of 8 semesters reached. Delete old ones to save new.');
                return;
            }

            const { error } = await supabase
                .from('semester_gpas')
                .upsert({
                    student_id: user.id,
                    semester,
                    gpa: currentGpa,
                    credit_hours: currentCourses.reduce((sum, course) => sum + course.creditHours, 0),
                }, { onConflict: 'student_id,semester' });

            if (error) throw error;

            setError('');
            fetchPastGpas();
        } catch (err: any) {
            setError('Failed to save GPA: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    const deleteGpa = async (semesterToDelete: number) => {
        if (!user?.id) return;

        setDeleting(semesterToDelete);
        try {
            const { error } = await supabase
                .from('semester_gpas')
                .delete()
                .eq('student_id', user.id)
                .eq('semester', semesterToDelete);

            if (error) throw error;

            setError('');
            fetchPastGpas();
        } catch (err: any) {
            setError('Failed to delete GPA: ' + err.message);
        } finally {
            setDeleting(null);
        }
    };

    const handleCourseChange = (index: number, field: keyof Course, value: string | number) => {
        const newCourses = [...currentCourses];
        newCourses[index] = { ...newCourses[index], [field]: value };
        setCurrentCourses(newCourses);
    };

    const addCourse = () => {
        setCurrentCourses([...currentCourses, { courseName: '', gpa: 4.0, creditHours: 3 }]);
    };

    const removeCourse = (index: number) => {
        if (currentCourses.length <= 1) return;
        setCurrentCourses(currentCourses.filter((_, i) => i !== index));
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-bg-primary">
                <Loader className="h-8 w-8 animate-spin text-accent" />
            </div>
        );
    }

    if (!user?.id) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-bg-primary">
                <div className="text-center max-w-md p-6 bg-bg-secondary rounded-xl border border-bg-tertiary">
                    <h2 className="text-xl font-semibold text-text-primary mb-4">Authentication Required</h2>
                    <p className="text-text-secondary mb-6">Please sign in to access the GPA calculator</p>
                    <Link to="/login">
                        <Button variant="primary" className="w-full">
                            Sign In
                        </Button>
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-bg-primary py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto space-y-8">
                {/* Header */}
                <motion.div 
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-3"
                >
                    <Calculator className="h-8 w-8 text-accent" />
                    <h1 className="text-3xl font-bold text-text-primary">GPA Calculator</h1>
                </motion.div>

                {/* Error Message */}
                <AnimatePresence>
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="p-3 bg-status-error-bg text-status-error-text rounded-lg border border-status-error-hover"
                        >
                            {error}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Current Semester Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-bg-secondary backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-bg-tertiary"
                >
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-4 border-b border-bg-tertiary">
                        <h2 className="text-xl font-semibold text-text-primary mb-2 md:mb-0">
                            Semester {semester}
                        </h2>
                        <select
                            value={semester}
                            onChange={(e) => setSemester(Number(e.target.value))}
                            className="px-4 py-2 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-accent"
                        >
                            {[...Array(8)].map((_, i) => (
                                <option key={i + 1} value={i + 1}>Semester {i + 1}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-6">
                        {/* Course Inputs */}
                        {currentCourses.map((course, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
                            >
                                <div className="md:col-span-5">
                                    <label className="block text-sm font-medium text-text-secondary mb-1">
                                        Course Name
                                    </label>
                                    <input
                                        type="text"
                                        value={course.courseName}
                                        onChange={(e) => handleCourseChange(index, 'courseName', e.target.value)}
                                        className="w-full px-4 py-2 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-accent"
                                        placeholder="e.g. Computer Science 101"
                                    />
                                </div>

                                <div className="md:col-span-3">
                                    <label className="block text-sm font-medium text-text-secondary mb-1">
                                        Grade
                                    </label>
                                    <select
                                        value={course.gpa}
                                        onChange={(e) => handleCourseChange(index, 'gpa', Number(e.target.value))}
                                        className="w-full px-4 py-2 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-accent"
                                    >
                                        {gpaOptions.map(gpa => (
                                            <option key={gpa} value={gpa}>
                                                {gpa.toFixed(2)} ({getGradeLetter(gpa)})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-text-secondary mb-1">
                                        Credits
                                    </label>
                                    <input
                                        type="number"
                                        value={course.creditHours}
                                        onChange={(e) => handleCourseChange(index, 'creditHours', Number(e.target.value) || 1)}
                                        min="1"
                                        className="w-full px-4 py-2 rounded-lg border border-bg-tertiary bg-bg-primary text-text-primary focus:ring-2 focus:ring-accent focus:border-accent"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <Button
                                        onClick={() => removeCourse(index)}
                                        variant="danger"
                                        size="sm"
                                        className="w-full"
                                        disabled={currentCourses.length <= 1}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </motion.div>
                        ))}

                        <Button 
                            onClick={addCourse}
                            variant="ghost"
                            className="w-full border border-dashed border-bg-tertiary hover:border-accent"
                        >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Course
                        </Button>

                        {/* Action Buttons */}
                        <div className="mt-8 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Button 
                                    onClick={calculateGpa}
                                    variant="primary"
                                    className="w-full"
                                >
                                    Calculate GPA
                                </Button>
                                <Button 
                                    onClick={saveGpa}
                                    variant="secondary"
                                    className="w-full"
                                    disabled={!currentGpa}
                                >
                                    {saving ? (
                                        <Loader className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <>
                                            <Save className="h-4 w-4 mr-2" />
                                            Save Semester
                                        </>
                                    )}
                                </Button>
                            </div>

                            {/* Results */}
                            <AnimatePresence>
                                {(currentGpa || cgpa) && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="bg-bg-primary p-6 rounded-xl border border-bg-tertiary"
                                    >
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {currentGpa && (
                                                <div className="text-center p-4 bg-accent rounded-lg">
                                                    <p className="text-sm text-white">Semester GPA</p>
                                                    <p className="text-3xl font-bold text-white/80">
                                                        {currentGpa.toFixed(2)}
                                                    </p>
                                                </div>
                                            )}
                                            {cgpa && (
                                                <div className="text-center p-4 bg-accent rounded-lg">
                                                    <p className="text-sm text-white">Cumulative GPA</p>
                                                    <p className="text-3xl font-bold text-white/80">
                                                        {cgpa.toFixed(2)}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </motion.div>

                {/* Past Semesters */}
                {pastGpas.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="bg-bg-secondary backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-bg-tertiary"
                    >
                        <h2 className="text-xl font-semibold text-text-primary mb-6 pb-4 border-b border-bg-tertiary">
                            Past Semesters
                        </h2>
                        <div className="space-y-3">
                            {pastGpas.map((gpa) => (
                                <motion.div
                                    key={gpa.semester}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    whileHover={{ scale: 1.01 }}
                                    className="bg-bg-primary p-4 rounded-lg flex justify-between items-center border border-bg-tertiary"
                                >
                                    <div>
                                        <p className="text-text-primary font-medium">Semester {gpa.semester}</p>
                                        <p className="text-sm text-text-secondary">
                                            {gpa.creditHours} Credit Hours · GPA: {gpa.gpa.toFixed(2)} ({getGradeLetter(gpa.gpa)})
                                        </p>
                                    </div>
                                    <Button
                                        onClick={() => deleteGpa(gpa.semester)}
                                        variant="danger"
                                        size="sm"
                                        disabled={deleting === gpa.semester}
                                    >
                                        {deleting === gpa.semester ? (
                                            <Loader className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Trash2 className="h-4 w-4" />
                                        )}
                                    </Button>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </div>
        </div>
    );
};

// Helper function to convert GPA to letter grade
function getGradeLetter(gpa: number): string {
    if (gpa >= 3.66) return 'A';
    if (gpa >= 3.33) return 'A-';
    if (gpa >= 3.0) return 'B+';
    if (gpa >= 2.66) return 'B';
    if (gpa >= 2.33) return 'B-';
    if (gpa >= 2.0) return 'C+';
    if (gpa >= 1.66) return 'C';
    if (gpa >= 1.33) return 'C-';
    if (gpa >= 1.0) return 'D+';
    if (gpa >= 0.66) return 'D';
    return 'F';
}

export default GpaCalculator;