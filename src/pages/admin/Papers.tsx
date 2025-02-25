import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Upload, Trash2, Download, Edit2, X, Check } from 'lucide-react';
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

const AdminPapers: React.FC = () => {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('');
  const [teacher, setTeacher] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [semester, setSemester] = useState('Spring');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCourse, setEditCourse] = useState('');
  const [editTeacher, setEditTeacher] = useState('');
  const [editYear, setEditYear] = useState(new Date().getFullYear());
  const [editSemester, setEditSemester] = useState('Spring');

  useEffect(() => {
    fetchPapers();
  }, []);

  const fetchPapers = async () => {
    try {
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
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      // Create a unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).slice(2)}_${Date.now()}.${fileExt}`;

      // Upload file to storage
      const { error: uploadError } = await supabase.storage
        .from('papers')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get the public URL
      const { data: { publicUrl } } = supabase.storage
        .from('papers')
        .getPublicUrl(fileName);

      // Create paper record
      const { error: insertError } = await supabase
        .from('papers')
        .insert([
          {
            title,
            course,
            teacher,
            year,
            semester,
            file_url: publicUrl,
            file_type: fileExt,
            file_size: file.size,
          },
        ]);

      if (insertError) throw insertError;

      // Reset form
      setTitle('');
      setCourse('');
      setTeacher('');
      setYear(new Date().getFullYear());
      setSemester('Spring');
      setFile(null);

      // Reset file input
      const fileInput = document.getElementById('file') as HTMLInputElement;
      if (fileInput) fileInput.value = '';

      // Refresh papers list
      fetchPapers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, fileUrl: string) => {
    try {
      // Delete from storage
      const fileName = fileUrl.split('/').pop();
      if (fileName) {
        await supabase.storage
          .from('papers')
          .remove([fileName]);
      }

      // Delete record
      const { error } = await supabase
        .from('papers')
        .delete()
        .eq('id', id);

      if (error) throw error;

      // Refresh list
      fetchPapers();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const startEditing = (paper: Paper) => {
    setEditingId(paper.id);
    setEditTitle(paper.title);
    setEditCourse(paper.course);
    setEditTeacher(paper.teacher);
    setEditYear(paper.year);
    setEditSemester(paper.semester);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditTitle('');
    setEditCourse('');
    setEditTeacher('');
    setEditYear(new Date().getFullYear());
    setEditSemester('Spring');
  };

  const handleUpdate = async (id: string) => {
    try {
      const { error } = await supabase
        .from('papers')
        .update({
          title: editTitle,
          course: editCourse,
          teacher: editTeacher,
          year: editYear,
          semester: editSemester,
        })
        .eq('id', id);

      if (error) throw error;

      setEditingId(null);
      fetchPapers();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-primaryBg p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="sm:flex sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold text-textPrimary">Manage Papers</h1>
        </div>

        {/* Upload Form */}
        <div className="bg-secondaryBg shadow-lg rounded-2xl p-6">
          <h3 className="text-xl font-semibold text-textPrimary mb-6">
            Upload New Paper
          </h3>

          {error && (
            <div className="mb-4 p-3 bg-quaternaryBg border border-accentColor text-accentColor rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-textSecondary">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:ring-2 focus:ring-accentColor bg-primaryBg text-textPrimary"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-textSecondary">Course</label>
                <input
                  type="text"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  required
                  className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:ring-2 focus:ring-accentColor bg-primaryBg text-textPrimary"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-textSecondary">Teacher</label>
                <input
                  type="text"
                  value={teacher}
                  onChange={(e) => setTeacher(e.target.value)}
                  required
                  className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:ring-2 focus:ring-accentColor bg-primaryBg text-textPrimary"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-textSecondary">Year</label>
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(parseInt(e.target.value))}
                  required
                  min="2000"
                  max={new Date().getFullYear()}
                  className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:ring-2 focus:ring-accentColor bg-primaryBg text-textPrimary"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-textSecondary">Semester</label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  required
                  className="w-full px-4 py-2 rounded-lg border border-quaternaryBg focus:ring-2 focus:ring-accentColor bg-primaryBg text-textPrimary"
                >
                  <option>Spring</option>
                  <option>Summer</option>
                  <option>Fall</option>
                  <option>Winter</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-textSecondary">Paper File</label>
                <div className="relative">
                  <input
                    type="file"
                    onChange={handleFileChange}
                    required
                    accept=".pdf,.doc,.docx"
                    className="w-full text-sm text-textSecondary
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-lg file:border-0
                      file:text-sm file:font-medium
                      file:bg-accentColor file:text-textTertiary
                      hover:file:bg-blue-700 transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={uploading}
                variant='primary'
                className="px-6 py-2 rounded-lg font-medium flex items-center gap-2"
              >
                {uploading ? (
                  'Uploading...'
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

        {/* Papers List */}
        <div className="bg-secondaryBg shadow-lg rounded-2xl p-6">
          <h3 className="text-xl font-semibold text-textPrimary mb-6">
            Uploaded Papers
          </h3>

          {loading ? (
            <div className="text-center py-8 text-textSecondary">Loading papers...</div>
          ) : papers.length === 0 ? (
            <div className="text-center py-8 text-textSecondary">No papers uploaded yet.</div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-quaternaryBg">
              <table className="min-w-full divide-y divide-quaternaryBg">
                <thead className="bg-tertiaryBg">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium text-textSecondary uppercase">Title</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-textSecondary uppercase">Course</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-textSecondary uppercase">Teacher</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-textSecondary uppercase">Year/Sem</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-textSecondary uppercase">Downloads</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-textSecondary uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-quaternaryBg">
                  {papers.map((paper) => (
                    <tr key={paper.id} className="hover:bg-tertiaryBg transition-colors">
                      <td className="px-4 py-3 text-sm text-textPrimary">
                        {editingId === paper.id ? (
                          <input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full px-2 py-1 rounded border border-quaternaryBg bg-primaryBg"
                          />
                        ) : (
                          paper.title
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-textPrimary">
                        {editingId === paper.id ? (
                          <input
                            value={editCourse}
                            onChange={(e) => setEditCourse(e.target.value)}
                            className="w-full px-2 py-1 rounded border border-quaternaryBg bg-primaryBg"
                          />
                        ) : (
                          paper.course
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-textPrimary">
                        {editingId === paper.id ? (
                          <input
                            value={editTeacher}
                            onChange={(e) => setEditTeacher(e.target.value)}
                            className="w-full px-2 py-1 rounded border border-quaternaryBg bg-primaryBg"
                          />
                        ) : (
                          paper.teacher
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-textPrimary">
                        {editingId === paper.id ? (
                          <div className="flex gap-2">
                            <input
                              type="number"
                              value={editYear}
                              onChange={(e) => setEditYear(parseInt(e.target.value))}
                              className="w-20 px-2 py-1 rounded border border-quaternaryBg bg-primaryBg"
                            />
                            <select
                              value={editSemester}
                              onChange={(e) => setEditSemester(e.target.value)}
                              className="px-2 py-1 rounded border border-quaternaryBg bg-primaryBg"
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
                      </td>
                      <td className="px-4 py-3 text-sm text-textPrimary">
                        {paper.download_count}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end items-center gap-3">
                          {editingId === paper.id ? (
                            <>
                              <button
                                onClick={() => handleUpdate(paper.id)}
                                className="text-green-500 hover:text-green-700"
                              >
                                <Check className="h-5 w-5" />
                              </button>
                              <button
                                onClick={cancelEditing}
                                className="text-textSecondary hover:text-textPrimary"
                              >
                                <X className="h-5 w-5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => startEditing(paper)}
                                className="text-accentColor hover:text-blue-700"
                              >
                                <Edit2 className="h-5 w-5" />
                              </button>
                              <a
                                href={paper.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-textSecondary hover:text-textPrimary"
                              >
                                <Download className="h-5 w-5" />
                              </a>
                              <button
                                onClick={() => handleDelete(paper.id, paper.file_url)}
                                className="text-red-500 hover:text-red-700"
                              >
                                <Trash2 className="h-5 w-5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminPapers;