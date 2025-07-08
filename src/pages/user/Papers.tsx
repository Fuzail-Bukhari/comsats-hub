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
  faculty_id: string;
  year: number;
  semester: string;
  paper_type: string;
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
  const [selectedPaperType, setSelectedPaperType] = useState('');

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
    if (selectedPaperType) filtered = filtered.filter(paper => paper.paper_type === selectedPaperType);

    setFilteredPapers(filtered);
  }, [papers, searchTerm, selectedCourse, selectedTeacher, selectedYear, selectedSemester, selectedPaperType]);

  const fetchPapers = async () => {
    try {
      setLoading(true);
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
    setSelectedPaperType('');
  };

  const getFileIcon = (fileType: string) => {
    const iconMap: { [key: string]: JSX.Element } = {
      'pdf': <FileText className="h-8 w-8 text-red-600" />,
      'docx': <FileText className="h-8 w-8 text-blue-600" />,
      'txt': <FileText className="h-8 w-8 text-text-midgray" />,
      'default': <FileText className="h-8 w-8 text-accent" />,
    };
    const fileExtension = (fileType || '').split('.')?.pop()?.toLowerCase() || 'default';
    return iconMap[fileExtension] || iconMap['default'];
  };

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary p-4 sm:p-8">
      {/* Header Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-2 mb-6"
      >
        <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-accent to-accent-hover bg-clip-text text-transparent">
          Academic Papers Repository
        </h1>
        <p className="text-lg text-text-secondary">Explore and download course materials shared by the community</p>
      </motion.div>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="flex items-center p-4 bg-status-error-bg text-status-error-text rounded-xl border border-status-error-hover mb-6"
          >
            <X className="h-5 w-5 mr-3" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filters Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="bg-bg-secondary/80 backdrop-blur-sm rounded-2xl shadow-sm border border-bg-tertiary mb-8"
      >
        <div className="px-6 py-5">
          <details className="group">
            <summary className="flex items-center justify-between cursor-pointer list-none">
              <div className="flex items-center space-x-2">
                <Filter className="h-5 w-5 text-accent" />
                <span className="text-lg font-medium text-text-primary">Filter Papers</span>
              </div>
              <ChevronDown className="h-5 w-5 text-text-secondary transform group-open:-rotate-180 transition-transform duration-200" />
            </summary>

            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="mt-6 space-y-6">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-text-secondary" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search papers by title, course, or teacher..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-bg-tertiary rounded-lg focus:ring-2 focus:ring-accent/50 focus:border-accent/50 bg-bg-primary text-text-primary placeholder:text-text-secondary shadow-inner"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                  <Select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    icon={<BookOpen className="h-5 w-5 text-text-secondary" />}
                    options={courses}
                    placeholder="All Courses"
                  />

                  <Select
                    value={selectedTeacher}
                    onChange={(e) => setSelectedTeacher(e.target.value)}
                    icon={<User className="h-5 w-5 text-text-secondary" />}
                    options={teachers}
                    placeholder="All Teachers"
                  />

                  <Select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    icon={<Calendar className="h-5 w-5 text-text-secondary" />}
                    options={years}
                    placeholder="All Years"
                  />

                  <Select
                    value={selectedSemester}
                    onChange={(e) => setSelectedSemester(e.target.value)}
                    icon={<TerminalSquare className="h-5 w-5 text-text-secondary" />}
                    options={['Spring', 'Summer', 'Fall', 'Winter']}
                    placeholder="All Semesters"
                  />

                  <Select
                    value={selectedPaperType}
                    onChange={(e) => setSelectedPaperType(e.target.value)}
                    icon={<FileText className="h-5 w-5 text-text-secondary" />}
                    options={['Mid', 'Terminal']}
                    placeholder="All Paper Types"
                  />

                  <motion.button
                    onClick={resetFilters}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="h-[42px] flex items-center justify-center space-x-2 px-4 border border-bg-tertiary rounded-lg hover:border-accent/50 transition-all text-text-primary bg-bg-primary"
                  >
                    <X className="h-4 w-4 text-text-secondary" />
                    <span>Clear Filters</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </details>
        </div>
      </motion.div>

      {/* Papers Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {loading ? (
            Array(6).fill(0).map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.05 }}
                className="bg-bg-secondary rounded-xl shadow-sm border border-bg-tertiary p-6"
              >
                <Skeleton height={120} className="mb-4 rounded-lg" />
                <Skeleton count={3} className="mb-2" />
              </motion.div>
            ))
          ) : filteredPapers.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="col-span-full text-center py-16 bg-bg-secondary rounded-xl border border-dashed border-bg-tertiary/50"
            >
              <div className="text-text-secondary mb-4">No papers found matching your criteria</div>
              <motion.button
                onClick={resetFilters}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="text-accent hover:text-accent-hover font-medium"
              >
                Clear all filters
              </motion.button>
            </motion.div>
          ) : (
            filteredPapers.map((paper, index) => (
              <motion.div
                key={paper.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: index * 0.05, type: 'spring', stiffness: 100 }}
                whileHover={{ 
                  y: -4,
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)'
                }}
                className="group bg-bg-secondary rounded-xl shadow-sm hover:shadow-md transition-all border border-bg-tertiary overflow-hidden"
              >
                <div className="p-6 space-y-4">
                  <motion.div 
                    whileHover={{ scale: 1.1 }}
                    className="flex justify-center"
                  >
                    <div className="p-3 bg-accent/10 rounded-xl">
                      {getFileIcon(paper.file_type)}
                    </div>
                  </motion.div>

                  <h3 className="text-lg font-medium text-text-primary text-center group-hover:text-accent transition-colors line-clamp-2">
                    {paper.title}
                  </h3>

                  <div className="flex flex-col items-center space-y-2 text-sm text-text-secondary">
                    <div className="flex items-center space-x-2">
                      <BookOpen className="h-4 w-4" />
                      <span className="line-clamp-1">{paper.course}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4" />
                      <span className="line-clamp-1">{paper.teacher}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4" />
                      <span>{paper.year} {paper.semester}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4 w-4" />
                      <span className="font-medium text-accent">{paper.paper_type} Paper</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-bg-tertiary">
                    <div className="flex items-center space-x-1 text-sm text-text-secondary">
                      <Download className="h-4 w-4" />
                      <span>{paper.download_count || 0}</span>
                    </div>
                    <motion.button
                      onClick={() => handleDownload(paper)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="flex items-center space-x-2 px-4 py-2 bg-accent text-text-tertiary rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50 shadow-sm"
                      disabled={!session}
                    >
                      <Download className="h-4 w-4" />
                      <span>Download</span>
                    </motion.button>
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
      className="w-full pl-10 pr-3 py-2.5 text-sm border border-bg-tertiary rounded-lg focus:ring-2 focus:ring-accent focus:border-accent appearance-none bg-bg-primary text-text-primary shadow-inner"
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
      <ChevronDown className="h-4 w-4 text-text-secondary" />
    </div>
  </div>
);

export default UserPapers;