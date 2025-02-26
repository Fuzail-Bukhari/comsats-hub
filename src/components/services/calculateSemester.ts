export const calculateSemester = (startingYear: string | null, endingYear: string | null): string => {
    if (!startingYear || !endingYear) {
      return 'N/A';
    }
  
    const currentDate = new Date(); // Today: Feb 26, 2025
    const startDate = new Date(startingYear); // e.g., Sep 2023
    const endDate = new Date(endingYear); // e.g., Jan 2027
  
    // Validate dates
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || startDate >= endDate) {
      return 'Invalid dates';
    }
  
    // Define session durations (months are 0-based in JS: 0 = Jan, 8 = Sep, etc.)
    const isFallStart = startDate.getMonth() >= 8; // September (8) to February (1)
    const sessionLength = 6; // Each session (Fall or Spring) is 6 months
  
    // Calculate total semesters (capped at 8)
    const totalMonths = (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth());
    const totalSemesters = Math.min(Math.floor(totalMonths / sessionLength), 8);
  
    // Calculate elapsed months from start to now
    const elapsedMonths = (currentDate.getFullYear() - startDate.getFullYear()) * 12 + (currentDate.getMonth() - startDate.getMonth());
  
    // Determine current semester (1-based)
    let currentSemester = Math.floor(elapsedMonths / sessionLength) + 1;
    currentSemester = Math.min(currentSemester, totalSemesters); // Cap at total semesters
  
    // Adjust for current session status
    const currentMonth = currentDate.getMonth(); // 0-11
    let sessionStatus = '';
    if (isFallStart) {
      // Fall: Sep (8) - Feb (1), Spring: Mar (2) - Aug (7)
      if (currentMonth >= 8 || currentMonth <= 1) {
        // In Fall session (Sep-Feb)
        sessionStatus = currentSemester <= totalSemesters ? 'Fall' : 'Completed';
      } else if (currentMonth >= 2 && currentMonth <= 7) {
        // In Spring session (Mar-Aug)
        sessionStatus = currentSemester < totalSemesters ? 'Spring' : 'Completed';
        currentSemester = Math.min(currentSemester + 1, totalSemesters); // Spring is next semester
      }
    } else {
      // Spring: Mar (2) - Aug (7), Fall: Sep (8) - Feb (1)
      if (currentMonth >= 2 && currentMonth <= 7) {
        // In Spring session
        sessionStatus = currentSemester <= totalSemesters ? 'Spring' : 'Completed';
      } else if (currentMonth >= 8 || currentMonth <= 1) {
        // In Fall session
        sessionStatus = currentSemester < totalSemesters ? 'Fall' : 'Completed';
        currentSemester = Math.min(currentSemester + 1, totalSemesters); // Fall is next semester
      }
    }
  
    // Handle edge case: If past end date
    if (currentDate > endDate) {
      return `Semester ${totalSemesters} Completed`;
    }
  
    // Your example: Start Sep 2023, now Feb 26, 2025
    // Elapsed: 17 months, Semester 3 (Fall) ended, Semester 4 (Spring) starts Mar 2025
    if (currentSemester > totalSemesters) {
      return `Semester ${totalSemesters} Completed`;
    }
  
    return currentSemester === totalSemesters && sessionStatus === 'Completed'
      ? `Semester ${currentSemester} Completed`
      : `Semester ${currentSemester} (${sessionStatus})`;
  };