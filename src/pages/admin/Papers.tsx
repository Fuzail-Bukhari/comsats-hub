import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, Trash2, Download, Edit2, X, Check, 
  FileText, BookOpen, User, Calendar, DownloadCloud
} from 'lucide-react';
import Button from '../../components/ui/button';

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
  file_size: number;
  download_count: number;
  created_at: string;
}

interface Faculty {
  id: string;
  name: string;
  department: string;
  designation: string;
}

const AdminPapers = () => {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [databaseReady, setDatabaseReady] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    course: '',
    teacher: '',
    faculty_id: '',
    year: new Date().getFullYear(),
    semester: 'Spring',
    paper_type: 'Mid'
  });
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({
    title: '',
    course: '',
    teacher: '',
    faculty_id: '',
    year: new Date().getFullYear(),
    semester: 'Spring',
    paper_type: 'Mid'
  });

  useEffect(() => {
    fetchPapers();
    fetchFaculties();
    testDatabaseSetup();
  }, []);

  const testDatabaseSetup = async () => {
    try {
      // console.log('Testing database setup...');
      
      // Test if new columns exist
      const { error } = await supabase
        .from('papers')
        .select('id, faculty_id, paper_type')
        .limit(1);

      if (error) {
        console.error('Database columns missing:', error);
        // console.log('Will proceed with legacy mode (without new columns)');
        setDatabaseReady(false);
        return;
      }

      // console.log('Database columns check passed');
      
      // Test faculties table
      const { error: facultiesError } = await supabase
        .from('faculties')
        .select('id, name')
        .limit(1);

      if (facultiesError) {
        console.error('Faculties table error:', facultiesError);
        // console.log('Will proceed with legacy mode (without faculties)');
        setDatabaseReady(false);
        return;
      }

      // console.log('Database setup test completed successfully');
      setDatabaseReady(true);
      
    } catch (err: any) {
      console.error('Database setup test failed:', err);
      // console.log('Will proceed with legacy mode');
      setDatabaseReady(false);
    }
  };

  const fetchFaculties = async () => {
    try {
      const { data, error } = await supabase
        .from('faculties')
        .select('id, name, department, designation')
        .order('name');

      if (error) throw error;
      setFaculties(data || []);
    } catch (err: any) {
      console.error('Error fetching faculties:', err.message);
    }
  };

  const fetchPapers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('papers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPapers(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
    }
  };

  const checkDuplicatePaper = async (faculty_id: string, year: number, semester: string, paper_type: string) => {
    try {
      // console.log('Checking duplicate with params:', { faculty_id, year, semester, paper_type });
      
      const { data, error } = await supabase
        .from('papers')
        .select('id, title, course')
        .eq('faculty_id', faculty_id)
        .eq('year', year)
        .eq('semester', semester)
        .eq('paper_type', paper_type);

      if (error) {
        console.error('Duplicate check error:', error);
        throw error;
      }

      // console.log('Duplicate check result:', data);
      return data && data.length > 0 ? data[0] : null;
    } catch (err: any) {
      console.error('Error checking duplicate paper:', err.message);
      throw err; // Re-throw to be caught by the calling function
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      // console.log('Starting upload process...');
      // console.log('Form data:', formData);
      // console.log('Database ready:', databaseReady);
      
      // Only check for duplicates if database is ready
      if (databaseReady) {
        // console.log('Checking for duplicate papers...');
        const duplicatePaper = await checkDuplicatePaper(
          formData.faculty_id,
          formData.year,
          formData.semester,
          formData.paper_type
        );

        if (duplicatePaper) {
          const facultyName = faculties.find(f => f.id === formData.faculty_id)?.name || 'this faculty';
          throw new Error(`A ${formData.paper_type} paper for ${facultyName} already exists for ${formData.year} ${formData.semester}. (Existing paper: "${duplicatePaper.title}" - ${duplicatePaper.course})`);
        }
      } else {
        // console.log('Skipping duplicate check (database not ready)');
      }

      // console.log('Proceeding with upload...');
      
      // Upload file
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).slice(2)}_${Date.now()}.${fileExt}`;
      
      // console.log('Uploading file to storage...', fileName);
      const { error: uploadError } = await supabase.storage
        .from('papers')
        .upload(fileName, file);

      if (uploadError) {
        console.error('File upload error:', uploadError);
        throw uploadError;
      }

      // console.log('File uploaded successfully, getting public URL...');
      
      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('papers')
        .getPublicUrl(fileName);

      // console.log('Public URL obtained:', publicUrl);
      
      // Create record - use different data based on database readiness
      let insertData: any = {
        title: formData.title,
        course: formData.course,
        teacher: formData.teacher,
        year: formData.year,
        semester: formData.semester,
        file_url: publicUrl,
        file_type: fileExt,
        file_size: file.size,
      };

      // Add new fields only if database is ready
      if (databaseReady) {
        insertData.faculty_id = formData.faculty_id;
        insertData.paper_type = formData.paper_type;
      }
      
      // console.log('Inserting paper record into database...', insertData);
      
      const { error: insertError } = await supabase
        .from('papers')
        .insert([insertData]);

      if (insertError) {
        console.error('Database insert error:', insertError);
        throw insertError;
      }

      // console.log('Paper record inserted successfully');

      // Reset form
      setFormData({
        title: '',
        course: '',
        teacher: '',
        faculty_id: '',
        year: new Date().getFullYear(),
        semester: 'Spring',
        paper_type: 'Mid'
      });
      setFile(null);
      (document.getElementById('file') as HTMLInputElement).value = '';
      
      // console.log('Form reset, fetching updated papers...');
      fetchPapers();
      // console.log('Upload process completed successfully');
      
    } catch (err: any) {
      console.error('Upload error:', err);
      
      // Handle HTTP 409 Conflict errors (from Supabase REST API) and database constraint errors
      if (err.message?.includes('409') || err.status === 409 || err.code === '23505') {
        const facultyName = faculties.find(f => f.id === formData.faculty_id)?.name || 'this faculty';
        setError(`Cannot upload: A ${formData.paper_type} paper for ${facultyName} already exists for ${formData.year} ${formData.semester}. Please choose a different paper type, year, or semester.`);
      } else {
        setError(err.message);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, fileUrl: string) => {
    if (!confirm('Are you sure you want to delete this paper?')) return;
    
    try {
      // Delete file
      const fileName = fileUrl.split('/').pop();
      if (fileName) {
        await supabase.storage.from('papers').remove([fileName]);
      }

      // Delete record
      const { error } = await supabase.from('papers').delete().eq('id', id);
      if (error) throw error;

      fetchPapers();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const startEditing = (paper: Paper) => {
    setEditingId(paper.id);
    setEditData({
      title: paper.title,
      course: paper.course,
      teacher: paper.teacher,
      faculty_id: paper.faculty_id,
      year: paper.year,
      semester: paper.semester,
      paper_type: paper.paper_type
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const handleUpdate = async (id: string) => {
    try {
      // Check for duplicates before updating (only if database is ready)
      if (databaseReady) {
        // console.log('Checking for duplicate papers before update...');
        const duplicatePaper = await checkDuplicatePaper(
          editData.faculty_id,
          editData.year,
          editData.semester,
          editData.paper_type
        );

        // If duplicate exists and it's not the same paper we're updating
        if (duplicatePaper && duplicatePaper.id !== id) {
          const facultyName = faculties.find(f => f.id === editData.faculty_id)?.name || 'this faculty';
          throw new Error(`Cannot update: A ${editData.paper_type} paper for ${facultyName} already exists for ${editData.year} ${editData.semester}. (Existing paper: "${duplicatePaper.title}" - ${duplicatePaper.course})`);
        }
      }

      const { error } = await supabase
        .from('papers')
        .update(editData)
        .eq('id', id);

      if (error) {
        // Handle specific database constraint errors
        if (error.code === '23505') { // Unique constraint violation
          const facultyName = faculties.find(f => f.id === editData.faculty_id)?.name || 'this faculty';
          throw new Error(`Cannot update: A ${editData.paper_type} paper for ${facultyName} already exists for ${editData.year} ${editData.semester}.`);
        }
        throw error;
      }

      setEditingId(null);
      fetchPapers();
    } catch (err: any) {
      console.error('Update error:', err);
      
      // Handle HTTP 409 Conflict errors (from Supabase REST API)
      if (err.message?.includes('409') || err.status === 409 || err.code === '23505') {
        const facultyName = faculties.find(f => f.id === editData.faculty_id)?.name || 'this faculty';
        setError(`Cannot update: A ${editData.paper_type} paper for ${facultyName} already exists for ${editData.year} ${editData.semester}. Please choose a different paper type, year, or semester.`);
      } else {
        setError(err.message);
      }
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 dark:from-gray-900 dark:to-gray-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
              Papers Management
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Upload and manage academic papers
            </p>
            {!databaseReady && (
              <button
                onClick={testDatabaseSetup}
                className="mt-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                Retry Database Check
              </button>
            )}
          </div>
        </motion.div>

        {/* Upload Form */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-700"
        >
          <div className="p-6 md:p-8">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-3">
              <Upload className="text-indigo-600 dark:text-indigo-400" />
              Upload New Paper
            </h3>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mb-6 p-4 rounded-lg bg-rose-100 dark:bg-rose-900/30 text-rose-800 dark:text-rose-200"
                >
                  {error}
                </motion.div>
              )}
              
              {!databaseReady && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 p-4 rounded-lg bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200"
                >
                  <strong>Notice:</strong> Database migration pending. Faculty and paper type features are disabled. 
                  Please run the migration script to enable duplicate prevention.
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className={`grid grid-cols-1 gap-6 md:grid-cols-2 ${databaseReady ? 'lg:grid-cols-5' : 'lg:grid-cols-3'}`}>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Title
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    required
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Course
                  </label>
                  <input
                    type="text"
                    value={formData.course}
                    onChange={(e) => setFormData({...formData, course: e.target.value})}
                    required
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Teacher
                  </label>
                  <input
                    type="text"
                    value={formData.teacher}
                    onChange={(e) => setFormData({...formData, teacher: e.target.value})}
                    required
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                {databaseReady && (
                  <>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Faculty
                      </label>
                      <select
                        value={formData.faculty_id}
                        onChange={(e) => setFormData({...formData, faculty_id: e.target.value})}
                        required
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option value="">Select Faculty</option>
                        {faculties.map((faculty) => (
                          <option key={faculty.id} value={faculty.id}>
                            {faculty.name} - {faculty.department}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Paper Type
                      </label>
                      <select
                        value={formData.paper_type}
                        onChange={(e) => setFormData({...formData, paper_type: e.target.value})}
                        required
                        className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option value="Mid">Mid Paper</option>
                        <option value="Terminal">Terminal Paper</option>
                      </select>
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Year
                  </label>
                  <input
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData({...formData, year: parseInt(e.target.value)})}
                    required
                    min="2000"
                    max={new Date().getFullYear()}
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Semester
                  </label>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData({...formData, semester: e.target.value})}
                    required
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option>Spring</option>
                    <option>Summer</option>
                    <option>Fall</option>
                    <option>Winter</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Paper File (PDF/DOC)
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="flex-1 cursor-pointer">
                      <input
                        type="file"
                        id="file"
                        onChange={handleFileChange}
                        required
                        accept=".pdf,.doc,.docx"
                        className="sr-only"
                      />
                      <div className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors truncate">
                        {file ? file.name : 'Choose file...'}
                      </div>
                    </label>
                    {file && (
                      <button
                        type="button"
                        onClick={() => setFile(null)}
                        className="p-2 text-gray-500 hover:text-rose-500 transition-colors"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={uploading}
                  variant="primary"
                  className="flex items-center gap-2 px-6 py-3"
                >
                  {uploading ? (
                    <>
                      <span className="animate-pulse">Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-5 w-5" />
                      Upload Paper
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </motion.div>

        {/* Papers List */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-700"
        >
          <div className="p-6 md:p-8">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-3">
              <FileText className="text-indigo-600 dark:text-indigo-400" />
              Uploaded Papers
            </h3>

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-indigo-500"></div>
              </div>
            ) : papers.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-4 text-gray-600 dark:text-gray-400">
                  No papers uploaded yet
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700/50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Title</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Details</th>
                      {databaseReady && (
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Faculty & Type</th>
                      )}
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">File Info</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {papers.map((paper) => (
                      <motion.tr 
                        key={paper.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {editingId === paper.id ? (
                              <input
                                value={editData.title}
                                onChange={(e) => setEditData({...editData, title: e.target.value})}
                                className="w-full px-3 py-1 rounded border border-gray-300 dark:border-gray-600 bg-transparent"
                              />
                            ) : (
                              paper.title
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="space-y-1">
                            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                              <BookOpen className="mr-2 h-4 w-4 flex-shrink-0" />
                              {editingId === paper.id ? (
                                <input
                                  value={editData.course}
                                  onChange={(e) => setEditData({...editData, course: e.target.value})}
                                  className="w-full px-3 py-1 rounded border border-gray-300 dark:border-gray-600 bg-transparent"
                                />
                              ) : (
                                paper.course
                              )}
                            </div>
                            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                              <User className="mr-2 h-4 w-4 flex-shrink-0" />
                              {editingId === paper.id ? (
                                <input
                                  value={editData.teacher}
                                  onChange={(e) => setEditData({...editData, teacher: e.target.value})}
                                  className="w-full px-3 py-1 rounded border border-gray-300 dark:border-gray-600 bg-transparent"
                                />
                              ) : (
                                paper.teacher
                              )}
                            </div>
                            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                              <Calendar className="mr-2 h-4 w-4 flex-shrink-0" />
                              {editingId === paper.id ? (
                                <div className="flex gap-2">
                                  <input
                                    type="number"
                                    value={editData.year}
                                    onChange={(e) => setEditData({...editData, year: parseInt(e.target.value)})}
                                    className="w-20 px-3 py-1 rounded border border-gray-300 dark:border-gray-600 bg-transparent"
                                  />
                                  <select
                                    value={editData.semester}
                                    onChange={(e) => setEditData({...editData, semester: e.target.value})}
                                    className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 bg-transparent"
                                  >
                                    <option>Spring</option>
                                    <option>Summer</option>
                                    <option>Fall</option>
                                    <option>Winter</option>
                                  </select>
                                </div>
                              ) : (
                                `${paper.year} ${paper.semester}`
                              )}
                            </div>
                          </div>
                        </td>
                        {databaseReady && (
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="space-y-1">
                              <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                                <User className="mr-2 h-4 w-4 flex-shrink-0" />
                                {editingId === paper.id ? (
                                  <select
                                    value={editData.faculty_id}
                                    onChange={(e) => setEditData({...editData, faculty_id: e.target.value})}
                                    className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 bg-transparent"
                                  >
                                    <option value="">Select Faculty</option>
                                    {faculties.map((faculty) => (
                                      <option key={faculty.id} value={faculty.id}>
                                        {faculty.name}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  faculties.find(f => f.id === paper.faculty_id)?.name || 'Unknown Faculty'
                                )}
                              </div>
                              <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                                <FileText className="mr-2 h-4 w-4 flex-shrink-0" />
                                {editingId === paper.id ? (
                                  <select
                                    value={editData.paper_type}
                                    onChange={(e) => setEditData({...editData, paper_type: e.target.value})}
                                    className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 bg-transparent"
                                  >
                                    <option value="Mid">Mid Paper</option>
                                    <option value="Terminal">Terminal Paper</option>
                                  </select>
                                ) : (
                                  `${paper.paper_type || 'Mid'} Paper`
                                )}
                              </div>
                            </div>
                          </td>
                        )}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="space-y-1">
                            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                              <DownloadCloud className="mr-2 h-4 w-4 flex-shrink-0" />
                              {paper.download_count} downloads
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {paper.file_type?.toUpperCase()} • {formatFileSize(paper.file_size)}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end items-center gap-3">
                            {editingId === paper.id ? (
                              <>
                                <button
                                  onClick={() => handleUpdate(paper.id)}
                                  className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 transition-colors"
                                >
                                  <Check className="h-5 w-5" />
                                </button>
                                <button
                                  onClick={cancelEditing}
                                  className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                                >
                                  <X className="h-5 w-5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={() => startEditing(paper)}
                                  className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
                                >
                                  <Edit2 className="h-5 w-5" />
                                </button>
                                <a
                                  href={paper.file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                                >
                                  <Download className="h-5 w-5" />
                                </a>
                                <button
                                  onClick={() => handleDelete(paper.id, paper.file_url)}
                                  className="text-rose-600 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-300 transition-colors"
                                >
                                  <Trash2 className="h-5 w-5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AdminPapers;