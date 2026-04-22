'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icons';

export default function GmatCategoriesPage() {
  const supabase = createClient();
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200); };

  useEffect(() => { loadCategories(); }, []);

  const loadCategories = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase.from('gmat_categories').select('*')
      .eq('user_id', user.id).eq('is_active', true).order('name');
    setCategories(data || []);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();

    if (editingId) {
      await supabase.from('gmat_categories').update({ name }).eq('id', editingId);
      showToast('Updated');
    } else {
      await supabase.from('gmat_categories').insert({ user_id: user.id, name });
      showToast('Saved');
    }
    setName('');
    setEditingId(null);
    loadCategories();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this category?')) return;
    await supabase.from('gmat_categories').update({ is_active: false }).eq('id', id);
    showToast('Deleted');
    loadCategories();
  };

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <Link href="/gmat" className="btn btn-ghost btn-sm">← Back</Link>
        <h1 className="page-title">GMAT Categories</h1>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="input-group" style={{ marginBottom: 'var(--space-3)' }}>
          <label className="input-label">Category Name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Quant, Verbal, DI" />
        </div>
        <button className="btn btn-primary btn-full" onClick={handleSave}>
          {editingId ? 'Update' : 'Add Category'}
        </button>
        {editingId && (
          <button className="btn btn-ghost btn-full" onClick={() => { setEditingId(null); setName(''); }} style={{ marginTop: 'var(--space-2)' }}>Cancel</button>
        )}
      </div>

      <div className="flex-col gap-2">
        {categories.map(cat => (
          <div key={cat.id} className="card flex-between">
            <span style={{ fontWeight: 600 }}>{cat.name}</span>
            <div className="flex gap-2">
              <button className="btn btn-ghost btn-sm" onClick={() => { setName(cat.name); setEditingId(cat.id); }}><Icon name="pencil" size={15} color="var(--ios-blue)" /></button>
              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(cat.id)}><Icon name="trash" size={15} color="var(--ios-red)" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
