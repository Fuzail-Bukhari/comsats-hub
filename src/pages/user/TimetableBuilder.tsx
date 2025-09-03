import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, BookOpen, Trash2, Plus, AlertTriangle, X } from 'lucide-react';
import Button from '../../components/ui/button';
import { 
  SectionOption, 
  CourseSelection, 
  TimetableCell, 
  Conflict 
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
  
  // Conflict resolution state
  const [showConflictDialog, setShowConflictDialog] = useState(false);
  const [currentConflicts, setCurrentConflicts] = useState<Conflict[]>([]);
  const [conflictResolutions, setConflictResolutions] = useState<Record<string, 'existing' | 'new'>>({});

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

  const loadCourses = async () => {
    try {
      setLoadingCourses(true);
      const response = await fetch('/api/timetable/courses');
      if (response.ok) {
        const coursesData = await response.json();
        setCourses(coursesData);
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

  return (
    <div className="min-h-screen bg-bg-primary py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 text-center"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <Calendar className="h-8 w-8 text-indigo-600" />
            <h1 className="text-3xl sm:text-4xl font-bold text-text-primary">
              Timetable Builder
            </h1>
          </div>
          <p className="text-text-secondary max-w-2xl mx-auto">
            Create your personalized timetable by selecting courses, faculty, and sections for irregular students
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Course Selection Panel */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-bg-secondary rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 sticky top-4"
            >
              <h3 className="text-lg font-semibold text-text-primary mb-6 flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Course Selection
              </h3>

              {/* Course Selection */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">
                    1. Select Course
                  </label>
                  <select
                    value={selectedCourse}
                    onChange={(e) => handleCourseSelect(e.target.value)}
                    className="w-full px-3 py-2 bg-bg-primary border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-text-primary"
                    disabled={loadingCourses}
                  >
                    <option value="">
                      {loadingCourses ? "Loading courses..." : "Choose a course..."}
                    </option>
                    {courses.map(course => (
                      <option key={course} value={course}>{course}</option>
                    ))}
                  </select>
                </div>

                {selectedCourse && (
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-2">
                      2. Select Faculty
                    </label>
                    <select
                      value={selectedFaculty}
                      onChange={(e) => handleFacultySelect(e.target.value)}
                      className="w-full px-3 py-2 bg-bg-primary border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-text-primary"
                      disabled={loadingFaculties}
                    >
                      <option value="">
                        {loadingFaculties ? "Loading faculties..." : "Choose a faculty..."}
                      </option>
                      {faculties.map(faculty => (
                        <option key={faculty} value={faculty}>{faculty}</option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedFaculty && sectionOptions.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-2">
                      3. Select Section
                    </label>
                    <select
                      value={selectedSectionIndex}
                      onChange={(e) => setSelectedSectionIndex(parseInt(e.target.value))}
                      className="w-full px-3 py-2 bg-bg-primary border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-text-primary"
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
                    
                    {selectedSectionIndex >= 0 && (
                      <div className="mt-3 p-3 bg-bg-primary rounded-lg">
                        <p className="text-sm font-medium text-text-secondary mb-2">Time slots:</p>
                        <div className="space-y-1">
                          {sectionOptions[selectedSectionIndex].time_slots.map((slot, idx) => (
                            <div key={idx} className="text-xs bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-300 px-2 py-1 rounded">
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
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Course
                </Button>
              </div>

              {/* Selected Courses */}
              {Object.keys(groupedCourses).length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <h4 className="text-sm font-medium text-text-secondary mb-3">Selected Courses:</h4>
                  <div className="space-y-3">
                    {Object.values(groupedCourses).map((group: any, index) => (
                      <div key={index} className="bg-bg-primary rounded-lg p-3 border border-gray-200 dark:border-gray-700">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-medium text-text-primary text-sm">{group.course_name}</p>
                            <p className="text-xs text-text-secondary">{group.faculty}</p>
                            <p className="text-xs text-text-secondary">{group.section}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeCourseGroup(group.course_name, group.section)}
                            className="text-red-500 hover:text-red-700 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="space-y-1">
                          {group.time_slots.map((slot: any, idx: number) => (
                            <div key={idx} className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 px-2 py-1 rounded">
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

          {/* Timetable Display */}
          <div className="lg:col-span-3">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-bg-secondary rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6"
            >
              <h3 className="text-lg font-semibold text-text-primary mb-6 flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Your Custom Timetable
              </h3>

              {/* Conflicts Alert */}
              {conflicts.length > 0 && (
                <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-red-800 dark:text-red-300">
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
                      className="bg-red-600 hover:bg-red-700 text-white text-sm px-3 py-1"
                    >
                      Resolve Conflicts
                    </Button>
                  </div>
                  <div className="mt-2 space-y-1">
                    {conflicts.map((conflict, index) => (
                      <p key={index} className="text-sm text-red-700 dark:text-red-400">
                        {conflict.time_slot}: {conflict.existing.course_name} vs New Course
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Timetable Grid */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-gray-300 dark:border-gray-600">
                  <thead>
                    <tr>
                      <th className="border border-gray-300 dark:border-gray-600 bg-indigo-600 text-white p-3 text-sm font-medium">
                        Day
                      </th>
                      <th className="border border-gray-300 dark:border-gray-600 bg-indigo-600 text-white p-3 text-sm font-medium min-w-[120px]">09:00 to 10:30</th>
                      <th className="border border-gray-300 dark:border-gray-600 bg-indigo-600 text-white p-3 text-sm font-medium min-w-[120px]">10:30 to 12:00</th>
                      <th className="border border-gray-300 dark:border-gray-600 bg-indigo-600 text-white p-3 text-sm font-medium min-w-[120px]">12:00 to 13:30</th>
                      <th className="border border-gray-300 dark:border-gray-600 bg-indigo-600 text-white p-3 text-sm font-medium min-w-[120px]">13:30 to 15:00</th>
                      <th className="border border-gray-300 dark:border-gray-600 bg-indigo-600 text-white p-3 text-sm font-medium min-w-[120px]">15:00 to 16:30</th>
                      <th className="border border-gray-300 dark:border-gray-600 bg-indigo-600 text-white p-3 text-sm font-medium min-w-[120px]">16:30 to 18:00</th>
                      <th className="border border-gray-300 dark:border-gray-600 bg-indigo-600 text-white p-3 text-sm font-medium min-w-[120px]">18:00 to 19:30</th>
                      <th className="border border-gray-300 dark:border-gray-600 bg-indigo-600 text-white p-3 text-sm font-medium min-w-[120px]">19:30 to 21:00</th>
                    </tr>
                  </thead>
                  <tbody>
                    {days.map(day => (
                      <tr key={day}>
                        <td className="border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 p-3 font-medium text-text-primary text-sm">
                          {day}
                        </td>
                        {timeSlots.map(timeSlot => {
                          const courseData = timetable[day]?.[timeSlot];
                          return (
                            <td key={timeSlot} className={`border border-gray-300 dark:border-gray-600 p-2 text-center min-h-[80px] ${
                              courseData 
                                ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-l-blue-500' 
                                : 'bg-bg-primary'
                            }`}>
                              {courseData && (
                                <div className="text-xs">
                                  <div className="font-medium text-blue-800 dark:text-blue-300">
                                    {courseData.course_name}
                                  </div>
                                  <div className="text-gray-600 dark:text-gray-400 mt-1">
                                    {courseData.faculty}
                                  </div>
                                  <div className="text-gray-600 dark:text-gray-400">
                                    {courseData.room}
                                  </div>
                                  <div className="text-xs text-gray-500 dark:text-gray-500">
                                    {courseData.section}
                                  </div>
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Conflict Resolution Dialog */}
        {showConflictDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-bg-secondary rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-text-primary flex items-center gap-2">
                  <AlertTriangle className="h-6 w-6 text-red-500" />
                  Resolve Schedule Conflicts
                </h3>
                <button
                  onClick={() => setShowConflictDialog(false)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <p className="text-text-secondary mb-6">
                Some courses have conflicting time slots with existing courses. Choose which course to keep for each conflict. 
                <strong>Note:</strong> Choosing a course will affect all its time slots.
              </p>

              <div className="space-y-6">
                {getConflictedCourses().map((courseGroup, index) => (
                  <div key={index} className="bg-bg-primary rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                    <h4 className="font-medium text-text-primary mb-2">
                      Course Conflict: {courseGroup.courseName}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                      {courseGroup.conflicts.length} time slot(s) conflicting with {Array.from(courseGroup.existingCourses).map(id => id.split('|')[0]).join(', ')}
                    </p>
                    
                    {/* Show conflicting time slots */}
                    <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                      <p className="text-sm font-medium text-yellow-800 dark:text-yellow-300 mb-2">Conflicting time slots:</p>
                      <div className="space-y-1">
                        {courseGroup.conflicts.map((conflict, idx) => (
                          <div key={idx} className="text-xs text-yellow-700 dark:text-yellow-400">
                            {conflict.time_slot}: {conflict.existing.course_name} (Existing) vs {courseGroup.courseName} (New)
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      {/* Keep Existing Course Option */}
                      <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-600 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                        <input
                          type="radio"
                          name={`course-conflict-${index}`}
                          value="existing"
                          checked={conflictResolutions[courseGroup.courseName] === 'existing'}
                          onChange={() => handleConflictResolution(courseGroup.courseName, 'existing')}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-green-700 dark:text-green-400">
                            Keep Existing Courses: {Array.from(courseGroup.existingCourses).map(id => id.split('|')[0]).join(', ')}
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            Remove all {courseGroup.courseName} time slots
                          </div>
                        </div>
                      </label>

                      {/* Keep New Course Option */}
                      <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-600 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                        <input
                          type="radio"
                          name={`course-conflict-${index}`}
                          value="new"
                          checked={conflictResolutions[courseGroup.courseName] === 'new'}
                          onChange={() => handleConflictResolution(courseGroup.courseName, 'new')}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-blue-700 dark:text-blue-400">
                            Keep New Course: {courseGroup.courseName}
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            Faculty: {courseGroup.newCourseInfo.faculty} | Section: {courseGroup.newCourseInfo.class_identifier}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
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
                  onClick={() => setShowConflictDialog(false)}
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
      </div>
    </div>
  );
};

export default TimetableBuilder;
