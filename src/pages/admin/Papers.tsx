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
  year: number;
  semester: string;
  file_url: string;
  file_type: string;
  file_size: number;
  download_count: number;
  created_at: string;
}

const AdminPapers = () => {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    course: '',
    teacher: '',
    year: new Date().getFullYear(),
    semester: 'Spring'
  });
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({
    title: '',
    course: '',
    teacher: '',
    year: new Date().getFullYear(),
    semester: 'Spring'
  });

  useEffect(() => {
    fetchPapers();
  }, []);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      // Upload file
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).slice(2)}_${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('papers')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('papers')
        .getPublicUrl(fileName);

      // Create record
      const { error: insertError } = await supabase
        .from('papers')
        .insert([{
          ...formData,
          file_url: publicUrl,
          file_type: fileExt,
          file_size: file.size,
        }]);

      if (insertError) throw insertError;

      // Reset form
      setFormData({
        title: '',
        course: '',
        teacher: '',
        year: new Date().getFullYear(),
        semester: 'Spring'
      });
      setFile(null);
      (document.getElementById('file') as HTMLInputElement).value = '';
      
      fetchPapers();
    } catch (err: any) {
      setError(err.message);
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
      year: paper.year,
      semester: paper.semester
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const handleUpdate = async (id: string) => {
    try {
      const { error } = await supabase
        .from('papers')
        .update(editData)
        .eq('id', id);

      if (error) throw error;

      setEditingId(null);
      fetchPapers();
    } catch (err: any) {
      setError(err.message);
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
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                        whileHover={{ backgroundColor: 'rgba(243, 244, 246, 0.5)' }}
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