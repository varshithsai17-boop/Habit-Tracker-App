'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icons';

export default function IngredientsPage() {
  const supabase = createClient();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: '', protein: '', carbs: '', fat: '', calories: '', serving_size: '100', serving_unit: 'g', notes: '' });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200); };

  useEffect(() => { loadItems(); }, []);

  const loadItems = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase.from('ingredients').select('*')
      .eq('user_id', user.id).eq('is_active', true).order('name');
    setItems(data || []);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    const payload = {
      user_id: user.id, name: form.name,
      protein: parseFloat(form.protein) || 0, carbs: parseFloat(form.carbs) || 0,
      fat: parseFloat(form.fat) || 0, calories: parseFloat(form.calories) || 0,
      serving_size: parseFloat(form.serving_size) || 100, serving_unit: form.serving_unit,
      notes: form.notes || null,
    };

    if (editingId) {
      await supabase.from('ingredients').update(payload).eq('id', editingId);
      showToast('Updated');
    } else {
      await supabase.from('ingredients').insert(payload);
      showToast('Saved');
    }
    resetForm();
    loadItems();
  };

  const resetForm = () => {
    setForm({ name: '', protein: '', carbs: '', fat: '', calories: '', serving_size: '100', serving_unit: 'g', notes: '' });
    setEditingId(null);
  };

  const handleEdit = (item) => {
    setForm({ name: item.name, protein: item.protein, carbs: item.carbs, fat: item.fat, calories: item.calories, serving_size: item.serving_size, serving_unit: item.serving_unit, notes: item.notes || '' });
    setEditingId(item.id);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete ingredient?')) return;
    await supabase.from('ingredients').update({ is_active: false }).eq('id', id);
    showToast('Deleted');
    loadItems();
  };

  const filtered = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      <div className="page-header">
        <Link href="/diet" className="btn btn-ghost btn-sm">← Back</Link>
        <h1 className="page-title">Ingredients</h1>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="grid-2" style={{ marginBottom: 'var(--space-3)' }}>
          <div className="input-group">
            <label className="input-label">Name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} placeholder="e.g. Egg, Chicken Breast" />
          </div>
          <div className="input-group">
            <label className="input-label">Serving ({form.serving_unit})</label>
            <input className="input" type="number" value={form.serving_size} onChange={(e) => setForm({...form, serving_size: e.target.value})} />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
          <div className="input-group">
            <label className="input-label">Protein (g)</label>
            <input className="input" type="number" inputMode="decimal" value={form.protein} onChange={(e) => setForm({...form, protein: e.target.value})} />
          </div>
          <div className="input-group">
            <label className="input-label">Carbs (g)</label>
            <input className="input" type="number" inputMode="decimal" value={form.carbs} onChange={(e) => setForm({...form, carbs: e.target.value})} />
          </div>
          <div className="input-group">
            <label className="input-label">Fat (g)</label>
            <input className="input" type="number" inputMode="decimal" value={form.fat} onChange={(e) => setForm({...form, fat: e.target.value})} />
          </div>
          <div className="input-group">
            <label className="input-label">Calories</label>
            <input className="input" type="number" inputMode="decimal" value={form.calories} onChange={(e) => setForm({...form, calories: e.target.value})} />
          </div>
        </div>
        <div className="input-group" style={{ marginBottom: 'var(--space-3)' }}>
          <label className="input-label">Unit type</label>
          <select className="input" value={form.serving_unit} onChange={(e) => setForm({...form, serving_unit: e.target.value})}>
            <option value="g">Grams (g)</option>
            <option value="ml">Milliliters (ml)</option>
            <option value="piece">Piece</option>
            <option value="serving">Serving</option>
            <option value="cup">Cup</option>
            <option value="tbsp">Tablespoon</option>
          </select>
        </div>
        <button className="btn btn-primary btn-full" onClick={handleSave}>
          {editingId ? 'Update Ingredient' : 'Add Ingredient'}
        </button>
        {editingId && <button className="btn btn-ghost btn-full" onClick={resetForm} style={{ marginTop: 'var(--space-2)' }}>Cancel</button>}
      </div>

      <div className="ios-search" style={{ marginBottom: 'var(--space-4)' }}>
        <span className="ios-search-icon"><Icon name="magnifyingglass" size={16} color="var(--gray)" /></span>
        <input className="ios-search-input" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {toast && <div className="toast">{toast}</div>}

      <div className="flex-col gap-2">
        {filtered.map(item => (
          <div key={item.id} className="card">
            <div className="flex-between" style={{ marginBottom: 'var(--space-2)' }}>
              <div>
                <span style={{ fontWeight: 700 }}>{item.name}</span>
                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginLeft: 'var(--space-2)' }}>
                  per {item.serving_size}{item.serving_unit}
                </span>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(item)}><Icon name="pencil" size={15} color="var(--ios-blue)" /></button>
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item.id)}><Icon name="trash" size={15} color="var(--ios-red)" /></button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 12px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--font-size-footnote)', color: 'var(--label-secondary)' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--ios-red)', flexShrink: 0 }} />
                Protein: <strong style={{ color: 'var(--label)' }}>{item.protein}g</strong>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--font-size-footnote)', color: 'var(--label-secondary)' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--ios-yellow)', flexShrink: 0 }} />
                Carbs: <strong style={{ color: 'var(--label)' }}>{item.carbs}g</strong>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--font-size-footnote)', color: 'var(--label-secondary)' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--ios-orange)', flexShrink: 0 }} />
                Fat: <strong style={{ color: 'var(--label)' }}>{item.fat}g</strong>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--font-size-footnote)', color: 'var(--label-secondary)' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--ios-blue)', flexShrink: 0 }} />
                Cal: <strong style={{ color: 'var(--label)' }}>{item.calories}</strong>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
