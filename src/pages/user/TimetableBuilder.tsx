import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, BookOpen, Trash2, Plus, AlertTriangle, X, Save, FolderOpen, Loader2, Share2, Info } from 'lucide-react';
import Button from '../../components/ui/button';
import { useAuth } from '../../components/AuthContext';
import { supabase } from '../../lib/supabase';
import Select, { SingleValue, StylesConfig } from 'react-select';
import { Tooltip } from '@material-tailwind/react';
import {
  SectionOption,
  CourseSelection,
  TimetableCell,
  Conflict,
  SavedTimetable
} from '../../interface/timetable.types';
import '../../api/timetableAPI';
import toast from 'react-hot-toast';

const TimetableBuilder: React.FC = () => {
  type SelectOption = {
    value: string;
    label: string;
  };

  type SectionSelectOption = {
    value: number;
    label: string;
  };

  type FacultySelectOption = {
    value: string;
    label: string;
  };

  type LastUpdateMetadata = {
    last_updated_utc?: string;
  };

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

  const [loadingCourses, setLoadingCourses] = useState(false);
  const [loadingFaculties, setLoadingFaculties] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);

  const [activeTab, setActiveTab] = useState<'builder' | 'timetable'>('builder');

  const [showConflictDialog, setShowConflictDialog] = useState(false);
  const [currentConflicts, setCurrentConflicts] = useState<Conflict[]>([]);
  const [conflictResolutions, setConflictResolutions] = useState<Record<string, 'existing' | 'new' | 'alternative'>>({});
  const [clashFreeOptions, setClashFreeOptions] = useState<Record<string, SectionOption[]>>({});
  const [selectedAlternativeOption, setSelectedAlternativeOption] = useState<Record<string, string>>({});
  const [loadingClashFreeOptions, setLoadingClashFreeOptions] = useState<Record<string, boolean>>({});

  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [savedTimetables, setSavedTimetables] = useState<SavedTimetable[]>([]);
  const [timetableName, setTimetableName] = useState('');
  const [timetableDescription, setTimetableDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [sharingTimetableId, setSharingTimetableId] = useState<string | null>(null);
  const [copiedShareTimetableId, setCopiedShareTimetableId] = useState<string | null>(null);
  const [deletingTimetableId, setDeletingTimetableId] = useState<string | null>(null);
  const [updatingTimetableId, setUpdatingTimetableId] = useState<string | null>(null);
  const [pendingUpdateTimetable, setPendingUpdateTimetable] = useState<SavedTimetable | null>(null);
  const [pendingDeleteTimetable, setPendingDeleteTimetable] = useState<SavedTimetable | null>(null);
  const [lastUpdatedUtc, setLastUpdatedUtc] = useState<string | null>(null);
  const [isRecentlyUpdated, setIsRecentlyUpdated] = useState(false);
  const [showRecentUpdateAlert, setShowRecentUpdateAlert] = useState(false);
  const copiedTooltipTimeoutRef = useRef<number | null>(null);

  const { user } = useAuth();

  const timeSlots = [
    "09:00 to 10:30", "10:30 to 12:00", "12:00 to 13:30", "13:30 to 15:00",
    "15:00 to 16:30", "16:30 to 18:00", "18:00 to 19:30", "19:30 to 21:00"
  ];

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const RECENT_UPDATE_WINDOW_MS = 36 * 60 * 60 * 1000;

  useEffect(() => {
    loadCourses();
    initializeTimetable();
    loadLastUpdateMetadata();
  }, []);

  const formattedLastUpdated = useMemo(() => {
    if (!lastUpdatedUtc) return 'Unavailable';

    const updatedAt = new Date(lastUpdatedUtc);
    if (Number.isNaN(updatedAt.getTime())) return 'Unavailable';

    return updatedAt.toLocaleString();
  }, [lastUpdatedUtc]);

  const selectStyles: StylesConfig<{ value: string | number; label: string }, false> = {
    control: (base, state) => ({
      ...base,
      minHeight: 38,
      backgroundColor: 'var(--primary-bg)',
      borderColor: state.isFocused ? 'var(--accent-color)' : 'var(--tertiary-bg)',
      borderRadius: '0.5rem',
      boxShadow: state.isFocused ? '0 0 0 1px var(--accent-color)' : 'none',
      '&:hover': {
        borderColor: 'var(--accent-color)'
      }
    }),
    menu: (base) => ({
      ...base,
      backgroundColor: 'var(--primary-bg)',
      border: '1px solid var(--tertiary-bg)',
      borderRadius: '0.5rem',
      overflow: 'hidden',
      zIndex: 60
    }),
    menuPortal: (base) => ({
      ...base,
      zIndex: 70
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected
        ? 'var(--accent-color)'
        : state.isFocused
          ? 'var(--secondary-bg)'
          : 'var(--primary-bg)',
      color: state.isSelected ? '#ffffff' : 'var(--text-primary)',
      cursor: 'pointer'
    }),
    singleValue: (base) => ({
      ...base,
      color: 'var(--text-primary)'
    }),
    input: (base) => ({
      ...base,
      color: 'var(--text-primary)'
    }),
    placeholder: (base) => ({
      ...base,
      color: 'var(--text-secondary)'
    }),
    indicatorSeparator: (base) => ({
      ...base,
      backgroundColor: 'var(--tertiary-bg)'
    }),
    dropdownIndicator: (base) => ({
      ...base,
      color: 'var(--text-secondary)',
      '&:hover': {
        color: 'var(--text-primary)'
      }
    }),
    clearIndicator: (base) => ({
      ...base,
      color: 'var(--text-secondary)',
      '&:hover': {
        color: 'var(--text-primary)'
      }
    })
  };

  const courseSelectOptions = useMemo<SelectOption[]>(
    () => courses.map((course) => ({ value: course, label: course })),
    [courses]
  );

  const selectedCourseOption = useMemo<SelectOption | null>(
    () => courseSelectOptions.find((option) => option.value === selectedCourse) || null,
    [courseSelectOptions, selectedCourse]
  );

  const facultySelectOptions = useMemo<FacultySelectOption[]>(
    () => faculties.map((faculty) => ({ value: faculty, label: faculty })),
    [faculties]
  );

  const selectedFacultyOption = useMemo<FacultySelectOption | null>(
    () => facultySelectOptions.find((option) => option.value === selectedFaculty) || null,
    [facultySelectOptions, selectedFaculty]
  );

  const sectionSelectOptions = useMemo<SectionSelectOption[]>(
    () => sectionOptions.map((option, index) => ({
      value: index,
      label: `${option.section} (${option.time_slots.length} slots)`
    })),
    [sectionOptions]
  );

  const selectedSectionOption = useMemo<SectionSelectOption | null>(
    () => sectionSelectOptions.find((option) => option.value === selectedSectionIndex) || null,
    [sectionSelectOptions, selectedSectionIndex]
  );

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

  const loadLastUpdateMetadata = async () => {
    try {
      const response = await fetch('/timetables_json/last_update.json', { cache: 'no-store' });
      if (!response.ok) return;

      const metadata: LastUpdateMetadata = await response.json();
      if (!metadata.last_updated_utc) return;

      const updatedAt = new Date(metadata.last_updated_utc);
      if (Number.isNaN(updatedAt.getTime())) return;

      setLastUpdatedUtc(metadata.last_updated_utc);

      const deltaMs = Math.abs(Date.now() - updatedAt.getTime());
      const hasRecentUpdate = deltaMs <= RECENT_UPDATE_WINDOW_MS;
      setIsRecentlyUpdated(hasRecentUpdate);
      setShowRecentUpdateAlert(hasRecentUpdate);
    } catch (error) {
      console.error('Error loading last update metadata:', error);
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courses: selectedCourses })
      });

      if (response.ok) {
        const result = await response.json();
        setTimetable(result.timetable);
        setConflicts(result.conflicts);

        if (result.conflicts.length > 0) {
          setCurrentConflicts(result.conflicts);
          setShowConflictDialog(true);

          const courseConflicts = new Set<string>();
          result.conflicts.forEach((conflict: Conflict) => {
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

  const buildAlternativeKey = (option: SectionOption) => `${option.faculty}|${option.class_identifier}`;

  const loadClashFreeOptions = async () => {
    const conflictedCourses = getConflictedCourses();
    if (conflictedCourses.length === 0) {
      setClashFreeOptions({});
      setSelectedAlternativeOption({});
      setLoadingClashFreeOptions({});
      return;
    }

    const initialLoadingState: Record<string, boolean> = {};
    conflictedCourses.forEach(({ courseName }) => {
      initialLoadingState[courseName] = true;
    });
    setLoadingClashFreeOptions(initialLoadingState);

    const optionsByCourse: Record<string, SectionOption[]> = {};
    const selectedByCourse: Record<string, string> = {};

    await Promise.all(
      conflictedCourses.map(async (courseGroup) => {
        try {
          const facultyResponse = await fetch(`/api/timetable/course-faculty/${encodeURIComponent(courseGroup.courseName)}`);
          if (!facultyResponse.ok) {
            optionsByCourse[courseGroup.courseName] = [];
            return;
          }

          const facultiesData: string[] = await facultyResponse.json();
          const sectionResponses = await Promise.all(
            facultiesData.map(async (faculty) => {
              const sectionsResponse = await fetch(
                `/api/timetable/course-sections/${encodeURIComponent(courseGroup.courseName)}/${encodeURIComponent(faculty)}`
              );
              if (!sectionsResponse.ok) return [] as SectionOption[];
              return (await sectionsResponse.json()) as SectionOption[];
            })
          );

          const allSections: SectionOption[] = sectionResponses.flat();
          const otherCourses = selectedCourses.filter((course) => {
            return !(
              course.course_name === courseGroup.courseName &&
              course.selected_option.class_identifier === courseGroup.newCourseInfo.class_identifier &&
              course.selected_option.faculty === courseGroup.newCourseInfo.faculty
            );
          });

          const clashFreeSections = allSections.filter((section) => {
            if (
              section.class_identifier === courseGroup.newCourseInfo.class_identifier &&
              section.faculty === courseGroup.newCourseInfo.faculty
            ) {
              return false;
            }

            return section.time_slots.every((slot) => {
              return !otherCourses.some((course) => {
                return (
                  course.selected_option.day === slot.day &&
                  course.selected_option.time === slot.time
                );
              });
            });
          });

          optionsByCourse[courseGroup.courseName] = clashFreeSections;
          if (clashFreeSections.length > 0) {
            selectedByCourse[courseGroup.courseName] = buildAlternativeKey(clashFreeSections[0]);
          }
        } catch (error) {
          console.error(`Error loading clash-free options for ${courseGroup.courseName}:`, error);
          optionsByCourse[courseGroup.courseName] = [];
        }
      })
    );

    setClashFreeOptions(optionsByCourse);
    setSelectedAlternativeOption(selectedByCourse);

    const finalLoadingState: Record<string, boolean> = {};
    conflictedCourses.forEach(({ courseName }) => {
      finalLoadingState[courseName] = false;
    });
    setLoadingClashFreeOptions(finalLoadingState);
  };

  const handleConflictResolution = (courseName: string, choice: 'existing' | 'new' | 'alternative') => {
    setConflictResolutions(prev => ({
      ...prev,
      [courseName]: choice
    }));
  };

  const handleAlternativeSelect = (courseName: string, optionKey: string) => {
    setSelectedAlternativeOption(prev => ({
      ...prev,
      [courseName]: optionKey
    }));
  };

  const applyConflictResolutions = async () => {
    let updatedCourses = [...selectedCourses];
    const conflictedCourses = getConflictedCourses();

    conflictedCourses.forEach(courseGroup => {
      const resolution = conflictResolutions[courseGroup.courseName];

      if (resolution === 'existing') {
        updatedCourses = updatedCourses.filter(course => {
          return !(course.course_name === courseGroup.courseName &&
            course.selected_option.faculty === courseGroup.newCourseInfo.faculty &&
            course.selected_option.class_identifier === courseGroup.newCourseInfo.class_identifier);
        });
      } else if (resolution === 'new') {
        courseGroup.existingCourses.forEach(courseId => {
          const [courseName, faculty] = courseId.split('|');
          updatedCourses = updatedCourses.filter(course => {
            return !(course.course_name === courseName &&
              course.selected_option.faculty === faculty);
          });
        });
      } else if (resolution === 'alternative') {
        const selectedOptionKey = selectedAlternativeOption[courseGroup.courseName];
        const selectedOption = (clashFreeOptions[courseGroup.courseName] || []).find(
          option => buildAlternativeKey(option) === selectedOptionKey
        );

        if (!selectedOption) {
          return;
        }

        updatedCourses = updatedCourses.filter(course => {
          return !(
            course.course_name === courseGroup.courseName &&
            course.selected_option.class_identifier === courseGroup.newCourseInfo.class_identifier &&
            course.selected_option.faculty === courseGroup.newCourseInfo.faculty
          );
        });

        const alternativeCourseEntries: CourseSelection[] = selectedOption.time_slots.map(timeSlot => ({
          course_name: courseGroup.courseName,
          selected_option: {
            faculty: selectedOption.faculty,
            day: timeSlot.day,
            time: timeSlot.time,
            room: timeSlot.room,
            program: selectedOption.program,
            section: selectedOption.section,
            class_identifier: selectedOption.class_identifier,
            time_slot: timeSlot.time_slot
          }
        }));

        updatedCourses = [...updatedCourses, ...alternativeCourseEntries];
      }
    });

    setSelectedCourses(updatedCourses);
    setShowConflictDialog(false);
    setCurrentConflicts([]);
    setConflictResolutions({});
    setClashFreeOptions({});
    setSelectedAlternativeOption({});
    setLoadingClashFreeOptions({});

    try {
      const response = await fetch('/api/timetable/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courses: updatedCourses })
      });

      if (response.ok) {
        const result = await response.json();
        setTimetable(result.timetable);
        setConflicts(result.conflicts);

        if (result.conflicts.length > 0) {
          setCurrentConflicts(result.conflicts);
          setShowConflictDialog(true);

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

          const initialResolutions: Record<string, 'existing' | 'new' | 'alternative'> = {};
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

  const getConflictedCourses = () => {
    const courseGroups = new Map<string, {
      courseName: string;
      conflicts: Conflict[];
      existingCourses: Set<string>;
      newCourseInfo: any;
    }>();

    currentConflicts.forEach(conflict => {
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

        const existingCourseId = `${conflict.existing.course_name}|${conflict.existing.faculty}`;
        group.existingCourses.add(existingCourseId);
      }
    });

    return Array.from(courseGroups.values());
  };

  useEffect(() => {
    if (!showConflictDialog) {
      generateTimetable();
    }
  }, [selectedCourses, showConflictDialog]);

  useEffect(() => {
    if (showConflictDialog) {
      loadClashFreeOptions();
    }
  }, [showConflictDialog, currentConflicts]);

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

  const isSameCell = (a: TimetableCell | null, b: TimetableCell | null) => {
    if (!a || !b) return false;
    return (
      a.course_name === b.course_name &&
      a.faculty === b.faculty &&
      a.room === b.room &&
      a.section === b.section
    );
  };

  const renderDayRow = (day: string, sourceTimetable: Record<string, Record<string, TimetableCell | null>>) => {
    const tds: React.ReactNode[] = [];
    let i = 0;
    while (i < timeSlots.length) {
      const ts = timeSlots[i];
      const cell = sourceTimetable[day]?.[ts] ?? null;
      let span = 1;
      if (cell) {
        let j = i + 1;
        while (j < timeSlots.length && isSameCell(cell, sourceTimetable[day]?.[timeSlots[j]] ?? null)) {
          span++;
          j++;
        }
      }

      tds.push(
        <td
          key={`${day}-${ts}`}
          colSpan={span}
          className={`p-1 md:p-2 text-center border border-bg-tertiary ${cell ? 'bg-blue-50 dark:bg-blue-950 dark:bg-opacity-50' : ''
            }`}
        >
          {cell && (
            <div className="text-xs">
              <div className="font-medium text-accent">{cell.course_name}</div>
              <div className="text-text-secondary mt-0.5">{cell.faculty}</div>
              <div className="text-text-secondary">{cell.room}</div>
              <div className="text-text-tertiary text-[10px] mt-0.5">{cell.section}</div>
            </div>
          )}
        </td>
      );

      i += Math.max(1, span);
    }
    return tds;
  };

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

  const clearTimetable = () => {
    if (selectedCourses.length === 0) {
      initializeTimetable();
      setConflicts([]);
      return;
    }

    const shouldClear = confirm('Clear all selected courses and reset timetable?');
    if (!shouldClear) return;

    setSelectedCourses([]);
    initializeTimetable();
    setConflicts([]);
    setCurrentConflicts([]);
    setShowConflictDialog(false);
    setConflictResolutions({});
    setClashFreeOptions({});
    setSelectedAlternativeOption({});
    setLoadingClashFreeOptions({});

    setSelectedCourse('');
    setSelectedFaculty('');
    setSectionOptions([]);
    setSelectedSectionIndex(-1);
  };

  const handleCourseOptionChange = async (option: SingleValue<SelectOption>) => {
    await handleCourseSelect(option?.value || '');
  };

  const handleSectionOptionChange = (option: SingleValue<SectionSelectOption>) => {
    setSelectedSectionIndex(option?.value ?? -1);
  };

  const handleFacultyOptionChange = async (option: SingleValue<FacultySelectOption>) => {
    await handleFacultySelect(option?.value || '');
  };

  const saveTimetable = async () => {
    if (!user || !timetableName.trim()) return;

    try {
      setSaving(true);

      const { count, error: countError } = await supabase
        .from('saved_timetables')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id);

      if (countError) throw countError;

      if ((count ?? 0) >= 8) {
        toast('You can save up to 8 timetables. Delete one to save a new timetable.');
        return;
      }

      const creatorName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'Unknown User';

      const { error } = await supabase
        .from('saved_timetables')
        .insert({
          user_id: user.id,
          name: timetableName.trim(),
          description: timetableDescription.trim() || null,
          creator_name: creatorName,
          is_shared: false,
          selected_courses: selectedCourses,
          timetable_data: timetable,
          is_default: false
        });

      if (error) throw error;

      setTimetableName('');
      setTimetableDescription('');
      setShowSaveDialog(false);
      loadSavedTimetables();
    } catch (error) {
      console.error('Error saving timetable:', error);
      toast.error('Failed to save timetable. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const loadTimetable = async (savedTimetable: SavedTimetable) => {
    try {
      setSelectedCourses(savedTimetable.selected_courses);
      setTimetable(savedTimetable.timetable_data);
      setShowLoadDialog(false);
      setConflicts([]);
    } catch (error) {
      console.error('Error loading timetable:', error);
      toast.error('Failed to load timetable. Please try again.');
    }
  };

  const deleteSavedTimetable = async (id: string) => {
    try {
      setDeletingTimetableId(id);
      const { error } = await supabase
        .from('saved_timetables')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Timetable deleted successfully.');
      loadSavedTimetables();
    } catch (error) {
      console.error('Error deleting timetable:', error);
      toast.error('Failed to delete timetable. Please try again.');
    } finally {
      setDeletingTimetableId(null);
    }
  };

  const requestDeleteSavedTimetable = (savedTimetable: SavedTimetable) => {
    setPendingDeleteTimetable(savedTimetable);
  };

  const updateSavedTimetable = async (savedTimetable: SavedTimetable) => {
    if (!user) return;

    if (selectedCourses.length === 0) {
      toast.error('Add courses before updating a saved timetable.');
      return;
    }

    try {
      setUpdatingTimetableId(savedTimetable.id);

      const { error } = await supabase
        .from('saved_timetables')
        .update({
          selected_courses: selectedCourses,
          timetable_data: timetable,
          updated_at: new Date().toISOString()
        })
        .eq('id', savedTimetable.id)
        .eq('user_id', user.id);

      if (error) throw error;

      await loadSavedTimetables();
      toast.success('Timetable updated successfully.');
    } catch (error) {
      console.error('Error updating timetable:', error);
      toast.error('Failed to update timetable. Please try again.');
    } finally {
      setUpdatingTimetableId(null);
    }
  };

  const requestUpdateSavedTimetable = (savedTimetable: SavedTimetable) => {
    if (selectedCourses.length === 0) {
      toast.error('Add courses before updating a saved timetable.');
      return;
    }
    setPendingUpdateTimetable(savedTimetable);
  };

  const shareSavedTimetable = async (savedTimetable: SavedTimetable) => {
    if (!user) return;

    try {
      setSharingTimetableId(savedTimetable.id);

      if (!savedTimetable.is_shared || !savedTimetable.creator_name) {
        const creatorName =
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split('@')[0] ||
          'Unknown User';

        const { error } = await supabase
          .from('saved_timetables')
          .update({
            is_shared: true,
            creator_name: creatorName,
            updated_at: new Date().toISOString()
          })
          .eq('id', savedTimetable.id)
          .eq('user_id', user.id);

        if (error) throw error;
      }

      const shareLink = `${window.location.origin}/shared-timetable/${savedTimetable.id}`;

      try {
        await navigator.clipboard.writeText(shareLink);
        setCopiedShareTimetableId(savedTimetable.id);

        if (copiedTooltipTimeoutRef.current) {
          window.clearTimeout(copiedTooltipTimeoutRef.current);
        }

        copiedTooltipTimeoutRef.current = window.setTimeout(() => {
          setCopiedShareTimetableId(null);
          copiedTooltipTimeoutRef.current = null;
        }, 1600);
      } catch {
        window.prompt('Copy this share link:', shareLink);
      }
    } catch (error) {
      console.error('Error sharing timetable:', error);
      toast.error('Failed to create share link. Please try again.');
    } finally {
      setSharingTimetableId(null);
    }
  };

  const confirmUpdateSavedTimetable = async () => {
    if (!pendingUpdateTimetable) return;
    const targetTimetable = pendingUpdateTimetable;
    await updateSavedTimetable(targetTimetable);
    setPendingUpdateTimetable(null);
  };

  const confirmDeleteSavedTimetable = async () => {
    if (!pendingDeleteTimetable) return;
    const targetTimetable = pendingDeleteTimetable;
    await deleteSavedTimetable(targetTimetable.id);
    setPendingDeleteTimetable(null);
  };

  useEffect(() => {
    if (user?.id) {
      loadSavedTimetables();
    }
  }, [user?.id]);

  useEffect(() => {
    return () => {
      if (copiedTooltipTimeoutRef.current) {
        window.clearTimeout(copiedTooltipTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-bg-primary py-4 px-3 sm:py-8 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 sm:mb-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Calendar className="h-5 w-5 sm:h-6 sm:w-6 text-accent" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-text-primary">
                  Timetable Builder
                </h1>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <p className="text-xs sm:text-sm text-text-secondary">
                    Create your personalized schedule
                  </p>
                  <span className="text-xs text-text-tertiary">•</span>
                  <p className="text-xs sm:text-sm text-text-secondary">
                    Last updated: {formattedLastUpdated}
                  </p>
                  <Tooltip
                    content="Timetable is updated every day, so make sure to check your timetable regularly."
                    placement="top"
                    animate={{
                      mount: { scale: 1, y: 0 },
                      unmount: { scale: 0, y: 10 },
                    }}
                  >
                    <button
                      type="button"
                      className="text-text-tertiary hover:text-text-primary transition-colors"
                      aria-label="Timetable update information"
                    >
                      <Info className="h-4 w-4" />
                    </button>
                  </Tooltip>
                </div>
              </div>
            </div>

            {user && (
              <div className="flex gap-2 flex-wrap">
                {selectedCourses.length > 0 && (
                  <>
                    <Button
                      onClick={clearTimetable}
                      variant="outline"
                      size="sm"
                      className="border-status-error-border text-status-error-text hover:bg-status-error-bg"
                    >
                      <X className="h-4 w-4 mr-2" />
                      Clear
                    </Button>
                    <Button
                      onClick={() => setShowSaveDialog(true)}
                      variant="outline"
                      size="sm"
                      className="border-accent/20 hover:bg-accent/5"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      Save
                    </Button>
                  </>
                )}
                <Tooltip content="Load a previously saved timetable"
                  placement="top-end"
                  animate={{
                    mount: { scale: 1, y: 0 },
                    unmount: { scale: 0, y: 25 },
                  }}>

                  <Button
                    onClick={() => {
                      setShowLoadDialog(true);
                      loadSavedTimetables();
                    }}
                    variant="outline"
                    size="sm"
                    className="border-accent/20 hover:bg-accent/5"
                  >
                    <FolderOpen className="h-4 w-4 mr-2" />
                    Load
                  </Button>
                </Tooltip>
              </div>
            )}
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-1 mb-4 sm:mb-6 border-b border-bg-tertiary">
          <button
            className={`flex-1 px-3 py-2 text-sm font-medium transition-colors relative ${activeTab === 'builder'
              ? 'text-accent'
              : 'text-text-secondary hover:text-text-primary'
              }`}
            onClick={() => setActiveTab('builder')}
          >
            <BookOpen className="h-4 w-4 inline mr-2" />
            Course Builder
            {activeTab === 'builder' && (
              <motion.div
                layoutId="activeTab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
              />
            )}
          </button>
          <button
            className={`flex-1 px-3 py-2 text-sm font-medium transition-colors relative ${activeTab === 'timetable'
              ? 'text-accent'
              : 'text-text-secondary hover:text-text-primary'
              }`}
            onClick={() => setActiveTab('timetable')}
          >
            <Clock className="h-4 w-4 inline mr-2" />
            Timetable View
            {activeTab === 'timetable' && (
              <motion.div
                layoutId="activeTab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
              />
            )}
          </button>
        </div>

        {isRecentlyUpdated && showRecentUpdateAlert && (
          // motion frammert for alert
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <div className="mb-4 sm:mb-6 p-2.5 sm:p-3 bg-status-warning-bg border border-bg-tertiary rounded-lg">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-status-warning-text flex-shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm text-status-warning-text">
                    Timetable data was recently updated. Since timetables are refreshed every day, please review your schedule to make sure everything is still correct.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRecentUpdateAlert(false)}
                  className="text-text-midgray hover:text-status-warning-text transition-colors flex-shrink-0"
                  aria-label="Close recent update alert"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Main Content */}
        <div className={`grid ${activeTab === 'builder' ? 'lg:grid-cols-4' : ''} gap-4 sm:gap-6`}>
          {/* Course Selection Panel */}
          {activeTab === 'builder' && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="lg:col-span-1"
            >
              <div className="bg-bg-primary rounded-xl border border-bg-tertiary overflow-hidden lg:sticky lg:top-4">
                <div className="p-3 sm:p-4 border-b border-bg-tertiary">
                  <h3 className="font-medium text-text-primary flex items-center gap-2 text-sm sm:text-base">
                    <BookOpen className="h-4 w-4 text-accent" />
                    Add Courses
                  </h3>
                </div>

                <div className="p-3 sm:p-4 space-y-4">
                  {/* Course Search */}
                  <div>
                    <label className="block text-xs font-medium text-text-secondary mb-1.5">
                      Course
                    </label>
                    <Select<SelectOption, false>
                      instanceId="course-select"
                      isSearchable
                      isClearable
                      isDisabled={loadingCourses}
                      placeholder={loadingCourses ? 'Loading...' : 'Search courses...'}
                      isLoading={loadingCourses}
                      options={courseSelectOptions}
                      value={selectedCourseOption}
                      onChange={(newValue) => {
                        void handleCourseOptionChange(newValue);
                      }}
                      noOptionsMessage={() => 'No courses found'}
                      styles={selectStyles as StylesConfig<SelectOption, false>}
                      menuPortalTarget={typeof window !== 'undefined' ? window.document.body : undefined}
                      menuPosition="fixed"
                    />
                  </div>

                  {/* Faculty Select */}
                  {selectedCourse && (
                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1.5">
                        Faculty
                      </label>
                      <Select<FacultySelectOption, false>
                        instanceId="faculty-select"
                        isSearchable
                        isClearable
                        isDisabled={loadingFaculties}
                        isLoading={loadingFaculties}
                        placeholder={loadingFaculties ? 'Loading...' : 'Select faculty'}
                        options={facultySelectOptions}
                        value={selectedFacultyOption}
                        onChange={(newValue) => {
                          void handleFacultyOptionChange(newValue);
                        }}
                        noOptionsMessage={() => 'No faculty found'}
                        styles={selectStyles as StylesConfig<FacultySelectOption, false>}
                        menuPortalTarget={typeof window !== 'undefined' ? window.document.body : undefined}
                        menuPosition="fixed"
                      />
                    </div>
                  )}

                  {/* Section Select */}
                  {selectedFaculty && sectionOptions.length > 0 && (
                    <div>
                      <label className="block text-xs font-medium text-text-secondary mb-1.5">
                        Section
                      </label>
                      <Select<SectionSelectOption, false>
                        instanceId="section-select"
                        isSearchable={false}
                        isClearable
                        isDisabled={loadingSections}
                        placeholder={loadingSections ? 'Loading...' : 'Select section'}
                        options={sectionSelectOptions}
                        value={selectedSectionOption}
                        onChange={(newValue) => {
                          handleSectionOptionChange(newValue);
                        }}
                        styles={selectStyles as StylesConfig<SectionSelectOption, false>}
                        menuPortalTarget={typeof window !== 'undefined' ? window.document.body : undefined}
                        menuPosition="fixed"
                      />

                      {selectedSectionIndex >= 0 && (
                        <div className="mt-2 p-2 bg-bg-secondary rounded-lg">
                          <p className="text-xs font-medium text-text-secondary mb-1.5">Time slots:</p>
                          <div className="space-y-1">
                            {sectionOptions[selectedSectionIndex].time_slots.map((slot, idx) => (
                              <div key={idx} className="text-[11px] bg-accent/5 text-accent px-2 py-1 rounded">
                                {slot.day} • {slot.time} • {slot.room}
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
                    className="w-full bg-accent hover:bg-accent-hover text-white text-sm py-2"
                    size="sm"
                  >
                    <Plus className="h-4 w-4 mr-1.5" />
                    Add to Timetable
                  </Button>
                </div>

                {/* Selected Courses List */}
                {Object.keys(groupedCourses).length > 0 && (
                  <div className="border-t border-bg-tertiary">
                    <div className="p-3 sm:p-4">
                      <h4 className="text-xs font-medium text-text-secondary mb-3">
                        Selected Courses ({Object.keys(groupedCourses).length})
                      </h4>
                      <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                        {Object.values(groupedCourses).map((group: any, index) => (
                          <div key={index} className="bg-bg-secondary rounded-lg p-3">
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-text-primary text-sm truncate">
                                  {group.course_name}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-xs text-text-secondary truncate">
                                    {group.faculty}
                                  </span>
                                  <span className="text-xs px-1.5 py-0.5 bg-accent/10 text-accent rounded">
                                    {group.section}
                                  </span>
                                </div>
                              </div>
                              <button
                                onClick={() => removeCourseGroup(group.course_name, group.section)}
                                className="text-text-secondary hover:text-status-error-text p-1 transition-colors ml-2"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="space-y-1 mt-2">
                              {group.time_slots.map((slot: any, idx: number) => (
                                <div key={idx} className="text-xs text-text-secondary flex items-center gap-1">
                                  <span className="w-2 h-2 rounded-full bg-accent/30" />
                                  {slot.day} • {slot.time}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Timetable Display */}
          <motion.div
            initial={{ opacity: 0, x: activeTab === 'builder' ? 10 : 0 }}
            animate={{ opacity: 1, x: 0 }}
            className={activeTab === 'builder' ? 'lg:col-span-3 overflow-auto' : 'overflow-auto'}
          >
            <div className="bg-bg-primary rounded-xl border border-bg-tertiary overflow-hidden">
              <div className="p-3 sm:p-4 border-b border-bg-tertiary">
                <h3 className="font-medium text-text-primary flex items-center gap-2 text-sm sm:text-base">
                  <Clock className="h-4 w-4 text-accent" />
                  Your Timetable
                </h3>
              </div>

              {/* Conflicts Alert */}
              {activeTab === 'builder' && conflicts.length > 0 && (
                <div className="m-3 sm:m-4 p-2 sm:p-3 bg-status-error-bg border border-status-error-border rounded-lg">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-status-error-text flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-medium text-status-error-text">
                          Schedule Conflicts
                        </h4>
                        <p className="text-xs text-status-error-text/80 mt-0.5">
                          {conflicts.length} conflict{conflicts.length > 1 ? 's' : ''} detected
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setCurrentConflicts(conflicts);
                        setShowConflictDialog(true);
                        const courseConflicts = new Set<string>();
                        conflicts.forEach((conflict: Conflict) => {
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

                        const initialResolutions: Record<string, 'existing' | 'new' | 'alternative'> = {};
                        courseConflicts.forEach((courseName) => {
                          initialResolutions[courseName] = 'existing';
                        });
                        setConflictResolutions(initialResolutions);
                      }}
                      className="text-xs bg-status-error-hover hover:bg-status-error-text text-white px-2 py-1 rounded transition-colors"
                    >
                      Resolve
                    </button>
                  </div>
                </div>
              )}

              {/* Timetable Grid */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[640px] sm:min-w-0">
                  <thead>
                    <tr>
                      <th className="bg-bg-secondary text-text-secondary p-2 sm:p-3 text-xs font-medium text-left border-b border-bg-tertiary">
                        Day / Time
                      </th>
                      {timeSlots.map((time) => (
                        <th key={time} className="bg-bg-secondary text-text-secondary p-2 sm:p-3 text-xs font-medium text-center border-b border-bg-tertiary min-w-[100px] sm:min-w-[120px]">
                          {time}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {days.map((day) => (
                      <tr key={day} className="hover:bg-bg-secondary/50 transition-colors">
                        <td className="p-2 sm:p-3 text-sm text-text-primary font-medium border-b border-r border-bg-tertiary">
                          {day}
                        </td>
                        {renderDayRow(day, timetable)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selectedCourses.length === 0 && (
                <div className="p-6 text-center text-text-secondary">
                  <Clock className="h-12 w-12 text-text-secondary mx-auto mb-3" />
                  <p className="text-sm">
                    No courses selected. Add courses to build your timetable.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Conflict Resolution Dialog */}
      <AnimatePresence>
        {showConflictDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-bg-primary rounded-xl shadow-xl border border-bg-tertiary w-full max-w-lg max-h-[85vh] overflow-visible"
            >
              <div className="p-4 border-b border-bg-tertiary flex items-center justify-between">
                <h3 className="font-medium text-text-primary flex items-center gap-2 text-sm sm:text-base">
                  <AlertTriangle className="h-4 w-4 text-status-error-text" />
                  Resolve Conflicts
                </h3>
                <button
                  onClick={() => setShowConflictDialog(false)}
                  className="text-text-tertiary hover:text-text-primary transition-colors p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto max-h-[calc(85vh-120px)]">
                <p className="text-sm text-text-secondary mb-4">
                  Choose which course to keep for each conflict.
                </p>

                <div className="space-y-3">
                  {getConflictedCourses().map((courseGroup, index) => (
                    <div key={index} className="bg-bg-secondary rounded-lg p-3">
                      <h4 className="font-medium text-text-primary text-sm mb-2">
                        {courseGroup.courseName}
                      </h4>

                      <div className="mb-3 p-2 bg-status-warning-bg rounded-lg">
                        <p className="text-xs text-status-warning-text">
                          Conflicts with: {Array.from(courseGroup.existingCourses).map(id => id.split('|')[0]).join(', ')}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <label className="flex items-start gap-2 p-2 rounded border border-bg-tertiary cursor-pointer hover:bg-bg-tertiary transition-colors">
                          <input
                            type="radio"
                            name={`conflict-${index}`}
                            value="existing"
                            checked={conflictResolutions[courseGroup.courseName] === 'existing'}
                            onChange={() => handleConflictResolution(courseGroup.courseName, 'existing')}
                            className="mt-1 text-accent focus:ring-accent"
                          />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-text-primary block">
                              Keep Existing
                            </span>
                            <span className="text-xs text-text-secondary">
                              Remove {courseGroup.courseName}
                            </span>
                          </div>
                        </label>

                        <label className="flex items-start gap-2 p-2 rounded border border-bg-tertiary cursor-pointer hover:bg-bg-tertiary transition-colors">
                          <input
                            type="radio"
                            name={`conflict-${index}`}
                            value="new"
                            checked={conflictResolutions[courseGroup.courseName] === 'new'}
                            onChange={() => handleConflictResolution(courseGroup.courseName, 'new')}
                            className="mt-1 text-accent focus:ring-accent"
                          />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-text-primary block">
                              Keep New Course
                            </span>
                            <span className="text-xs text-text-secondary">
                              Remove conflicting existing courses
                            </span>
                          </div>
                        </label>

                        <label className="flex items-start gap-2 p-2 rounded border border-bg-tertiary cursor-pointer hover:bg-bg-tertiary transition-colors">
                          <input
                            type="radio"
                            name={`conflict-${index}`}
                            value="alternative"
                            checked={conflictResolutions[courseGroup.courseName] === 'alternative'}
                            onChange={() => handleConflictResolution(courseGroup.courseName, 'alternative')}
                            disabled={loadingClashFreeOptions[courseGroup.courseName] || (clashFreeOptions[courseGroup.courseName] || []).length === 0}
                            className="mt-1 text-accent focus:ring-accent disabled:opacity-50"
                          />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-text-primary block">
                              Switch to Clash-Free Option
                            </span>
                            <span className="text-xs text-text-secondary block mb-2">
                              Try a different section that does not conflict
                            </span>

                            {loadingClashFreeOptions[courseGroup.courseName] ? (
                              <span className="text-xs text-text-secondary">Finding clash-free options...</span>
                            ) : (clashFreeOptions[courseGroup.courseName] || []).length > 0 ? (
                              <select
                                value={selectedAlternativeOption[courseGroup.courseName] || ''}
                                onChange={(e) => handleAlternativeSelect(courseGroup.courseName, e.target.value)}
                                disabled={conflictResolutions[courseGroup.courseName] !== 'alternative'}
                                className="w-full px-2 py-1.5 text-xs bg-bg-primary border border-bg-tertiary rounded focus:outline-none focus:ring-1 focus:ring-accent text-text-primary disabled:opacity-50"
                              >
                                {(clashFreeOptions[courseGroup.courseName] || []).map((option) => (
                                  <option key={buildAlternativeKey(option)} value={buildAlternativeKey(option)}>
                                    {option.section} ({option.faculty})
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-xs text-status-warning-text">No clash-free options found.</span>
                            )}
                          </div>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 border-t border-bg-tertiary flex gap-2">
                <Button
                  onClick={() => {
                    setShowConflictDialog(false);
                    setCurrentConflicts([]);
                    setConflictResolutions({});
                    setClashFreeOptions({});
                    setSelectedAlternativeOption({});
                    setLoadingClashFreeOptions({});
                    const conflictedCourses = getConflictedCourses();
                    const coursesToRemove = conflictedCourses.map(c => c.courseName);

                    if (coursesToRemove.length > 0) {
                      setSelectedCourses(prev =>
                        prev.filter(course => !coursesToRemove.includes(course.course_name))
                      );
                    }
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={applyConflictResolutions}
                  className="flex-1 bg-status-success-bg hover:bg-status-success-hover text-status-success-text"
                >
                  Apply
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Save Dialog */}
      <AnimatePresence>
        {showSaveDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-bg-primary rounded-xl shadow-xl border border-bg-tertiary w-full max-w-md"
            >
              <div className="p-4 border-b border-bg-tertiary flex items-center justify-between">
                <h3 className="font-medium text-text-primary flex items-center gap-2 text-sm sm:text-base">
                  <Save className="h-4 w-4 text-status-success-text" />
                  Save Timetable
                </h3>
                <button
                  onClick={() => {
                    setShowSaveDialog(false);
                  }}
                  className="text-text-tertiary hover:text-text-primary transition-colors p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1.5">
                    Name *
                  </label>
                  <input
                    type="text"
                    value={timetableName}
                    onChange={(e) => setTimetableName(e.target.value)}
                    placeholder="e.g., Fall 2024 Schedule"
                    className="w-full px-3 py-2 text-sm bg-bg-primary border border-bg-tertiary rounded-lg focus:outline-none focus:ring-1 focus:ring-accent text-text-primary placeholder:text-text-tertiary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1.5">
                    Description
                  </label>
                  <textarea
                    value={timetableDescription}
                    onChange={(e) => setTimetableDescription(e.target.value)}
                    placeholder="Optional notes..."
                    rows={2}
                    className="w-full px-3 py-2 text-sm bg-bg-primary border border-bg-tertiary rounded-lg focus:outline-none focus:ring-1 focus:ring-accent text-text-primary placeholder:text-text-tertiary resize-none"
                  />
                </div>
                <p className="text-xs text-text-secondary">Save limit: 8 timetables per account.</p>
              </div>

              <div className="p-4 border-t border-bg-tertiary flex gap-2">
                <Button
                  onClick={() => {
                    setShowSaveDialog(false);
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={saveTimetable}
                  disabled={!timetableName.trim() || saving}
                  className="flex-1 bg-status-success-bg hover:bg-status-success-hover text-status-success-text disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Update Timetable Dialog */}
      <AnimatePresence>
        {pendingUpdateTimetable && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-bg-primary rounded-xl shadow-xl border border-bg-tertiary w-full max-w-md"
            >
              <div className="p-4 border-b border-bg-tertiary flex items-center justify-between">
                <h3 className="font-medium text-text-primary text-sm sm:text-base">Update Timetable</h3>
                <button
                  onClick={() => setPendingUpdateTimetable(null)}
                  className="text-text-tertiary hover:text-text-primary transition-colors p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-4">
                <p className="text-sm text-text-secondary">
                  Update <span className="font-medium text-text-primary">{pendingUpdateTimetable.name}</span> with your current timetable? This will overwrite existing saved data.
                </p>
              </div>

              <div className="p-4 border-t border-bg-tertiary flex gap-2">
                <Button
                  onClick={() => setPendingUpdateTimetable(null)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirmUpdateSavedTimetable}
                  disabled={updatingTimetableId === pendingUpdateTimetable.id}
                  className="flex-1 bg-status-success-bg hover:bg-status-success-hover text-status-success-text disabled:opacity-50"
                >
                  {updatingTimetableId === pendingUpdateTimetable.id ? 'Updating...' : 'Update'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Timetable Dialog */}
      <AnimatePresence>
        {pendingDeleteTimetable && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-bg-primary rounded-xl shadow-xl border border-bg-tertiary w-full max-w-md"
            >
              <div className="p-4 border-b border-bg-tertiary flex items-center justify-between">
                <h3 className="font-medium text-text-primary text-sm sm:text-base">Delete Timetable</h3>
                <button
                  onClick={() => setPendingDeleteTimetable(null)}
                  className="text-text-tertiary hover:text-text-primary transition-colors p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-4">
                <p className="text-sm text-text-secondary">
                  Are you sure you want to delete <span className="font-medium text-text-primary">{pendingDeleteTimetable.name}</span>? This action cannot be undone.
                </p>
              </div>

              <div className="p-4 border-t border-bg-tertiary flex gap-2">
                <Button
                  onClick={() => setPendingDeleteTimetable(null)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirmDeleteSavedTimetable}
                  disabled={deletingTimetableId === pendingDeleteTimetable.id}
                  className="flex-1 bg-status-error-hover hover:bg-status-error-text text-white disabled:opacity-50"
                >
                  {deletingTimetableId === pendingDeleteTimetable.id ? 'Deleting...' : 'Delete'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Load Dialog */}
      <AnimatePresence>
        {showLoadDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-bg-primary rounded-xl shadow-xl border border-bg-tertiary w-full max-w-lg max-h-[85vh] overflow-hidden"
            >
              <div className="p-4 border-b border-bg-tertiary flex items-center justify-between">
                <h3 className="font-medium text-text-primary flex items-center gap-2 text-sm sm:text-base">
                  <FolderOpen className="h-4 w-4 text-accent" />
                  Load Timetable
                </h3>
                <button
                  onClick={() => setShowLoadDialog(false)}
                  className="text-text-tertiary hover:text-text-primary transition-colors p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto max-h-[calc(85vh-120px)]">
                {loading ? (
                  <div className="text-center py-8">
                    <div className="text-sm text-text-secondary">Loading...</div>
                  </div>
                ) : savedTimetables.length === 0 ? (
                  <div className="text-center py-8">
                    <FolderOpen className="h-12 w-12 text-text-tertiary mx-auto mb-3" />
                    <p className="text-sm text-text-secondary mb-2">No saved timetables</p>
                    <Button
                      onClick={() => setShowLoadDialog(false)}
                      variant="outline"
                      size="sm"
                    >
                      Create One
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {savedTimetables.map((savedTimetable) => (
                      <div key={savedTimetable.id} className="bg-bg-secondary rounded-lg p-3">
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-text-primary text-sm truncate">
                              {savedTimetable.name}
                            </h4>
                            {savedTimetable.is_shared && (
                              <p className="text-[11px] text-text-secondary mt-0.5 truncate">
                                Created By {savedTimetable.creator_name || 'Unknown User'}
                              </p>
                            )}
                            {savedTimetable.description && (
                              <p className="text-xs text-text-secondary mt-0.5 truncate">
                                {savedTimetable.description}
                              </p>
                            )}
                            <div className="flex items-center gap-2 mt-1.5 text-xs text-text-secondary">
                              <span>{new Date(savedTimetable.updated_at).toLocaleDateString()}</span>
                              <span>•</span>
                              <span>{Array.from(new Set(savedTimetable.selected_courses.map(c => c.course_name))).length} courses</span>
                            </div>
                          </div>
                          <div className="flex gap-1 flex-shrink-0">
                            <button
                              onClick={() => loadTimetable(savedTimetable)}
                              className="text-xs bg-accent hover:bg-accent-hover text-white px-2 py-1 rounded transition-colors"
                            >
                              Load
                            </button>
                            <Tooltip
                              content={copiedShareTimetableId === savedTimetable.id ? 'Copied!' : 'Copy share link'}
                              placement="top"
                              className="!z-[10000]"
                            >
                              <button
                                type="button"
                                onClick={() => shareSavedTimetable(savedTimetable)}
                                disabled={sharingTimetableId === savedTimetable.id}
                                aria-label="Copy share link"
                                className="!min-w-0 !p-1.5 rounded bg-accent/10 text-accent hover:bg-accent/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {sharingTimetableId === savedTimetable.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Share2 className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </Tooltip>
                            <button
                              onClick={() => requestUpdateSavedTimetable(savedTimetable)}
                              disabled={updatingTimetableId === savedTimetable.id || selectedCourses.length === 0}
                              title={selectedCourses.length === 0 ? 'Add courses to enable update' : 'Overwrite with current timetable'}
                              className="text-xs bg-status-success-bg hover:bg-status-success-hover text-status-success-text px-2 py-1 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {updatingTimetableId === savedTimetable.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                'Update'
                              )}
                            </button>
                            <button
                              onClick={() => requestDeleteSavedTimetable(savedTimetable)}
                              className="text-text-secondary hover:text-status-error-text p-1 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-bg-tertiary flex justify-end">
                <Button
                  onClick={() => setShowLoadDialog(false)}
                  variant="outline"
                >
                  Close
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TimetableBuilder;