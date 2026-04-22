'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import styles from './workouts.module.css';
import { Icon } from '@/components/ui/Icons';

export default function WorkoutTypesPage() {
  const supabase = createClient();
  const [types, setTypes] = useState([]);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🏋️');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200); };

  const icons = ['🏋️', '🏃', '🚴', '🧘', '🤸', '💪', '🏊', '⚡', '🎯', '🥊', '🧗', '🏄'];

  useEffect(() => { loadTypes(); }, []);

  const loadTypes = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase
      .from('workout_types')
      .select('*')
      .eq('user_id', user.id)
      .order('name');
    setTypes(data || []);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();

    if (editingId) {
      await supabase.from('workout_types').update({ name, icon }).eq('id', editingId);
      showToast('Updated');
    } else {
      await supabase.from('workout_types').insert({ user_id: user.id, name, icon });
      showToast('Saved');
    }
    setName('');
    setIcon('🏋️');
    setEditingId(null);
    loadTypes();
  };

  const handleEdit = (type) => {
    setName(type.name);
    setIcon(type.icon);
    setEditingId(type.id);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this workout type?')) return;
    await supabase.from('workout_types').update({ is_active: false }).eq('id', id);
    showToast('Deleted');
    loadTypes();
  };

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <Link href="/fitness" className="btn btn-ghost btn-sm">← Back</Link>
        <h1 className="page-title">Workout Types</h1>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="input-group" style={{ marginBottom: 'var(--space-3)' }}>
          <label className="input-label">Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Legs, Push, Cardio" />
        </div>

        <div className="input-group" style={{ marginBottom: 'var(--space-4)' }}>
          <label className="input-label">Icon</label>
          <div className={styles.iconGrid}>
            {icons.map(i => (
              <button key={i} className={`${styles.iconBtn} ${icon === i ? styles.iconActive : ''}`} onClick={() => setIcon(i)}>{i}</button>
            ))}
          </div>
        </div>

        <button className="btn btn-primary btn-full" onClick={handleSave}>
          {editingId ? 'Update' : 'Add Workout Type'}
        </button>
        {editingId && (
          <button className="btn btn-ghost btn-full" onClick={() => { setEditingId(null); setName(''); setIcon('🏋️'); }} style={{ marginTop: 'var(--space-2)' }}>
            Cancel
          </button>
        )}
      </div>

      <div className="flex-col gap-2">
        {types.map(type => (
          <div key={type.id} className="card flex-between">
            <div className="flex gap-3" style={{ alignItems: 'center' }}>
              <span style={{ fontSize: 24 }}>{type.icon}</span>
              <span style={{ fontWeight: 600 }}>{type.name}</span>
            </div>
            <div className="flex gap-2">
              <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(type)}><Icon name="pencil" size={15} color="var(--ios-blue)" /></button>
              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(type.id)}><Icon name="trash" size={15} color="var(--ios-red)" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
