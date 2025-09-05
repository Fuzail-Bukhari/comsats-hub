import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, BookOpen, Trash2, Plus, AlertTriangle, X, Search, Save, FolderOpen } from 'lucide-react';
import Button from '../../components/ui/button';
import { useAuth } from '../../components/AuthContext';
import { supabase } from '../../lib/supabase';
import {
  SectionOption,
  CourseSelection,
  TimetableCell,
  Conflict,
  SavedTimetable
} from '../../interface/timetable.types';
import '../../api/timetableAPI'; // Initialize the API mock

const TimetableBuilder: React.FC = () => {
  const [courses, setCourses] = useState<string[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [faculties, setFaculties] = useState<string[]>([]);
  const [selectedFaculty, setSelectedFaculty] = useState<string>('');
  const [sectionOptions, setSectionOptions] = useState<SectionOption[]>([]);
  const [selectedSectionIndex, setSelectedSectionIndex] = useState<number>(-1);
  const [selectedCourses, setSelectedCourses] = useState<CourseSelection[]>([]);
  const [timetable, setTimetable] = useState<Record<string, Record<string, TimetableCell | null>>>({});
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [loading, setLoading] = useState(false);

  // Loading states for different operations
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [loadingFaculties, setLoadingFaculties] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);

  // UI states
  const [activeTab, setActiveTab] = useState<'builder' | 'timetable'>('builder');
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredCourses, setFilteredCourses] = useState<string[]>([]);
  const [courseInput, setCourseInput] = useState('');

  // Conflict resolution state
  const [showConflictDialog, setShowConflictDialog] = useState(false);
  const [currentConflicts, setCurrentConflicts] = useState<Conflict[]>([]);
  const [conflictResolutions, setConflictResolutions] = useState<Record<string, 'existing' | 'new'>>({});

  // Save timetable state
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [savedTimetables, setSavedTimetables] = useState<SavedTimetable[]>([]);
  const [timetableName, setTimetableName] = useState('');
  const [timetableDescription, setTimetableDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const { user } = useAuth();

  const timeSlots = [
    "09:00 to 10:30", "10:30 to 12:00", "12:00 to 13:30", "13:30 to 15:00",
    "15:00 to 16:30", "16:30 to 18:00", "18:00 to 19:30", "19:30 to 21:00"
  ];

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // Load courses on component mount
  useEffect(() => {
    loadCourses();
    initializeTimetable();
  }, []);

  // Filter courses based on search term
  useEffect(() => {
    if (searchTerm) {
      setFilteredCourses(
        courses.filter(course =>
          course.toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    } else {
      setFilteredCourses(courses);
    }
  }, [courses, searchTerm]);

  const loadCourses = async () => {
    try {
      setLoadingCourses(true);
      const response = await fetch('/api/timetable/courses');
      if (response.ok) {
        const coursesData = await response.json();
        setCourses(coursesData);
        setFilteredCourses(coursesData);
      }
    } catch (error) {
      console.error('Error loading courses:', error);
    } finally {
      setLoadingCourses(false);
    }
  };

  const initializeTimetable = () => {
    const newTimetable: Record<string, Record<string, TimetableCell | null>> = {};
    days.forEach(day => {
      newTimetable[day] = {};
      timeSlots.forEach(timeSlot => {
        newTimetable[day][timeSlot] = null;
      });
    });
    setTimetable(newTimetable);
  };

  const handleCourseSelect = async (courseName: string) => {
    setSelectedCourse(courseName);
    setCourseInput(courseName);
    setSelectedFaculty('');
    setSectionOptions([]);
    setSelectedSectionIndex(-1);

    if (!courseName) {
      setFaculties([]);
      return;
    }

    try {
      setLoadingFaculties(true);
      const response = await fetch(`/api/timetable/course-faculty/${encodeURIComponent(courseName)}`);
      if (response.ok) {
        const facultyData = await response.json();
        setFaculties(facultyData);
      }
    } catch (error) {
      console.error('Error loading faculties:', error);
    } finally {
      setLoadingFaculties(false);
    }
  };

  const handleFacultySelect = async (faculty: string) => {
    setSelectedFaculty(faculty);
    setSectionOptions([]);
    setSelectedSectionIndex(-1);

    if (!selectedCourse || !faculty) return;

    try {
      setLoadingSections(true);
      const response = await fetch(`/api/timetable/course-sections/${encodeURIComponent(selectedCourse)}/${encodeURIComponent(faculty)}`);
      if (response.ok) {
        const sectionsData = await response.json();
        setSectionOptions(sectionsData);
      }
    } catch (error) {
      console.error('Error loading sections:', error);
    } finally {
      setLoadingSections(false);
    }
  };

  const addCourse = () => {
    if (selectedSectionIndex < 0 || !sectionOptions[selectedSectionIndex]) return;

    const selectedSection = sectionOptions[selectedSectionIndex];

    // Add all time slots for this section
    selectedSection.time_slots.forEach(timeSlot => {
      const courseData: CourseSelection = {
        course_name: selectedCourse,
        selected_option: {
          faculty: selectedSection.faculty,
          day: timeSlot.day,
          time: timeSlot.time,
          room: timeSlot.room,
          program: selectedSection.program,
          section: selectedSection.section,
          class_identifier: selectedSection.class_identifier,
          time_slot: timeSlot.time_slot
        }
      };
      setSelectedCourses(prev => [...prev, courseData]);
    });

    // Reset form
    setSelectedCourse('');
    setSelectedFaculty('');
    setSectionOptions([]);
    setSelectedSectionIndex(-1);
    setSearchTerm('');
    setCourseInput('');
  };

  const removeCourseGroup = (courseName: string, section: string) => {
    setSelectedCourses(prev =>
      prev.filter(course =>
        !(course.course_name === courseName && course.selected_option.class_identifier === section)
      )
    );
  };

  const generateTimetable = async () => {
    if (selectedCourses.length === 0) {
      initializeTimetable();
      setConflicts([]);
      return;
    }

    try {
      const response = await fetch('/api/timetable/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          courses: selectedCourses
        })
      });

      if (response.ok) {
        const result = await response.json();
        setTimetable(result.timetable);
        setConflicts(result.conflicts);

        // Show conflict dialog if there are conflicts
        if (result.conflicts.length > 0) {
          setCurrentConflicts(result.conflicts);
          setShowConflictDialog(true);
          // Group conflicts by course and initialize resolutions
          const courseConflicts = new Set<string>();
          result.conflicts.forEach((conflict: Conflict) => {
            // Find the course name for the new conflicting course
            const conflictingCourse = selectedCourses.find(course =>
              course.selected_option.faculty === conflict.new.faculty &&
              course.selected_option.day === conflict.new.day &&
              course.selected_option.time === conflict.new.time &&
              course.selected_option.class_identifier === conflict.new.class_identifier
            );
            if (conflictingCourse) {
              courseConflicts.add(conflictingCourse.course_name);
            }
          });

          // Initialize conflict resolutions with 'existing' as default (per course)
          const initialResolutions: Record<string, 'existing' | 'new'> = {};
          courseConflicts.forEach((courseName) => {
            initialResolutions[courseName] = 'existing';
          });
          setConflictResolutions(initialResolutions);
        }
      }
    } catch (error) {
      console.error('Error generating timetable:', error);
    }
  };

  // Handle conflict resolution (now per course, not per time slot)
  const handleConflictResolution = (courseName: string, choice: 'existing' | 'new') => {
    setConflictResolutions(prev => ({
      ...prev,
      [courseName]: choice
    }));
  };

  // Apply conflict resolutions and regenerate timetable
  const applyConflictResolutions = async () => {
    let updatedCourses = [...selectedCourses];

    // Process each course that has conflicts
    const conflictedCourses = getConflictedCourses();

    conflictedCourses.forEach(courseGroup => {
      const resolution = conflictResolutions[courseGroup.courseName];

      if (resolution === 'existing') {
        // Remove the new conflicting course completely
        updatedCourses = updatedCourses.filter(course => {
          // Remove all instances of the new conflicting course
          return !(course.course_name === courseGroup.courseName &&
            course.selected_option.faculty === courseGroup.newCourseInfo.faculty &&
            course.selected_option.class_identifier === courseGroup.newCourseInfo.class_identifier);
        });
      } else if (resolution === 'new') {
        // Remove ALL time slots of ALL existing courses that conflict with the new course
        // Since courses are grouped by course name + faculty, we need to remove entire groups

        // Get all existing course-faculty combinations that conflict with this new course
        courseGroup.existingCourses.forEach(courseId => {
          const [courseName, faculty] = courseId.split('|');
          updatedCourses = updatedCourses.filter(course => {
            // Remove ALL slots of this specific course-faculty combination
            return !(course.course_name === courseName &&
              course.selected_option.faculty === faculty);
          });
        });

        // The new course is already in selectedCourses, so we keep it
      }
    });

    // Update selected courses first
    setSelectedCourses(updatedCourses);
    setShowConflictDialog(false);
    setCurrentConflicts([]);
    setConflictResolutions({});

    // Generate timetable with updated courses and check for new conflicts
    try {
      const response = await fetch('/api/timetable/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          courses: updatedCourses
        })
      });

      if (response.ok) {
        const result = await response.json();
        setTimetable(result.timetable);
        setConflicts(result.conflicts);

        // If there are still conflicts after resolution, show the dialog again
        if (result.conflicts.length > 0) {
          setCurrentConflicts(result.conflicts);
          setShowConflictDialog(true);
          // Group new conflicts by course and initialize resolutions
          const courseConflicts = new Set<string>();
          result.conflicts.forEach((conflict: Conflict) => {
            const conflictingCourse = updatedCourses.find(course =>
              course.selected_option.faculty === conflict.new.faculty &&
              course.selected_option.day === conflict.new.day &&
              course.selected_option.time === conflict.new.time &&
              course.selected_option.class_identifier === conflict.new.class_identifier
            );
            if (conflictingCourse) {
              courseConflicts.add(conflictingCourse.course_name);
            }
          });

          const initialResolutions: Record<string, 'existing' | 'new'> = {};
          courseConflicts.forEach((courseName) => {
            initialResolutions[courseName] = 'existing';
          });
          setConflictResolutions(initialResolutions);
        }
      }
    } catch (error) {
      console.error('Error generating timetable after conflict resolution:', error);
    }
  };

  // Group conflicts by course for better UX
  const getConflictedCourses = () => {
    const courseGroups = new Map<string, {
      courseName: string;
      conflicts: Conflict[];
      existingCourses: Set<string>; // All existing courses that conflict with this new course
      newCourseInfo: any;
    }>();

    currentConflicts.forEach(conflict => {
      // Find the course name for the new conflicting course
      const conflictingCourse = selectedCourses.find(course =>
        course.selected_option.faculty === conflict.new.faculty &&
        course.selected_option.day === conflict.new.day &&
        course.selected_option.time === conflict.new.time &&
        course.selected_option.class_identifier === conflict.new.class_identifier
      );

      if (conflictingCourse) {
        const courseName = conflictingCourse.course_name;
        if (!courseGroups.has(courseName)) {
          courseGroups.set(courseName, {
            courseName,
            conflicts: [],
            existingCourses: new Set<string>(),
            newCourseInfo: conflictingCourse.selected_option
          });
        }

        const group = courseGroups.get(courseName)!;
        group.conflicts.push(conflict);

        // Track all existing courses that conflict with this new course
        const existingCourseId = `${conflict.existing.course_name}|${conflict.existing.faculty}`;
        group.existingCourses.add(existingCourseId);
      }
    });

    return Array.from(courseGroups.values());
  };

  // Auto-generate timetable when courses change
  useEffect(() => {
    // Only auto-generate if we're not currently showing the conflict dialog
    if (!showConflictDialog) {
      generateTimetable();
    }
  }, [selectedCourses, showConflictDialog]);

  // Group selected courses by course name and section for display
  const groupedCourses = selectedCourses.reduce((acc, course) => {
    const key = `${course.course_name}-${course.selected_option.class_identifier}`;
    if (!acc[key]) {
      acc[key] = {
        course_name: course.course_name,
        faculty: course.selected_option.faculty,
        section: course.selected_option.class_identifier,
        time_slots: []
      };
    }
    acc[key].time_slots.push({
      day: course.selected_option.day,
      time: course.selected_option.time,
      room: course.selected_option.room
    });
    return acc;
  }, {} as Record<string, any>);

  // Helper to compare timetable cells
  const isSameCell = (a: TimetableCell | null, b: TimetableCell | null) => {
    if (!a || !b) return false;
    return (
      a.course_name === b.course_name &&
      a.faculty === b.faculty &&
      a.room === b.room &&
      a.section === b.section
    );
  };

  // Render a row for a specific day with merged consecutive identical cells across time slots
  const renderDayRow = (day: string) => {
    const tds: React.ReactNode[] = [];
    let i = 0;
    while (i < timeSlots.length) {
      const ts = timeSlots[i];
      const cell = timetable[day]?.[ts] ?? null;
      // Count how many consecutive slots share identical non-null data
      let span = 1;
      if (cell) {
        let j = i + 1;
        while (j < timeSlots.length && isSameCell(cell, timetable[day]?.[timeSlots[j]] ?? null)) {
          span++;
          j++;
        }
      }

      tds.push(
        <td
          key={`${day}-${ts}`}
          colSpan={span}
          className={`p-2 text-center border-b border-r border-bg-tertiary min-h-[80px] transition-colors duration-300 ${
            cell ? 'bg-blue-50 dark:bg-blue-950 dark:bg-opacity-50 border-l-4 border-l-accent' : ''
          }`}
        >
          {cell && (
            <div className="text-xs p-2">
              <div className="font-medium text-accent">{cell.course_name}</div>
              <div className="text-text-primary mt-1">{cell.faculty}</div>
              <div className="text-text-primary">{cell.room}</div>
              <div className="text-xs text-text-secondary">{cell.section}</div>
            </div>
          )}
        </td>
      );

      i += Math.max(1, span);
    }
    return tds;
  };

  // Load saved timetables from database
  const loadSavedTimetables = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('saved_timetables')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setSavedTimetables(data || []);
    } catch (error) {
      console.error('Error loading saved timetables:', error);
    } finally {
      setLoading(false);
    }
  };

  // Save current timetable to database
  const saveTimetable = async () => {
    if (!user || !timetableName.trim()) return;

    try {
      setSaving(true);
      const { error } = await supabase
        .from('saved_timetables')
        .insert({
          user_id: user.id,
          name: timetableName.trim(),
          description: timetableDescription.trim() || null,
          selected_courses: selectedCourses,
          timetable_data: timetable,
          is_default: false
        });

      if (error) throw error;

      // Reset form and close dialog
      setTimetableName('');
      setTimetableDescription('');
      setShowSaveDialog(false);

      // Reload saved timetables
      loadSavedTimetables();
    } catch (error) {
      console.error('Error saving timetable:', error);
      alert('Failed to save timetable. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Load a saved timetable
  const loadTimetable = async (savedTimetable: SavedTimetable) => {
    try {
      setSelectedCourses(savedTimetable.selected_courses);
      setTimetable(savedTimetable.timetable_data);
      setShowLoadDialog(false);
      setConflicts([]); // Clear conflicts since this is a saved working timetable
    } catch (error) {
      console.error('Error loading timetable:', error);
      alert('Failed to load timetable. Please try again.');
    }
  };

  // Delete a saved timetable
  const deleteSavedTimetable = async (id: string) => {
    if (!confirm('Are you sure you want to delete this timetable?')) return;

    try {
      const { error } = await supabase
        .from('saved_timetables')
        .delete()
        .eq('id', id);

      if (error) throw error;

      // Reload saved timetables
      loadSavedTimetables();
    } catch (error) {
      console.error('Error deleting timetable:', error);
      alert('Failed to delete timetable. Please try again.');
    }
  };

  // Load saved timetables when user is available
  useEffect(() => {
    if (user) {
      loadSavedTimetables();
    }
  }, [user]);

  return (
    <div className="min-h-screen bg-bg-primary py-8 px-4 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <Calendar className="h-8 w-8 text-accent" />
            <h1 className="text-3xl sm:text-4xl font-bold text-text-primary">
              Timetable Builder
            </h1>
          </div>
          <p className="text-text-secondary max-w-2xl mx-auto">
            Create your personalized timetable by selecting courses, faculty, and sections for irregular students
          </p>
        </motion.div>

        {/* Tab Navigation */}
        <div className="flex border-b border-bg-quaternary mb-8">
          <button
            className={`py-3 px-6 font-medium text-sm rounded-t-lg transition-colors duration-300 ${activeTab === 'builder'
                ? 'bg-bg-primary border-t border-l border-r border-bg-quaternary text-accent'
                : 'text-text-midgray hover:text-text-primary'
              }`}
            onClick={() => setActiveTab('builder')}
          >
            <BookOpen className="h-4 w-4 inline mr-2" />
            Course Builder
          </button>
          <button
            className={`py-3 px-6 font-medium text-sm rounded-t-lg transition-colors duration-300 ${activeTab === 'timetable'
                ? 'bg-bg-primary border-t border-l border-r border-bg-quaternary text-accent'
                : 'text-text-midgray hover:text-text-primary'
              }`}
            onClick={() => setActiveTab('timetable')}
          >
            <Clock className="h-4 w-4 inline mr-2" />
            Timetable View
          </button>
        </div>

        <div className={`grid grid-cols-1 ${activeTab === 'builder' ? 'lg:grid-cols-4' : ''} gap-8`}>
          {/* Course Selection Panel */}
          {activeTab === 'builder' && (
            <div className="lg:col-span-1">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-bg-primary rounded-xl shadow-sm border border-bg-quaternary p-6 sticky top-4 transition-colors duration-300"
              >
                <h3 className="text-lg font-semibold text-text-primary mb-6 flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-accent" />
                  Course Selection
                </h3>
                {/* Course Search + Select combined */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-text-primary mb-2">
                      1. Search and Select Course
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-text-midgray" />
                      <input
                        type="text"
                        list="courses-list"
                        placeholder={loadingCourses ? 'Loading courses...' : 'Type to search…'}
                        value={searchTerm}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSearchTerm(val);
                          if (courses.includes(val)) {
                            handleCourseSelect(val);
                          } else {
                            setSelectedCourse('');
                          }
                        }}
                        disabled={loadingCourses}
                        className="w-full pl-10 pr-4 py-2 bg-bg-primary border border-bg-tertiary rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent text-text-primary transition-colors duration-300"
                      />
                      <datalist id="courses-list">
                        {filteredCourses.map((course) => (
                          <option key={course} value={course} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  {selectedCourse && (
                    <div>
                      <label className="block text-sm font-medium text-text-primary mb-2">
                        2. Select Faculty
                      </label>
                      <div className="relative">
                        <select
                          value={selectedFaculty}
                          onChange={(e) => handleFacultySelect(e.target.value)}
                          className="w-full px-3 py-2 bg-bg-primary border border-bg-tertiary rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent text-text-primary appearance-none transition-colors duration-300"
                          disabled={loadingFaculties}
                        >
                          <option value="">
                            {loadingFaculties ? "Loading faculties..." : "Choose a faculty..."}
                          </option>
                          {faculties.map(faculty => (
                            <option key={faculty} value={faculty}>{faculty}</option>
                          ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-text-midgray">
                          <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedFaculty && sectionOptions.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-text-primary mb-2">
                        3. Select Section
                      </label>
                      <div className="relative">
                        <select
                          value={selectedSectionIndex}
                          onChange={(e) => setSelectedSectionIndex(parseInt(e.target.value))}
                          className="w-full px-3 py-2 bg-bg-primary border border-bg-tertiary rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent text-text-primary appearance-none transition-colors duration-300"
                          disabled={loadingSections}
                        >
                          <option value={-1}>
                            {loadingSections ? "Loading sections..." : "Choose a section..."}
                          </option>
                          {sectionOptions.map((option, index) => (
                            <option key={index} value={index}>
                              {option.section} ({option.time_slots.length} time slots)
                            </option>
                          ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-text-midgray">
                          <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>

                      {selectedSectionIndex >= 0 && (
                        <div className="mt-3 p-3 bg-bg-secondary rounded-lg transition-colors duration-300">
                          <p className="text-sm font-medium text-text-primary mb-2">Time slots:</p>
                          <div className="space-y-1">
                            {sectionOptions[selectedSectionIndex].time_slots.map((slot, idx) => (
                              <div key={idx} className="text-xs bg-accent-transparent text-accent px-2 py-1 rounded">
                                {slot.day} {slot.time} ({slot.room})
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <Button
                    onClick={addCourse}
                    disabled={selectedSectionIndex < 0}
                    className="w-full bg-accent hover:bg-accent-hover text-text-tertiary transition-colors duration-300"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Course
                  </Button>
                </div>

                {/* Selected Courses */}
                {Object.keys(groupedCourses).length > 0 && (
                  <div className="mt-6 pt-6 border-t border-bg-quaternary">
                    <h4 className="text-sm font-medium text-text-primary mb-3">Selected Courses:</h4>
                    <div className="space-y-3 max-h-80 overflow-y-auto">
                      {Object.values(groupedCourses).map((group: any, index) => (
                        <div key={index} className="bg-bg-secondary rounded-lg p-3 border border-bg-quaternary transition-colors duration-300">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <p className="font-medium text-text-primary text-sm">{group.course_name}</p>
                              <p className="text-xs text-text-secondary">{group.faculty}</p>
                              <p className="text-xs text-text-secondary">{group.section}</p>
                            </div>
                            <button
                              onClick={() => removeCourseGroup(group.course_name, group.section)}
                              className="text-status-error-text hover:text-status-error-hover p-1 transition-colors duration-300"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="space-y-1">
                            {group.time_slots.map((slot: any, idx: number) => (
                              <div key={idx} className="text-xs bg-accent-transparent text-accent px-2 py-1 rounded">
                                {slot.day} {slot.time}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          )}

          {/* Timetable Display */}
          <div className={activeTab === 'builder' ? 'lg:col-span-3' : ''}>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-bg-primary rounded-xl shadow-sm border border-bg-quaternary p-6 transition-colors duration-300"
            >
              {activeTab === 'builder' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-text-primary flex items-center gap-2 mb-4 sm:mb-0">
                    <Clock className="h-5 w-5 text-accent" />
                    Your Custom Timetable
                  </h3>

                  {user && (
                    <div className="flex gap-2">
                      {selectedCourses.length > 0 && (
                        <Button
                          onClick={() => setShowSaveDialog(true)}
                          className="bg-status-success-bg hover:bg-status-success-hover text-status-success-text transition-colors duration-300"
                        >
                          <Save className="h-4 w-4 mr-2" />
                          Save Timetable
                        </Button>
                      )}
                      <Button
                        onClick={() => {
                          setShowLoadDialog(true);
                          loadSavedTimetables();
                        }}
                        className="bg-accent hover:bg-accent-hover text-text-tertiary transition-colors duration-300"
                      >
                        <FolderOpen className="h-4 w-4 mr-2" />
                        Load Timetable
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Conflicts Alert */}
              {activeTab === 'builder' && conflicts.length > 0 && (
                <div className="mb-6 p-4 bg-status-error-bg border border-status-error-hover rounded-lg transition-colors duration-300">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-status-error-text">
                      <AlertTriangle className="h-5 w-5" />
                      <h4 className="font-medium">Schedule Conflicts Detected!</h4>
                    </div>
                    <Button
                      onClick={() => {
                        setCurrentConflicts(conflicts);
                        setShowConflictDialog(true);
                        // Group conflicts by course and initialize resolutions
                        const courseConflicts = new Set<string>();
                        conflicts.forEach((conflict: Conflict) => {
                          // Find the course name for the new conflicting course
                          const conflictingCourse = selectedCourses.find(course =>
                            course.selected_option.faculty === conflict.new.faculty &&
                            course.selected_option.day === conflict.new.day &&
                            course.selected_option.time === conflict.new.time &&
                            course.selected_option.class_identifier === conflict.new.class_identifier
                          );
                          if (conflictingCourse) {
                            courseConflicts.add(conflictingCourse.course_name);
                          }
                        });

                        // Initialize conflict resolutions with 'existing' as default (per course)
                        const initialResolutions: Record<string, 'existing' | 'new'> = {};
                        courseConflicts.forEach((courseName) => {
                          initialResolutions[courseName] = 'existing';
                        });
                        setConflictResolutions(initialResolutions);
                      }}
                      className="bg-status-error-hover hover:bg-status-error-text text-text-tertiary text-sm px-3 py-1 transition-colors duration-300"
                    >
                      Resolve Conflicts
                    </Button>
                  </div>
                  <div className="mt-2 space-y-1">
                    {conflicts.map((conflict, index) => (
                      <p key={index} className="text-sm text-status-error-text">
                        {conflict.time_slot}: {conflict.existing.course_name} vs New Course
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Timetable Grid (Days as rows, Time Slots as columns) */}
              <div className="overflow-x-auto rounded-lg border border-bg-quaternary">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className="bg-accent text-text-tertiary p-3 text-sm font-medium text-left min-w-[120px]">
                        Day/Time
                      </th>
                      {timeSlots.map((time) => (
                        <th key={time} className="bg-accent text-text-tertiary p-3 text-sm font-medium text-center min-w-[140px]">
                          {time}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {days.map((day) => (
                      <tr key={day} className="even:bg-bg-secondary transition-colors duration-300">
                        <td className="p-3 text-sm text-text-primary font-medium border-b border-r border-bg-quaternary min-w-[120px]">
                          {day}
                        </td>
                        {renderDayRow(day)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Conflict Resolution Dialog */}
        <AnimatePresence>
          {activeTab === 'builder' && showConflictDialog && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-bg-primary rounded-xl shadow-xl border border-bg-quaternary p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto transition-colors duration-300"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-semibold text-text-primary flex items-center gap-2">
                    <AlertTriangle className="h-6 w-6 text-status-error-text" />
                    Resolve Schedule Conflicts
                  </h3>
                  <button
                    onClick={() => setShowConflictDialog(false)}
                    className="text-text-midgray hover:text-text-primary transition-colors duration-300"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                <p className="text-text-secondary mb-6">
                  Some courses have conflicting time slots with existing courses. Choose which course to keep for each conflict.
                  <strong className="block mt-1">Note:</strong> Choosing a course will affect all its time slots.
                </p>

                <div className="space-y-6">
                  {getConflictedCourses().map((courseGroup, index) => (
                    <div key={index} className="bg-bg-secondary rounded-lg p-4 border border-bg-quaternary transition-colors duration-300">
                      <h4 className="font-medium text-text-primary mb-2">
                        Course Conflict: {courseGroup.courseName}
                      </h4>
                      <p className="text-sm text-text-secondary mb-4">
                        {courseGroup.conflicts.length} time slot(s) conflicting with {Array.from(courseGroup.existingCourses).map(id => id.split('|')[0]).join(', ')}
                      </p>

                      {/* Show conflicting time slots */}
                      <div className="mb-4 p-3 bg-status-warning-bg rounded-lg transition-colors duration-300">
                        <p className="text-sm font-medium text-status-warning-text mb-2">Conflicting time slots:</p>
                        <div className="space-y-1">
                          {courseGroup.conflicts.map((conflict, idx) => (
                            <div key={idx} className="text-xs text-status-warning-text">
                              {conflict.time_slot}: {conflict.existing.course_name} (Existing) vs {courseGroup.courseName} (New)
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        {/* Keep Existing Course Option */}
                        <label className="flex items-start gap-3 p-3 rounded-lg border border-bg-tertiary cursor-pointer hover:bg-bg-tertiary transition-colors duration-300">
                          <input
                            type="radio"
                            name={`course-conflict-${index}`}
                            value="existing"
                            checked={conflictResolutions[courseGroup.courseName] === 'existing'}
                            onChange={() => handleConflictResolution(courseGroup.courseName, 'existing')}
                            className="mt-1 text-accent focus:ring-accent"
                          />
                          <div className="flex-1">
                            <div className="font-medium text-status-success-text">
                              Keep Existing Courses: {Array.from(courseGroup.existingCourses).map(id => id.split('|')[0]).join(', ')}
                            </div>
                            <div className="text-sm text-text-secondary">
                              Remove all {courseGroup.courseName} time slots
                            </div>
                          </div>
                        </label>

                        {/* Keep New Course Option */}
                        <label className="flex items-start gap-3 p-3 rounded-lg border border-bg-tertiary cursor-pointer hover:bg-bg-tertiary transition-colors duration-300">
                          <input
                            type="radio"
                            name={`course-conflict-${index}`}
                            value="new"
                            checked={conflictResolutions[courseGroup.courseName] === 'new'}
                            onChange={() => handleConflictResolution(courseGroup.courseName, 'new')}
                            className="mt-1 text-accent focus:ring-accent"
                          />
                          <div className="flex-1">
                            <div className="font-medium text-accent">
                              Keep New Course: {courseGroup.courseName}
                            </div>
                            <div className="text-sm text-text-secondary">
                              Faculty: {courseGroup.newCourseInfo.faculty} | Section: {courseGroup.newCourseInfo.class_identifier}
                            </div>
                            <div className="text-xs text-text-tertiary mt-1">
                              This will completely remove all existing conflicting courses: {Array.from(courseGroup.existingCourses).map(id => id.split('|')[0]).join(', ')}
                            </div>
                          </div>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3 mt-6">
                  <Button
                    onClick={() => {
                      setShowConflictDialog(false);
                      setCurrentConflicts([]);
                      setConflictResolutions({});
                      // Remove the conflicting course(s) that were just added
                      const conflictedCourses = getConflictedCourses();
                      let coursesToRemove: string[] = [];
                      conflictedCourses.forEach(courseGroup => {
                        coursesToRemove.push(courseGroup.courseName);
                      });

                      if (coursesToRemove.length > 0) {
                        setSelectedCourses(prev =>
                          prev.filter(course => !coursesToRemove.includes(course.course_name))
                        );
                      }
                    }}
                    className="flex-1 bg-gray-500 hover:bg-gray-600 text-white"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={applyConflictResolutions}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  >
                    Apply Resolutions
                  </Button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Save Timetable Dialog */}
        <AnimatePresence>
          {showSaveDialog && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-bg-primary rounded-xl shadow-xl border border-bg-quaternary p-6 max-w-md w-full transition-colors duration-300"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-semibold text-text-primary flex items-center gap-2">
                    <Save className="h-6 w-6 text-status-success-text" />
                    Save Timetable
                  </h3>
                  <button
                    onClick={() => setShowSaveDialog(false)}
                    className="text-text-midgray hover:text-text-primary transition-colors duration-300"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-text-primary mb-2">
                      Timetable Name *
                    </label>
                    <input
                      type="text"
                      value={timetableName}
                      onChange={(e) => setTimetableName(e.target.value)}
                      placeholder="Enter a name for your timetable"
                      className="w-full px-3 py-2 border border-bg-tertiary rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-bg-primary text-text-primary transition-colors duration-300"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-text-primary mb-2">
                      Description (Optional)
                    </label>
                    <textarea
                      value={timetableDescription}
                      onChange={(e) => setTimetableDescription(e.target.value)}
                      placeholder="Add a description for your timetable"
                      rows={3}
                      className="w-full px-3 py-2 border border-bg-tertiary rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-bg-primary text-text-primary transition-colors duration-300"
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <Button
                    onClick={() => setShowSaveDialog(false)}
                    className="flex-1 bg-bg-tertiary hover:bg-bg-quaternary text-text-primary transition-colors duration-300"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={saveTimetable}
                    disabled={!timetableName.trim() || saving}
                    className="flex-1 bg-status-success-bg hover:bg-status-success-hover text-status-success-text disabled:opacity-50 transition-colors duration-300"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </Button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Load Timetable Dialog */}
        <AnimatePresence>
          {showLoadDialog && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-bg-primary rounded-xl shadow-xl border border-bg-quaternary p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto transition-colors duration-300"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-semibold text-text-primary flex items-center gap-2">
                    <FolderOpen className="h-6 w-6 text-accent" />
                    Load Saved Timetable
                  </h3>
                  <button
                    onClick={() => setShowLoadDialog(false)}
                    className="text-text-midgray hover:text-text-primary transition-colors duration-300"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                {loading ? (
                  <div className="text-center py-8">
                    <div className="text-text-secondary">Loading saved timetables...</div>
                  </div>
                ) : savedTimetables.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-text-secondary mb-4">No saved timetables found.</div>
                    <Button
                      onClick={() => setShowLoadDialog(false)}
                      className="bg-accent hover:bg-accent-hover text-text-tertiary transition-colors duration-300"
                    >
                      Create Your First Timetable
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {savedTimetables.map((savedTimetable) => (
                      <div key={savedTimetable.id} className="bg-bg-secondary rounded-lg p-4 border border-bg-quaternary transition-colors duration-300">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <h4 className="font-medium text-text-primary">{savedTimetable.name}</h4>
                            {savedTimetable.description && (
                              <p className="text-sm text-text-secondary mt-1">{savedTimetable.description}</p>
                            )}
                            <div className="text-xs text-text-secondary mt-2">
                              <div>{Array.from(new Set(savedTimetable.selected_courses.map(c => c.course_name))).length} courses</div>
                              <div>Updated: {new Date(savedTimetable.updated_at).toLocaleDateString()}</div>
                            </div>
                          </div>

                          <div className="flex gap-2 ml-4">
                            <Button
                              onClick={() => loadTimetable(savedTimetable)}
                              className="bg-accent hover:bg-accent-hover text-text-tertiary text-sm px-3 py-1 transition-colors duration-300"
                            >
                              Load
                            </Button>
                            <button
                              onClick={() => deleteSavedTimetable(savedTimetable.id)}
                              className="text-status-error-text hover:text-status-error-hover p-1 transition-colors duration-300"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="text-xs text-text-secondary">
                          <strong>Courses:</strong> {Array.from(new Set(savedTimetable.selected_courses.map(c => c.course_name))).join(', ')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end mt-6">
                  <Button
                    onClick={() => setShowLoadDialog(false)}
                    className="bg-bg-tertiary hover:bg-bg-quaternary text-text-primary transition-colors duration-300"
                  >
                    Close
                  </Button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default TimetableBuilder;