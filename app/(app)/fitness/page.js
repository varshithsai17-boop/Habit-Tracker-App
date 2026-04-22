'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, formatDisplayDate, addDays, subDays } from '@/lib/utils/dates';
import { useUnsavedChanges } from '@/lib/hooks/useUnsavedChanges';
import Link from 'next/link';
import ActionSheet from '@/components/ui/ActionSheet';
import { Icon } from '@/components/ui/Icons';
import styles from './fitness.module.css';

const ICONS = ['🏋️', '🏃', '🚴', '🧘', '🤸', '💪', '🏊', '⚡', '🎯', '🥊', '🧗', '🏄'];

export default function FitnessPage() {
  const supabase = createClient();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [workoutTypes, setWorkoutTypes] = useState([]);
  const [selectedWorkouts, setSelectedWorkouts] = useState([]);
  const [restDay, setRestDay] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [availableTags, setAvailableTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [existingEntry, setExistingEntry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [recentEntries, setRecentEntries] = useState([]);
  const { setDirty } = useUnsavedChanges();
  const [showDeleteSheet, setShowDeleteSheet] = useState(false);

  const [showCreateWorkout, setShowCreateWorkout] = useState(false);
  const [newWorkoutName, setNewWorkoutName] = useState('');
  const [newWorkoutIcon, setNewWorkoutIcon] = useState('🏋️');
  const [creatingWorkout, setCreatingWorkout] = useState(false);

  const dateStr = formatDate(selectedDate);

  useEffect(() => { loadData(); }, [dateStr]);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: types } = await supabase
        .from('workout_types').select('*')
        .eq('user_id', user.id).eq('is_active', true).order('name');
      setWorkoutTypes(types || []);

      const { data: tagData } = await supabase
        .from('tags').select('*').eq('user_id', user.id)
        .or('tracker_type.eq.fitness,tracker_type.is.null');
      setAvailableTags(tagData || []);

      const { data: entry } = await supabase
        .from('fitness_entries')
        .select('*, fitness_entry_workouts(*, workout_types(*)), fitness_entry_tags(tag_id)')
        .eq('user_id', user.id).eq('date', dateStr).maybeSingle();

      if (entry) {
        setExistingEntry(entry);
        setRestDay(entry.rest_day);
        setRemarks(entry.remarks || '');
        setSelectedWorkouts(entry.fitness_entry_workouts?.map(w => w.workout_type_id) || []);
        setSelectedTags(entry.fitness_entry_tags?.map(t => t.tag_id) || []);
      } else {
        setExistingEntry(null);
        setRestDay(false);
        setRemarks('');
        setSelectedWorkouts([]);
        setSelectedTags([]);
      }

      const { data: recent } = await supabase
        .from('fitness_entries')
        .select('*, fitness_entry_workouts(workout_types(name,icon))')
        .eq('user_id', user.id).order('date', { ascending: false }).limit(7);
      setRecentEntries(recent || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const toggleWorkout = (id) => {
    setSelectedWorkouts(prev =>
      prev.includes(id) ? prev.filter(w => w !== id) : [...prev, id]
    );
    if (restDay) setRestDay(false);
    setDirty(true);
  };

  const toggleTag = (id) => {
    setSelectedTags(prev =>
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    );
    setDirty(true);
  };

  const handleCreateWorkout = async () => {
    if (!newWorkoutName.trim()) return;
    setCreatingWorkout(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: newType } = await supabase.from('workout_types')
        .insert({ user_id: user.id, name: newWorkoutName.trim(), icon: newWorkoutIcon })
        .select().single();

      setWorkoutTypes(prev => [...prev, newType].sort((a, b) => a.name.localeCompare(b.name)));
      setSelectedWorkouts(prev => [...prev, newType.id]);
      setNewWorkoutName('');
      setNewWorkoutIcon('🏋️');
      setShowCreateWorkout(false);
      showToastMsg('Workout created ✅');
    } catch (err) { console.error(err); }
    finally { setCreatingWorkout(false); }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const entryData = {
        user_id: user.id, date: dateStr, rest_day: restDay,
        remarks: remarks || null, updated_at: new Date().toISOString(),
      };

      let entryId;
      if (existingEntry) {
        await supabase.from('fitness_entries').update(entryData).eq('id', existingEntry.id);
        entryId = existingEntry.id;
        await supabase.from('fitness_entry_workouts').delete().eq('entry_id', entryId);
        await supabase.from('fitness_entry_tags').delete().eq('entry_id', entryId);
      } else {
        const { data } = await supabase.from('fitness_entries').insert(entryData).select().single();
        entryId = data.id;
      }

      if (!restDay && selectedWorkouts.length > 0) {
        await supabase.from('fitness_entry_workouts').insert(
          selectedWorkouts.map(wId => ({ entry_id: entryId, workout_type_id: wId }))
        );
      }

      if (selectedTags.length > 0) {
        await supabase.from('fitness_entry_tags').insert(
          selectedTags.map(tId => ({ entry_id: entryId, tag_id: tId }))
        );
      }

      setDirty(false);
      showToastMsg('Saved! 💪');
      loadData();
    } catch (err) {
      console.error(err);
      showToastMsg('Error saving');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!existingEntry) return;
    setShowDeleteSheet(false);
    try {
      await supabase.from('fitness_entry_workouts').delete().eq('entry_id', existingEntry.id);
      await supabase.from('fitness_entry_tags').delete().eq('entry_id', existingEntry.id);
      await supabase.from('fitness_entries').delete().eq('id', existingEntry.id);
      setDirty(false);
      showToastMsg('Entry deleted');
      loadData();
    } catch (err) { console.error(err); }
  };

  const showToastMsg = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2000); };

  if (loading) {
    return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;
  }

  return (
    <div className="page">
      {/* iOS Top Nav Bar */}
      <div className={styles.navBar}>
        <Link href="/" className={styles.navBack}>‹</Link>
        <span className={styles.navTitle}>Fitness</span>
        <Link href="/fitness/analytics" className={styles.navAction}><Icon name="chart.bar" size={20} color="var(--ios-blue)" /></Link>
      </div>

      {/* iOS Date Navigation */}
      <div className={styles.dateNav}>
        <button className={styles.dateArrow} onClick={() => setSelectedDate(d => subDays(d, 1))}>‹</button>
        <div className={styles.datePill}>
          <span className={styles.dateText}>{formatDisplayDate(dateStr)}</span>
          {existingEntry && <span className={styles.dateBadge}>✓</span>}
        </div>
        <button className={styles.dateArrow} onClick={() => setSelectedDate(d => addDays(d, 1))}>›</button>
      </div>

      {/* Workouts — iOS Grouped Section */}
      <div className={styles.sectionLabel}>SELECT WORKOUTS</div>
      <div className={styles.iosGroup}>
        {workoutTypes.map(type => (
          <button
            key={type.id}
            className={`${styles.workoutRow} ${restDay ? styles.disabled : ''}`}
            onClick={() => toggleWorkout(type.id)}
            disabled={restDay}
          >
            <span className={styles.workoutIcon}>{type.icon}</span>
            <span className={styles.workoutName}>{type.name}</span>
            {selectedWorkouts.includes(type.id) && (
              <span className={styles.checkmark}>✓</span>
            )}
          </button>
        ))}

        {/* Add New Workout Row */}
        {!restDay && !showCreateWorkout && (
          <button className={styles.addRow} onClick={() => setShowCreateWorkout(true)}>
            <span className={styles.addIcon}>＋</span>
            <span className={styles.addLabel}>New Workout</span>
          </button>
        )}
      </div>

      {/* Inline Create Form */}
      {showCreateWorkout && (
        <div className={styles.iosGroup} style={{ marginTop: '-12px' }}>
          <div className={styles.createRow}>
            <input
              className={styles.createInput}
              value={newWorkoutName}
              onChange={(e) => setNewWorkoutName(e.target.value)}
              placeholder="e.g. Legs, Cardio, HIIT"
              autoFocus
            />
          </div>
          <div className={styles.iconPickerRow}>
            {ICONS.map(i => (
              <button
                key={i}
                className={`${styles.iconBtn} ${newWorkoutIcon === i ? styles.iconBtnActive : ''}`}
                onClick={() => setNewWorkoutIcon(i)}
              >{i}</button>
            ))}
          </div>
          <div className={styles.createActions}>
            <button className={styles.createCancel} onClick={() => { setShowCreateWorkout(false); setNewWorkoutName(''); }}>
              Cancel
            </button>
            <button
              className={styles.createSave}
              onClick={handleCreateWorkout}
              disabled={!newWorkoutName.trim() || creatingWorkout}
            >
              {creatingWorkout ? '...' : 'Create'}
            </button>
          </div>
        </div>
      )}

      {/* Rest Day + Remarks — iOS Grouped */}
      <div className={styles.sectionLabel}>OPTIONS</div>
      <div className={styles.iosGroup}>
        <div className={styles.optionRow}>
          <span>Rest Day 😴</span>
          <button
            className={`toggle ${restDay ? 'active' : ''}`}
            onClick={() => { setRestDay(!restDay); if (!restDay) setSelectedWorkouts([]); }}
          />
        </div>
        <div className={styles.remarksRow}>
          <textarea
            className={styles.remarksInput}
            placeholder="How was the workout? Any notes..."
            value={remarks}
            onChange={(e) => { setRemarks(e.target.value); setDirty(true); }}
            rows={2}
          />
        </div>
      </div>

      {/* Tags — iOS Grouped */}
      {availableTags.length > 0 && (
        <>
          <div className={styles.sectionLabel}>TAGS</div>
          <div className={styles.iosGroup}>
            {availableTags.map(tag => (
              <button key={tag.id} className={styles.tagRow} onClick={() => toggleTag(tag.id)}>
                <span>{tag.name}</span>
                {selectedTags.includes(tag.id) && <span className={styles.checkmark}>✓</span>}
              </button>
            ))}
          </div>
        </>
      )}

      {/* iOS Save Button */}
      <button
        className={styles.saveBtn}
        onClick={handleSave}
        disabled={saving || (!restDay && selectedWorkouts.length === 0)}
      >
        {saving ? 'Saving...' : existingEntry ? 'Update Entry' : 'Save Entry'}
      </button>

      {/* iOS Destructive Delete */}
      {existingEntry && (
        <button className={styles.deleteBtn} onClick={() => setShowDeleteSheet(true)}>
          Delete Entry
        </button>
      )}

      {/* Manage Workouts Link */}
      <div className={styles.manageLink}>
        <Link href="/fitness/workouts" className={styles.manageLinkText}>
          Manage Workout Types ›
        </Link>
      </div>

      {/* Recent Entries — iOS Grouped */}
      {recentEntries.length > 0 && (
        <>
          <div className={styles.sectionLabel}>RECENT ENTRIES</div>
          <div className={styles.iosGroup}>
            {recentEntries.map(entry => (
              <button
                key={entry.id}
                className={styles.entryRow}
                onClick={() => setSelectedDate(new Date(entry.date + 'T00:00:00'))}
              >
                <span className={styles.entryDate}>{formatDisplayDate(entry.date)}</span>
                <div className={styles.entryDetail}>
                  {entry.rest_day ? (
                    <span className={styles.entryRest}>😴 Rest</span>
                  ) : (
                    <span className={styles.entryWorkouts}>
                      {entry.fitness_entry_workouts?.map(w => w.workout_types?.icon).join(' ')}
                    </span>
                  )}
                  <span className={styles.chevron}>›</span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {/* iOS Action Sheet for Delete */}
      <ActionSheet
        open={showDeleteSheet}
        title="Delete Entry"
        message="This action cannot be undone."
        actions={[
          { label: 'Delete', onClick: handleDelete, destructive: true },
        ]}
        onCancel={() => setShowDeleteSheet(false)}
      />

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
