import { CourseInfo, TimetableData, SectionOption } from '../interface/timetable.types';

class TimetableService {
  private coursesData: Record<string, CourseInfo[]> = {};
  private isLoaded = false;

  async loadTimetableData(): Promise<void> {
    if (this.isLoaded) return;

    try {
      // Load all JSON files from the public/timetables_json directory
      const jsonFiles = [
        'BCE 1A.json', 'BCE 1B.json', 'BCE 1C.json', 'BCE 3A.json', 'BCE 3B.json',
        'BCE 4R.json', 'BCE 5A.json', 'BCE 5B.json', 'BCE 7A.json', 'BCE 7B.json',
        'BCS 1A.json', 'BCS 1B.json', 'BCS 1C.json', 'BCS 1H.json', 'BCS 1R.json',
        'BCS 2A.json', 'BCS 2B.json', 'BCS 2C.json', 'BCS 2H.json', 'BCS 2R.json',
        'BCS 3A.json', 'BCS 3B.json', 'BCS 3C.json', 'BCS 3H.json', 'BCS 3R.json',
        'BCS 4A.json', 'BCS 4B.json', 'BCS 4C.json', 'BCS 4D.json',
        'BCS 5A.json', 'BCS 5B.json', 'BCS 5C.json', 'BCS 5R.json',
        'BCS 6A.json', 'BCS 6B.json', 'BCS 6C.json', 'BCS 6R.json',
        'BCS 7A.json', 'BCS 7B.json', 'BCS 7C.json',
        'BCS 8A.json', 'BCS 8B.json', 'BCS 8C.json', 'BCS 9R.json',
        'BSE 10R.json', 'BSE 11R.json', 'BSE 1A.json', 'BSE 1B.json', 'BSE 1C.json',
        'BSE 1H.json', 'BSE 1R.json', 'BSE 2A.json', 'BSE 2B.json', 'BSE 2C.json',
        'BSE 2H.json', 'BSE 2R.json', 'BSE 3A.json', 'BSE 3B.json', 'BSE 3C.json',
        'BSE 3R.json', 'BSE 4A.json', 'BSE 4B.json', 'BSE 4C.json', 'BSE 4D.json',
        'BSE 4H.json', 'BSE 5A.json', 'BSE 5B.json', 'BSE 5C.json',
        'BSE 6A.json', 'BSE 6B.json', 'BSE 6C.json', 'BSE 6R.json',
        'BSE 7A.json', 'BSE 7B.json', 'BSE 7C.json',
        'BSE 8A.json', 'BSE 8B.json', 'BSE 8C.json', 'BSE 8H.json'
      ];

      for (const jsonFile of jsonFiles) {
        try {
          const response = await fetch(`/timetables_json/${jsonFile}`);
          if (!response.ok) {
            continue;
          }
          
          const jsonData = await response.json();
          const courseInfo = this.parseJsonToTimetable(jsonData, jsonFile);
          
          courseInfo.forEach(course => {
            if (!this.coursesData[course.course_name]) {
              this.coursesData[course.course_name] = [];
            }
            this.coursesData[course.course_name].push(course);
          });
        } catch (error) {
          // Silently skip failed files
        }
      }

      this.isLoaded = true;
    } catch (error) {
      console.error('Error loading timetable data:', error);
      throw error;
    }
  }

  private parseJsonToTimetable(jsonData: any, filename: string): CourseInfo[] {
    const courseInfo: CourseInfo[] = [];
    const section = filename.replace('.json', ''); // BCE 7B, BCS 3A, etc.
    const parts = section.split(' ');
    const program = parts[0]; // BCS, BSE, BCE
    const sectionCode = parts.slice(1).join(' '); // 8C, 1A, etc.

    // Get the time slots for the schedule
    const timeSlots = jsonData.time_slots || [];
    if (!timeSlots.length) {
      return courseInfo;
    }

    // Get the schedule data
    const schedule = jsonData.schedule || {};
    
    // Process each day in the schedule
    Object.keys(schedule).forEach(day => {
      const daySchedule = schedule[day];
      if (!Array.isArray(daySchedule)) return;

      daySchedule.forEach((slot, timeIndex) => {
        if (!slot || timeIndex >= timeSlots.length) return;

        const timeSlot = timeSlots[timeIndex];
        
        // Handle different slot structures
        let courses = [];
        if (slot.course_info) {
          // Single course in slot
          courses = [slot.course_info];
        } else if (Array.isArray(slot)) {
          // Multiple courses in slot
          courses = slot.filter((course: any) => course && course.course_title);
        } else if (slot.course_title) {
          // Direct course object
          courses = [slot];
        }

        courses.forEach((course: any) => {
          if (!course || !course.course_title || course.course_title === '-') return;

          const classIdentifier = `${program} ${sectionCode}`;
          
          const courseData: CourseInfo = {
            course_name: course.course_title.trim(),
            faculty: course.faculty?.trim() || 'TBA',
            room: course.room?.trim() || 'TBA',
            capacity: 'N/A', // Not available in JSON data
            day: day,
            time: timeSlot,
            time_slot: timeIndex,
            program: program,
            section: sectionCode,
            class_identifier: classIdentifier
          };

          courseInfo.push(courseData);
        });
      });
    });

    return courseInfo;
  }

