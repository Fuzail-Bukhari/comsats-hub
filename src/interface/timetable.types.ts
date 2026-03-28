export interface CourseInfo {
  course_name: string;
  faculty: string;
  room: string;
  capacity: string;
  day: string;
  time: string;
  time_slot: number;
  program: string;
  section: string;
  class_identifier: string;
}

export interface TimeSlot {
  day: string;
  time: string;
  room: string;
  time_slot: number;
}

export interface SectionOption {
  section: string;
  program: string;
  faculty: string;
  class_identifier: string;
  time_slots: TimeSlot[];
}

export interface CourseSelection {
  course_name: string;
  selected_option: {
    faculty: string;
    day: string;
    time: string;
    room: string;
    program: string;
    section: string;
    class_identifier: string;
    time_slot: number;
  };
}

export interface TimetableCell {
  course_name: string;
  faculty: string;
  room: string;
  section: string;
}

export interface Conflict {
  existing: TimetableCell;
  new: CourseSelection['selected_option'];
  time_slot: string;
}

export interface TimetableData {
  timetable: Record<string, Record<string, TimetableCell | null>>;
  conflicts: Conflict[];
}

export interface SavedTimetable {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  creator_name?: string;
  is_shared?: boolean;
  selected_courses: CourseSelection[];
  timetable_data: Record<string, Record<string, TimetableCell | null>>;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}
