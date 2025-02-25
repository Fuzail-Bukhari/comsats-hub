import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { 
  Download, 
  Search, 
  FileText, 
  Calendar, 
  User, 
  X, 
  Filter,
  BookOpen,
  TerminalSquare,
  ChevronDown 
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { motion, AnimatePresence } from 'framer-motion';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

interface Paper {
  id: string;
  title: string;
  course: string;
  teacher: string;
  year: number;
  semester: string;
  file_url: string;
  file_type: string;
  download_count: number;
  created_at: string;
}

interface SelectProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  icon: React.ReactNode;
  options: string[] | number[];
  placeholder: string;
}

const UserPapers: React.FC = () => {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [filteredPapers, setFilteredPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { session } = useAuthStore();

  // Search and filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');

  // Unique values for filters
  const [courses, setCourses] = useState<string[]>([]);
  const [teachers, setTeachers] = useState<string[]>([]);
  const [years, setYears] = useState<number[]>([]);

  useEffect(() => {
    fetchPapers();
  }, []);

  useEffect(() => {
    if (papers.length > 0) {
      setCourses([...new Set(papers.map(p => p.course))].sort());
      setTeachers([...new Set(papers.map(p => p.teacher))].sort());
      setYears([...new Set(papers.map(p => p.year))].sort((a, b) => b - a));
    }
  }, [papers]);

  useEffect(() => {
    let filtered = [...papers];

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(paper =>
        paper.title.toLowerCase().includes(search) ||
        paper.course.toLowerCase().includes(search) ||
        paper.teacher.toLowerCase().includes(search)
      );
    }

    if (selectedCourse) filtered = filtered.filter(paper => paper.course === selectedCourse);
    if (selectedTeacher) filtered = filtered.filter(paper => paper.teacher === selectedTeacher);
    if (selectedYear) filtered = filtered.filter(paper => paper.year === parseInt(selectedYear));
    if (selectedSemester) filtered = filtered.filter(paper => paper.semester === selectedSemester);

    setFilteredPapers(filtered);
  }, [papers, searchTerm, selectedCourse, selectedTeacher, selectedYear, selectedSemester]);

  const fetchPapers = async () => {
    try {
      const { data, error } = await supabase
        .from('papers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPapers(data || []);
      setFilteredPapers(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (paper: Paper) => {
    try {
      if (!session) throw new Error('You must be logged in to download papers.');

      const userId = session.user.id;

      // Check if the user has already downloaded the paper
      const { data: existingDownload, error: selectError } = await supabase
        .from('downloads')
        .select('*')
        .match({ user_id: userId, paper_id: paper.id });

      if (selectError) throw selectError;

      if (!existingDownload || existingDownload.length === 0) {
        // Begin transaction
        const { error: insertError } = await supabase
          .from('downloads')
          .insert([{ user_id: userId, paper_id: paper.id }])
          .select();

        if (insertError) {
          if (insertError.code === '23505') { // Unique violation
            console.log('Already downloaded');
          } else {
            throw insertError;
          }
        } else {
          // Update download count
          const { error: updateError } = await supabase.rpc('increment_download_count', {
            paper_id: paper.id
          });

          if (updateError) throw updateError;
        }
      }

      // Open the file in a new tab
      window.open(paper.file_url, '_blank');

      // Refresh the papers list to show updated download count
      await fetchPapers();
    } catch (err: any) {
      console.error('Download error:', err);
      setError(err.message);
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCourse('');
    setSelectedTeacher('');
    setSelectedYear('');
    setSelectedSemester('');
  };

  const getFileIcon = (fileType: string) => {
    const iconMap: { [key: string]: JSX.Element } = {
      'pdf': <FileText className="h-8 w-8 text-red-600" />,
      'docx': <FileText className="h-8 w-8 text-blue-600" />,
      'txt': <FileText className="h-8 w-8 text-gray-600" />,
      'default': <FileText className="h-8 w-8 text-accentColor" />,
    };
    const fileExtension = (fileType || '').split('.')?.pop()?.toLowerCase() || 'default';
    return iconMap[fileExtension] || iconMap['default'];
  };

  return (
    <div className="min-h-screen bg-primaryBg text-textPrimary p-8">
      {/* Header Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-2 mb-2"
      >
        <h1 className="text-3xl md:text-4xl font-bold">
          Academic Papers Repository
        </h1>
        <p className="text-lg text-textSecondary">Explore and download course materials shared by the community</p>
      </motion.div>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center p-4 bg-red-50 border border-red-200 rounded-xl"
          >
            <X className="h-5 w-5 text-red-600 mr-3" />
            <span className="text-red-600">{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filters Section */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-secondaryBg/80 backdrop-blur-sm border border-tertiaryBg rounded-2xl shadow-sm"
      >
        <div className="px-6 py-5">
          <details className="group">
            <summary className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center space-x-2">
                <Filter className="h-5 w-5 text-accentColor" />
                <span className="text-lg font-medium text-textPrimary">Filter Papers</span>
              </div>
              <ChevronDown className="h-5 w-5 text-textSecondary transform group-open:-rotate-180 transition-transform" />
            </summary>

            <div className="mt-6 space-y-6">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-textSecondary" />
                </div>
                <input
                  type="text"
                  placeholder="Search papers by title, course, or teacher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-tertiaryBg rounded-lg focus:ring-2 focus:ring-accentColor focus:border-accentColor bg-primaryBg text-textPrimary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <Select
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  icon={<BookOpen className="h-5 w-5 text-textSecondary" />}
                  options={courses}
                  placeholder="All Courses"
                />

                <Select
                  value={selectedTeacher}
                  onChange={(e) => setSelectedTeacher(e.target.value)}
                  icon={<User className="h-5 w-5 text-textSecondary" />}
                  options={teachers}
                  placeholder="All Teachers"
                />

                <Select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  icon={<Calendar className="h-5 w-5 text-textSecondary" />}
                  options={years}
                  placeholder="All Years"
                />

                <Select
                  value={selectedSemester}
                  onChange={(e) => setSelectedSemester(e.target.value)}
                  icon={<TerminalSquare className="h-5 w-5 text-textSecondary" />}
                  options={['Spring', 'Summer', 'Fall', 'Winter']}
                  placeholder="All Semesters"
                />

                <button
                  onClick={resetFilters}
                  className="h-[42px] flex items-center justify-center space-x-2 px-4 border border-tertiaryBg rounded-lg hover:border-tertiaryBg transition-colors text-textPrimary"
                >
                  <X className="h-4 w-4 text-textSecondary" />
                  <span>Clear Filters</span>
                </button>
              </div>
            </div>
          </details>
        </div>
      </motion.div>

      {/* Papers Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
        <AnimatePresence>
          {loading ? (
            Array(6).fill(0).map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-secondaryBg rounded-xl shadow-sm border border-tertiaryBg p-6"
              >
                <Skeleton height={120} className="mb-4 rounded-lg" />
                <Skeleton count={3} className="mb-2" />
              </motion.div>
            ))
          ) : filteredPapers.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="col-span-full text-center py-16"
            >
              <div className="text-textSecondary mb-4">No papers found matching your criteria</div>
              <button
                onClick={resetFilters}
                className="text-accentColor hover:text-accentColor/90 font-medium"
              >
                Clear all filters
              </button>
            </motion.div>
          ) : (
            filteredPapers.map((paper, index) => (
              <motion.div
                key={paper.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: index * 0.05 }}
                className="group bg-secondaryBg rounded-xl shadow-sm hover:shadow-md transition-all border border-tertiaryBg"
              >
                <div className="p-6 space-y-4">
                  <div className="flex justify-center">
                    <div className="p-3 bg-accentColor/10 rounded-xl">
                      {getFileIcon(paper.file_type)}
                    </div>
                  </div>

                  <h3 className="text-lg font-medium text-textPrimary text-center group-hover:text-accentColor transition-colors">
                    {paper.title}
                  </h3>

                  <div className="flex flex-col items-center space-y-2 text-sm text-textSecondary">
                    <div className="flex items-center space-x-2">
                      <BookOpen className="h-4 w-4" />
                      <span>{paper.course}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4" />
                      <span>{paper.teacher}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4" />
                      <span>{paper.year} {paper.semester}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-tertiaryBg">
                    <div className="flex items-center space-x-1 text-sm text-textSecondary">
                      <Download className="h-4 w-4" />
                      <span>{paper.download_count || 0}</span>
                    </div>
                    <button
                      onClick={() => handleDownload(paper)}
                      className="flex items-center space-x-2 px-4 py-2 bg-accentColor text-textTertiary rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                      disabled={!session}
                    >
                      <Download className="h-4 w-4" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// Reusable Select Component
const Select: React.FC<SelectProps> = ({ value, onChange, icon, options, placeholder }) => (
  <div className="relative">
    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
      {icon}
    </div>
    <select
      value={value}
      onChange={onChange}
      className="w-full pl-10 pr-3 py-2.5 text-sm border border-tertiaryBg rounded-lg focus:ring-2 focus:ring-accentColor focus:border-accentColor appearance-none bg-primaryBg text-textPrimary"
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
      <ChevronDown className="h-4 w-4 text-textSecondary" />
    </div>
  </div>
);

export default UserPapers;