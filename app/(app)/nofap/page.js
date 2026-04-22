'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, formatDisplayDate, addDays, subDays } from '@/lib/utils/dates';
import { useUnsavedChanges } from '@/lib/hooks/useUnsavedChanges';
import Link from 'next/link';
import ActionSheet from '@/components/ui/ActionSheet';
import { Icon } from '@/components/ui/Icons';
import styles from './nofap.module.css';

export default function NofapPage() {
  const supabase = createClient();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [count, setCount] = useState(0);
  const [remarks, setRemarks] = useState('');
  const [tags, setTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [existingEntry, setExistingEntry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [streak, setStreak] = useState(0);
  const [recentEntries, setRecentEntries] = useState([]);
  const { setDirty } = useUnsavedChanges();
  const [showDeleteSheet, setShowDeleteSheet] = useState(false);

  const dateStr = formatDate(selectedDate);

  useEffect(() => { loadData(); }, [dateStr]);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: tagData } = await supabase.from('tags').select('*').eq('user_id', user.id)
        .or('tracker_type.eq.nofap,tracker_type.is.null');
      setTags(tagData || []);

      const { data: entry } = await supabase.from('nofap_entries')
        .select('*, nofap_entry_tags(tag_id)')
        .eq('user_id', user.id).eq('date', dateStr).maybeSingle();

      if (entry) {
        setExistingEntry(entry);
        setCount(entry.count);
        setRemarks(entry.remarks || '');
        setSelectedTags(entry.nofap_entry_tags?.map(t => t.tag_id) || []);
      } else {
        setExistingEntry(null);
        setCount(0);
        setRemarks('');
        setSelectedTags([]);
      }

      const { data: recent } = await supabase.from('nofap_entries').select('*')
        .eq('user_id', user.id).order('date', { ascending: false }).limit(14);
      setRecentEntries(recent || []);

      let s = 0;
      let checkDate = new Date();
      while (true) {
        const d = formatDate(checkDate);
        const { data: e } = await supabase.from('nofap_entries').select('count')
          .eq('user_id', user.id).eq('date', d).maybeSingle();
        if (e && e.count === 0) { s++; checkDate.setDate(checkDate.getDate() - 1); }
        else break;
        if (s > 365) break;
      }
      setStreak(s);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const entryData = {
        user_id: user.id, date: dateStr, count,
        remarks: remarks || null, updated_at: new Date().toISOString()
      };

      let entryId;
      if (existingEntry) {
        await supabase.from('nofap_entries').update(entryData).eq('id', existingEntry.id);
        entryId = existingEntry.id;
        await supabase.from('nofap_entry_tags').delete().eq('entry_id', entryId);
      } else {
        const { data } = await supabase.from('nofap_entries').insert(entryData).select().single();
        entryId = data.id;
      }

      if (selectedTags.length > 0) {
        await supabase.from('nofap_entry_tags').insert(selectedTags.map(tId => ({ entry_id: entryId, tag_id: tId })));
      }

      setDirty(false);
      showToastMsg(count === 0 ? 'Clean day logged! 🧠✨' : 'Entry saved');
      loadData();
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!existingEntry) return;
    setShowDeleteSheet(false);
    try {
      await supabase.from('nofap_entry_tags').delete().eq('entry_id', existingEntry.id);
      await supabase.from('nofap_entries').delete().eq('id', existingEntry.id);
      setDirty(false);
      showToastMsg('Entry deleted');
      loadData();
    } catch (err) { console.error(err); }
  };

  const showToastMsg = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2000); };

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      {/* iOS Top Nav Bar */}
      <div className={styles.navBar}>
        <Link href="/" className={styles.navBack}>‹</Link>
        <span className={styles.navTitle}>No Fap</span>
        <Link href="/nofap/analytics" className={styles.navAction}><Icon name="chart.bar" size={20} color="var(--ios-blue)" /></Link>
      </div>

      {/* Streak Display */}
      {streak > 0 && (
        <div className={styles.streakCard}>
          <span className={styles.streakNum}>{streak}</span>
          <span className={styles.streakLabel}>day clean streak 🔥</span>
        </div>
      )}

      {/* iOS Date Navigation */}
      <div className={styles.dateNav}>
        <button className={styles.dateArrow} onClick={() => setSelectedDate(d => subDays(d, 1))}>‹</button>
        <div className={styles.datePill}>
          <span className={styles.dateText}>{formatDisplayDate(dateStr)}</span>
          {existingEntry && <span className={styles.dateBadge}>✓</span>}
        </div>
        <button className={styles.dateArrow} onClick={() => setSelectedDate(d => addDays(d, 1))}>›</button>
      </div>

      {/* Count — iOS Grouped */}
      <div className={styles.sectionLabel}>COUNT</div>
      <div className={styles.iosGroup}>
        <div className={styles.counterRow}>
          <button className={styles.stepperBtn} onClick={() => { setCount(Math.max(0, count - 1)); setDirty(true); }}>−</button>
          <div className={styles.counterCenter}>
            <span className={styles.counterValue}>{count}</span>
            {count === 0 && <span className={styles.cleanLabel}>Clean day ✨</span>}
          </div>
          <button className={styles.stepperBtn} onClick={() => { setCount(count + 1); setDirty(true); }}>+</button>
        </div>
      </div>

      {/* Remarks — iOS Grouped */}
      <div className={styles.sectionLabel}>REMARKS</div>
      <div className={styles.iosGroup}>
        <div className={styles.remarksRow}>
          <textarea
            className={styles.remarksInput}
            placeholder="Any notes..."
            value={remarks}
            onChange={(e) => { setRemarks(e.target.value); setDirty(true); }}
            rows={2}
          />
        </div>
      </div>

      {/* Tags — iOS Grouped */}
      {tags.length > 0 && (
        <>
          <div className={styles.sectionLabel}>TAGS</div>
          <div className={styles.iosGroup}>
            {tags.map(tag => (
              <button key={tag.id} className={styles.tagRow}
                onClick={() => setSelectedTags(p => p.includes(tag.id) ? p.filter(t => t !== tag.id) : [...p, tag.id])}>
                <span>{tag.name}</span>
                {selectedTags.includes(tag.id) && <span className={styles.checkmark}>✓</span>}
              </button>
            ))}
          </div>
        </>
      )}

      {/* iOS Save Button */}
      <button className={styles.saveBtn} onClick={handleSave} disabled={saving}>
        {saving ? 'Saving...' : existingEntry ? 'Update Entry' : 'Save Entry'}
      </button>

      {existingEntry && (
        <button className={styles.deleteBtn} onClick={() => setShowDeleteSheet(true)}>
          Delete Entry
        </button>
      )}

      {/* Recent Days Heatmap — iOS Grouped */}
      {recentEntries.length > 0 && (
        <>
          <div className={styles.sectionLabel}>RECENT DAYS</div>
          <div className={styles.iosGroup}>
            <div className={styles.heatmap}>
              {recentEntries.map(entry => (
                <button key={entry.id} className={styles.heatmapDay}
                  onClick={() => setSelectedDate(new Date(entry.date + 'T00:00:00'))}
                  data-status={entry.count === 0 ? 'clean' : entry.count <= 1 ? 'warn' : 'fail'}>
                  <span className={styles.heatmapDate}>{formatDate(entry.date).slice(-2)}</span>
                  <span className={styles.heatmapCount}>{entry.count}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <ActionSheet
        open={showDeleteSheet}
        title="Delete Entry"
        message="This action cannot be undone."
        actions={[{ label: 'Delete', onClick: handleDelete, destructive: true }]}
        onCancel={() => setShowDeleteSheet(false)}
      />

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
