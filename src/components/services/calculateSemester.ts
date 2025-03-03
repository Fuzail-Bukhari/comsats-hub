export const calculateSemester = (startingYear: string | null, endingYear: string | null): string => {
  if (!startingYear || !endingYear) {
    return 'N/A';
  }

  const currentDate = new Date();
  const startDate = new Date(startingYear);
  const endDate = new Date(endingYear);

  // Validate dates
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || startDate >= endDate) {
    return 'Invalid dates';
  }

  // Calculate total semesters (8 semesters = 4 years)
  const totalSemesters = 8;

  // Calculate years and semesters since start
  const yearDiff = currentDate.getFullYear() - startDate.getFullYear();
  const monthDiff = currentDate.getMonth() - startDate.getMonth();

  // Calculate total months passed
  const totalMonthsPassed = yearDiff * 12 + monthDiff;

  // Calculate current semester number (1-8)
  let currentSemester = Math.floor(totalMonthsPassed / 6) + 1;
  
  // Cap at total semesters
  currentSemester = Math.min(currentSemester, totalSemesters);

  // Determine semester type (Fall/Spring)
  const startMonth = startDate.getMonth(); // 0-11 (Jan-Dec)
  const isFallStart = startMonth >= 8; // September (8) start
  
  // Determine current session
  let semesterType = 'Spring';
  if (isFallStart) {
    // Fall: Sep-Feb (months 8-1), Spring: Mar-Aug (months 2-7)
    const currentMonth = currentDate.getMonth();
    semesterType = (currentMonth >= 8 || currentMonth <= 1) ? 'Fall' : 'Spring';
  } else {
    // Spring: Mar-Aug (months 2-7), Fall: Sep-Feb (months 8-1)
    const currentMonth = currentDate.getMonth();
    semesterType = (currentMonth >= 2 && currentMonth <= 7) ? 'Spring' : 'Fall';
  }

  // For September 2023 - August 2027 example:
  // - Each year has 2 semesters (Fall + Spring)
  // - Total 8 semesters (4 years)
  // - Current semester calculation based on 6-month intervals

  // Handle completion case
  if (currentDate > endDate) {
    return `Semester ${totalSemesters} Completed`;
  }

  return `Semester ${currentSemester} (${semesterType})`;
};