  getCourseOptions(courseName: string): SectionOption[] {
    if (!this.coursesData[courseName]) {
      return [];
    }

    const courses = this.coursesData[courseName];
    const sectionGroups: Record<string, SectionOption> = {};

    courses.forEach(course => {
      const sectionKey = `${course.program}_${course.section}_${course.faculty}`;
      
      if (!sectionGroups[sectionKey]) {
        sectionGroups[sectionKey] = {
          section: course.section,
          program: course.program,
          faculty: course.faculty,
          class_identifier: course.class_identifier,
          time_slots: []
        };
      }

      // Add time slot to section
      sectionGroups[sectionKey].time_slots.push({
        day: course.day,
        time: course.time,
        room: course.room,
        time_slot: course.time_slot
      });
    });

    // Sort time slots and convert to array
    const sectionList = Object.values(sectionGroups);
    sectionList.forEach(section => {
      section.time_slots.sort((a: any, b: any) => {
        const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayDiff = dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day);
        if (dayDiff !== 0) return dayDiff;
        return a.time_slot - b.time_slot;
      });
    });

    return sectionList;
  }

  async getCourses(): Promise<string[]> {
    await this.loadTimetableData();
    return Object.keys(this.coursesData).sort();
  }

  async getCourseFaculties(courseName: string): Promise<string[]> {
    await this.loadTimetableData();
    
    if (!this.coursesData[courseName]) {
      return [];
    }

    const faculties = new Set<string>();
    this.coursesData[courseName].forEach(course => {
      if (course.faculty) {
        faculties.add(course.faculty);
      }
    });

    return Array.from(faculties).sort();
  }

  async getCourseSectionsByFaculty(courseName: string, faculty: string): Promise<any[]> {
    await this.loadTimetableData();
    
    if (!this.coursesData[courseName]) {
      return [];
    }

    const sectionGroups: Record<string, any> = {};
    
    this.coursesData[courseName]
      .filter(course => course.faculty === faculty)
      .forEach(course => {
        const sectionId = course.class_identifier;
        
        if (!sectionGroups[sectionId]) {
          sectionGroups[sectionId] = {
            section: sectionId,
            program: course.program,
            faculty: faculty,
            class_identifier: course.class_identifier,
              time_slots: []
          };
        }

          // Only add unique time slots (by day+time+room)
          const slotKey = `${course.day}|${course.time}|${course.room}`;
    if (!sectionGroups[sectionId].time_slots.some((ts: any) => `${ts.day}|${ts.time}|${ts.room}` === slotKey)) {
            sectionGroups[sectionId].time_slots.push({
              day: course.day,
              time: course.time,
              room: course.room,
              time_slot: course.time_slot
            });
          }
      });

    // Sort time slots and convert to array
    const sectionList = Object.values(sectionGroups);
    sectionList.forEach(section => {
      section.time_slots.sort((a: any, b: any) => {
        const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayDiff = dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day);
        if (dayDiff !== 0) return dayDiff;
        return a.time_slot - b.time_slot;
      });
    });

    return sectionList;
  }

  generateTimetable(selectedCourses: any[]): TimetableData {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const timeSlots = [
      "09:00 to 10:30", "10:30 to 12:00", "12:00 to 13:30", "13:30 to 15:00", 
      "15:00 to 16:30", "16:30 to 18:00", "18:00 to 19:30", "19:30 to 21:00"
    ];

    const timetable: Record<string, Record<string, any>> = {};
    const conflicts: any[] = [];

    // Initialize timetable
    days.forEach(day => {
      timetable[day] = {};
      timeSlots.forEach(time => {
        timetable[day][time] = null;
      });
    });

    // Sort courses by when they were added (assuming newer courses come later)
    // This ensures we detect conflicts with newer courses properly
    selectedCourses.forEach((courseSelection) => {
      const { course_name, selected_option } = courseSelection;
      const { day, time } = selected_option;

      // Check for conflicts
      if (timetable[day] && timetable[day][time] !== null) {
        // Found a conflict - record it
        conflicts.push({
          existing: timetable[day][time],
          new: selected_option,
          time_slot: `${day} ${time}`
        });
        
        // Don't place the new course yet - let conflict resolution handle it
        // But we'll still track it as a conflict
      } else if (timetable[day]) {
        // No conflict, place the course
        timetable[day][time] = {
          course_name: course_name,
          faculty: selected_option.faculty,
          room: selected_option.room,
          section: selected_option.class_identifier
        };
      }
    });

    return { timetable, conflicts };
  }
}

export const timetableService = new TimetableService();
