import { timetableService } from '../services/timetableService';

// Mock API endpoints that would normally be handled by a backend
export class TimetableAPI {
  static async getCourses(): Promise<string[]> {
    return await timetableService.getCourses();
  }

  static async getCourseFaculties(courseName: string): Promise<string[]> {
    return await timetableService.getCourseFaculties(courseName);
  }

  static async getCourseSectionsByFaculty(courseName: string, faculty: string): Promise<any[]> {
    return await timetableService.getCourseSectionsByFaculty(courseName, faculty);
  }

  static generateTimetable(selectedCourses: any[]): any {
    return timetableService.generateTimetable(selectedCourses);
  }
}

// Setup mock API endpoints for development
if (typeof window !== 'undefined') {
  // Override fetch for our specific API endpoints
  const originalFetch = window.fetch;
  
  window.fetch = async function(url: string | URL | Request, options?: RequestInit) {
    const urlString = url.toString();
    
    // Handle timetable API endpoints
    if (urlString.includes('/api/timetable/courses')) {
      const courses = await TimetableAPI.getCourses();
      return new Response(JSON.stringify(courses), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    if (urlString.includes('/api/timetable/course-faculty/')) {
      const courseName = decodeURIComponent(urlString.split('/course-faculty/')[1]);
      const faculties = await TimetableAPI.getCourseFaculties(courseName);
      return new Response(JSON.stringify(faculties), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    if (urlString.includes('/api/timetable/course-sections/')) {
      const parts = urlString.split('/course-sections/')[1].split('/');
      const courseName = decodeURIComponent(parts[0]);
      const faculty = decodeURIComponent(parts[1]);
      const sections = await TimetableAPI.getCourseSectionsByFaculty(courseName, faculty);
      return new Response(JSON.stringify(sections), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    if (urlString.includes('/api/timetable/generate') && options?.method === 'POST') {
      const body = await (options.body as string);
      const data = JSON.parse(body);
      const result = TimetableAPI.generateTimetable(data.courses);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // For all other requests, use the original fetch
    return originalFetch(url, options);
  };
}
