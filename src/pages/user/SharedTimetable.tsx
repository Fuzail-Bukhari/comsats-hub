import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Save, Share2, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../../components/ui/button';
import { useAuth } from '../../components/AuthContext';
import { supabase } from '../../lib/supabase';
import { SavedTimetable, TimetableCell } from '../../interface/timetable.types';
import toast from 'react-hot-toast';

const SharedTimetable: React.FC = () => {
  const { sharedId } = useParams<{ sharedId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [sharedTimetable, setSharedTimetable] = useState<SavedTimetable | null>(null);
  const [loadingSharedTimetable, setLoadingSharedTimetable] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [copyName, setCopyName] = useState('');
  const [copyDescription, setCopyDescription] = useState('');
  const [savingCopy, setSavingCopy] = useState(false);

  const timeSlots = [
    '09:00 to 10:30', '10:30 to 12:00', '12:00 to 13:30', '13:30 to 15:00',
    '15:00 to 16:30', '16:30 to 18:00', '18:00 to 19:30', '19:30 to 21:00'
  ];

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const isSameCell = (a: TimetableCell | null, b: TimetableCell | null) => {
    if (!a || !b) return false;
    return (
      a.course_name === b.course_name &&
      a.faculty === b.faculty &&
      a.room === b.room &&
      a.section === b.section
    );
  };

  const renderDayRow = (day: string, sourceTimetable: Record<string, Record<string, TimetableCell | null>>) => {
    const tds: React.ReactNode[] = [];
    let i = 0;

    while (i < timeSlots.length) {
      const ts = timeSlots[i];
      const cell = sourceTimetable[day]?.[ts] ?? null;
      let span = 1;

      if (cell) {
        let j = i + 1;
        while (j < timeSlots.length && isSameCell(cell, sourceTimetable[day]?.[timeSlots[j]] ?? null)) {
          span++;
          j++;
        }
      }

      tds.push(
        <td
          key={`${day}-${ts}`}
          colSpan={span}
          className={`p-1 md:p-2 text-center border border-bg-tertiary ${cell ? 'bg-blue-50 dark:bg-blue-950 dark:bg-opacity-50' : ''}`}
        >
          {cell && (
            <div className="text-xs">
              <div className="font-medium text-accent">{cell.course_name}</div>
              <div className="text-text-secondary mt-0.5">{cell.faculty}</div>
              <div className="text-text-secondary">{cell.room}</div>
              <div className="text-text-tertiary text-[10px] mt-0.5">{cell.section}</div>
            </div>
          )}
        </td>
      );

      i += Math.max(1, span);
    }

    return tds;
  };

  const loadSharedTimetableById = async (timetableId: string) => {
    try {
      setLoadingSharedTimetable(true);
      const { data, error } = await supabase
        .from('saved_timetables')
        .select('*')
        .eq('id', timetableId)
        .eq('is_shared', true)
        .single();

      if (error || !data) {
        setSharedTimetable(null);
        return;
      }

      setSharedTimetable(data as SavedTimetable);
    } catch (error) {
      console.error('Error loading shared timetable:', error);
      setSharedTimetable(null);
    } finally {
      setLoadingSharedTimetable(false);
    }
  };

  const openSaveDialog = () => {
    if (!sharedTimetable) return;
    setCopyName(`${sharedTimetable.name} (Copy)`);
    setCopyDescription(sharedTimetable.description || '');
    setShowSaveDialog(true);
  };

  const saveSharedTimetableCopy = async () => {
    if (!user || !sharedTimetable) return;
    if (!copyName.trim()) {
      toast.error('Please enter a timetable name.');
      return;
    }

    try {
      setSavingCopy(true);

      const { count, error: countError } = await supabase
        .from('saved_timetables')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id);

      if (countError) throw countError;

      if ((count ?? 0) >= 8) {
        toast.error('You can save up to 8 timetables. Delete one to save a new timetable.');
        return;
      }

      const creatorName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'Unknown User';

      const { error } = await supabase
        .from('saved_timetables')
        .insert({
          user_id: user.id,
          name: copyName.trim(),
          description: copyDescription.trim() || null,
          creator_name: creatorName,
          is_shared: false,
          selected_courses: sharedTimetable.selected_courses,
          timetable_data: sharedTimetable.timetable_data,
          is_default: false
        });

      if (error) throw error;

      setShowSaveDialog(false);
      setCopyName('');
      setCopyDescription('');
      toast.success('Shared timetable saved to your account.');
    } catch (error) {
      console.error('Error saving shared timetable:', error);
      toast.error('Failed to save shared timetable. Please try again.');
    } finally {
      setSavingCopy(false);
    }
  };

  useEffect(() => {
    if (sharedId) {
      loadSharedTimetableById(sharedId);
    }
  }, [sharedId]);

  return (
    <div className="min-h-screen bg-bg-primary py-4 px-3 sm:py-8 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-bg-primary rounded-xl border border-bg-tertiary overflow-hidden">
          <div className="p-3 sm:p-4 border-b border-bg-tertiary flex items-center justify-between gap-3">
            <div>
              <h2 className="font-medium text-text-primary flex items-center gap-2 text-sm sm:text-base">
                <Share2 className="h-4 w-4 text-accent" />
                Shared Timetable
              </h2>
              {sharedTimetable && (
                <p className="text-xs text-text-secondary mt-1">
                  Created By {sharedTimetable.creator_name || 'Unknown User'}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/timetable-builder')}
              >
                Open Builder
              </Button>
              {sharedTimetable && (
                <Button
                  onClick={openSaveDialog}
                  size="sm"
                  className="bg-status-success-bg hover:bg-status-success-hover text-status-success-text"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Copy
                </Button>
              )}
            </div>
          </div>

          {loadingSharedTimetable ? (
            <div className="p-8 text-center text-text-secondary">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3" />
              <p className="text-sm">Loading shared timetable...</p>
            </div>
          ) : !sharedTimetable ? (
            <div className="p-8 text-center text-text-secondary">
              <Share2 className="h-12 w-12 text-text-tertiary mx-auto mb-3" />
              <p className="text-sm mb-1">Shared timetable not found.</p>
              <p className="text-xs">The link may be invalid or no longer shared.</p>
            </div>
          ) : (
            <>
              <div className="px-4 sm:px-6 pt-4 text-xs text-text-secondary">
                <span className="font-medium text-text-primary">{sharedTimetable.name}</span>
                <span className="mx-2">•</span>
                <span>{new Date(sharedTimetable.updated_at).toLocaleDateString()}</span>
              </div>
              <div className="overflow-x-auto p-4 sm:p-6">
                <table className="w-full border-collapse min-w-[640px] sm:min-w-0">
                  <thead>
                    <tr>
                      <th className="bg-bg-secondary text-text-secondary p-2 sm:p-3 text-xs font-medium text-left border-b border-bg-tertiary">
                        Day / Time
                      </th>
                      {timeSlots.map((time) => (
                        <th key={time} className="bg-bg-secondary text-text-secondary p-2 sm:p-3 text-xs font-medium text-center border-b border-bg-tertiary min-w-[100px] sm:min-w-[120px]">
                          {time}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {days.map((day) => (
                      <tr key={day} className="hover:bg-bg-secondary/50 transition-colors">
                        <td className="p-2 sm:p-3 text-sm text-text-primary font-medium border-b border-r border-bg-tertiary">
                          {day}
                        </td>
                        {renderDayRow(day, sharedTimetable.timetable_data)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showSaveDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-bg-primary rounded-xl shadow-xl border border-bg-tertiary w-full max-w-md"
            >
              <div className="p-4 border-b border-bg-tertiary flex items-center justify-between">
                <h3 className="font-medium text-text-primary flex items-center gap-2 text-sm sm:text-base">
                  <Save className="h-4 w-4 text-status-success-text" />
                  Save Shared Timetable
                </h3>
                <button
                  onClick={() => {
                    setShowSaveDialog(false);
                    setCopyName('');
                    setCopyDescription('');
                  }}
                  className="text-text-tertiary hover:text-text-primary transition-colors p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1.5">
                    Name *
                  </label>
                  <input
                    type="text"
                    value={copyName}
                    onChange={(e) => setCopyName(e.target.value)}
                    placeholder="e.g., Shared Schedule Copy"
                    className="w-full px-3 py-2 text-sm bg-bg-primary border border-bg-tertiary rounded-lg focus:outline-none focus:ring-1 focus:ring-accent text-text-primary placeholder:text-text-tertiary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1.5">
                    Description
                  </label>
                  <textarea
                    value={copyDescription}
                    onChange={(e) => setCopyDescription(e.target.value)}
                    placeholder="Optional notes..."
                    rows={2}
                    className="w-full px-3 py-2 text-sm bg-bg-primary border border-bg-tertiary rounded-lg focus:outline-none focus:ring-1 focus:ring-accent text-text-primary placeholder:text-text-tertiary resize-none"
                  />
                </div>
                <p className="text-xs text-text-secondary">Save limit: 8 timetables per account.</p>
              </div>

              <div className="p-4 border-t border-bg-tertiary flex gap-2">
                <Button
                  onClick={() => {
                    setShowSaveDialog(false);
                    setCopyName('');
                    setCopyDescription('');
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={saveSharedTimetableCopy}
                  disabled={!copyName.trim() || savingCopy}
                  className="flex-1 bg-status-success-bg hover:bg-status-success-hover text-status-success-text disabled:opacity-50"
                >
                  {savingCopy ? 'Saving...' : 'Save Copy'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SharedTimetable;
