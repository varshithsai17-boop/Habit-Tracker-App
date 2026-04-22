'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, formatDisplayDate, addDays, subDays } from '@/lib/utils/dates';
import { useUnsavedChanges } from '@/lib/hooks/useUnsavedChanges';
import Link from 'next/link';
import ActionSheet from '@/components/ui/ActionSheet';
import { Icon } from '@/components/ui/Icons';
import styles from './gmat.module.css';

export default function GmatPage() {
  const supabase = createClient();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [hoursStudied, setHoursStudied] = useState('');
  const [categories, setCategories] = useState([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [remarks, setRemarks] = useState('');
  const [tags, setTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [existingEntry, setExistingEntry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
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

      const [{ data: cats }, { data: tagData }] = await Promise.all([
        supabase.from('gmat_categories').select('*').eq('user_id', user.id).eq('is_active', true).order('name'),
        supabase.from('tags').select('*').eq('user_id', user.id).or('tracker_type.eq.gmat,tracker_type.is.null'),
      ]);
      setCategories(cats || []);
      setTags(tagData || []);

      const { data: entry } = await supabase.from('gmat_entries')
        .select('*, gmat_entry_categories(*, gmat_categories(*)), gmat_entry_tags(tag_id)')
        .eq('user_id', user.id).eq('date', dateStr).maybeSingle();

      if (entry) {
        setExistingEntry(entry);
        setHoursStudied(entry.hours_studied?.toString() || '');
        setRemarks(entry.remarks || '');
        setCategoryBreakdown(entry.gmat_entry_categories?.map(c => ({
          category_id: c.category_id, hours: c.hours?.toString() || '0', notes: c.notes || ''
        })) || []);
        setSelectedTags(entry.gmat_entry_tags?.map(t => t.tag_id) || []);
      } else {
        setExistingEntry(null);
        setHoursStudied('');
        setRemarks('');
        setCategoryBreakdown([]);
        setSelectedTags([]);
      }

      const { data: recent } = await supabase.from('gmat_entries')
        .select('*, gmat_entry_categories(gmat_categories(name))')
        .eq('user_id', user.id).order('date', { ascending: false }).limit(7);
      setRecentEntries(recent || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const addCategory = (catId) => {
    if (categoryBreakdown.find(c => c.category_id === catId)) return;
    setCategoryBreakdown(prev => [...prev, { category_id: catId, hours: '0', notes: '' }]);
    setDirty(true);
  };

  const updateCategoryHours = (idx, hours) => {
    setCategoryBreakdown(prev => prev.map((c, i) => i === idx ? { ...c, hours } : c));
    const total = categoryBreakdown.reduce((s, c, i) => s + (i === idx ? parseFloat(hours) || 0 : parseFloat(c.hours) || 0), 0);
    setHoursStudied(total.toString());
  };

  const removeCategory = (idx) => {
    setCategoryBreakdown(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const entryData = {
        user_id: user.id, date: dateStr,
        hours_studied: parseFloat(hoursStudied) || 0,
        remarks: remarks || null, updated_at: new Date().toISOString()
      };

      let entryId;
      if (existingEntry) {
        await supabase.from('gmat_entries').update(entryData).eq('id', existingEntry.id);
        entryId = existingEntry.id;
        await supabase.from('gmat_entry_categories').delete().eq('entry_id', entryId);
        await supabase.from('gmat_entry_tags').delete().eq('entry_id', entryId);
      } else {
        const { data } = await supabase.from('gmat_entries').insert(entryData).select().single();
        entryId = data.id;
      }

      if (categoryBreakdown.length > 0) {
        await supabase.from('gmat_entry_categories').insert(
          categoryBreakdown.map(c => ({ entry_id: entryId, category_id: c.category_id, hours: parseFloat(c.hours) || 0, notes: c.notes || null }))
        );
      }

      if (selectedTags.length > 0) {
        await supabase.from('gmat_entry_tags').insert(selectedTags.map(tId => ({ entry_id: entryId, tag_id: tId })));
      }

      setDirty(false);
      showToastMsg('GMAT entry saved! 📚');
      loadData();
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!existingEntry) return;
    setShowDeleteSheet(false);
    try {
      await supabase.from('gmat_entry_categories').delete().eq('entry_id', existingEntry.id);
      await supabase.from('gmat_entry_tags').delete().eq('entry_id', existingEntry.id);
      await supabase.from('gmat_entries').delete().eq('id', existingEntry.id);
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
        <span className={styles.navTitle}>GMAT</span>
        <Link href="/gmat/analytics" className={styles.navAction}><Icon name="chart.bar" size={20} color="var(--ios-blue)" /></Link>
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

      {/* Total Hours — iOS Grouped */}
      <div className={styles.sectionLabel}>TOTAL HOURS STUDIED</div>
      <div className={styles.iosGroup}>
        <div className={styles.hoursRow}>
          <input
            type="number"
            className={styles.hoursInput}
            value={hoursStudied}
            onChange={(e) => { setHoursStudied(e.target.value); setDirty(true); }}
            placeholder="0"
            step="0.5"
          />
          <span className={styles.hoursUnit}>hours</span>
        </div>
      </div>

      {/* Category Breakdown — iOS Grouped */}
      <div className={styles.sectionLabel}>CATEGORY BREAKDOWN</div>
      <div className={styles.iosGroup}>
        {categoryBreakdown.map((cb, idx) => {
          const cat = categories.find(c => c.id === cb.category_id);
          return (
            <div key={idx} className={styles.catRow}>
              <span className={styles.catName}>{cat?.name}</span>
              <div className={styles.catRight}>
                <input
                  type="number"
                  className={styles.catHoursInput}
                  value={cb.hours}
                  onChange={(e) => updateCategoryHours(idx, e.target.value)}
                  step="0.5"
                  placeholder="0"
                />
                <span className={styles.catUnit}>hrs</span>
                <button className={styles.catRemove} onClick={() => removeCategory(idx)}>✕</button>
              </div>
            </div>
          );
        })}

        {/* Add Categories */}
        {categories.filter(c => !categoryBreakdown.find(cb => cb.category_id === c.id)).map(cat => (
          <button key={cat.id} className={styles.addCatRow} onClick={() => addCategory(cat.id)}>
            <span className={styles.addIcon}>＋</span>
            <span>{cat.name}</span>
          </button>
        ))}

        {categories.length === 0 && (
          <Link href="/gmat/categories" className={styles.addCatRow}>
            <span className={styles.addIcon}>＋</span>
            <span>Add Categories</span>
          </Link>
        )}
      </div>

      {/* Remarks — iOS Grouped */}
      <div className={styles.sectionLabel}>REMARKS</div>
      <div className={styles.iosGroup}>
        <div className={styles.remarksRow}>
          <textarea
            className={styles.remarksInput}
            placeholder="Study notes, what you covered..."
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

      {/* Manage Link */}
      <div className={styles.manageLinkWrap}>
        <Link href="/gmat/categories" className={styles.manageLink}>Manage Categories ›</Link>
      </div>

      {/* iOS Save Button */}
      <button className={styles.saveBtn} onClick={handleSave} disabled={saving}>
        {saving ? 'Saving...' : existingEntry ? 'Update Entry' : 'Save Entry'}
      </button>

      {existingEntry && (
        <button className={styles.deleteBtn} onClick={() => setShowDeleteSheet(true)}>
          Delete Entry
        </button>
      )}

      {/* Recent Sessions — iOS Grouped */}
      {recentEntries.length > 0 && (
        <>
          <div className={styles.sectionLabel}>RECENT SESSIONS</div>
          <div className={styles.iosGroup}>
            {recentEntries.map(entry => (
              <button key={entry.id} className={styles.recentRow}
                onClick={() => setSelectedDate(new Date(entry.date + 'T00:00:00'))}>
                <span className={styles.recentDate}>{formatDisplayDate(entry.date)}</span>
                <div className={styles.recentRight}>
                  <span className={styles.recentHours}>{entry.hours_studied}h</span>
                  <span className={styles.chevron}>›</span>
                </div>
              </button>
            ))}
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
